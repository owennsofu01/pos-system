import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { once } from "node:events";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import mysql, { RowDataPacket } from "mysql2/promise";
import { env } from "../config/env";
import { localDateTime } from "../utils/dates";

// Backups are plain SQL, gzipped, with one statement per line. Written here
// rather than with mysqldump so they work wherever the app runs.

export const BACKUP_DIR = path.resolve(process.env.BACKUP_DIR || path.join(__dirname, "../../../backups"));
export const BACKUP_NAME = /^pos-\d{4}-\d{2}-\d{2}-\d{6}-(daily|manual|update|restore)\.sql\.gz$/;
export type BackupReason = "daily" | "manual" | "update" | "restore";
const KEEP = 30;
const HEADER = "-- POS backup v1";
// Signing keys: a copy could be used to forge sign-ins, and the server makes
// new ones by itself.
const SKIP = ["app_secrets"];

const connect = () => mysql.createConnection({
  host: env.db.host, port: env.db.port, user: env.db.user, password: env.db.password, database: env.db.database,
  ssl: env.db.ssl, allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval, charset: "utf8mb4",
  dateStrings: true, supportBigNumbers: true, bigNumberStrings: true
} as mysql.ConnectionOptions);

async function tableNames(conn: mysql.Connection): Promise<string[]> {
  const [rows] = await conn.query<RowDataPacket[]>("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
  return rows.map(r => String(Object.values(r)[0])).filter(t => !SKIP.includes(t));
}

export async function writeBackup(reason: BackupReason): Promise<string> {
  await fs.promises.mkdir(BACKUP_DIR, { recursive: true, mode: 0o700 });
  const stamp = localDateTime(new Date()).replace(" ", "-").replace(/:/g, "");
  const name = `pos-${stamp}-${reason}.sql.gz`;
  const part = path.join(BACKUP_DIR, `${name}.part`);
  const conn = await connect();
  try {
    // One moment in time, even if sales carry on meanwhile.
    await conn.query("SET SESSION time_zone = '+00:00'");
    await conn.query("SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ");
    await conn.query("START TRANSACTION WITH CONSISTENT SNAPSHOT");
    const gzip = createGzip();
    const written = pipeline(gzip, fs.createWriteStream(part, { mode: 0o600 }));
    const line = async (text: string) => { if (!gzip.write(`${text}\n`)) await once(gzip, "drain"); };

    const work = (async () => {
      await line(HEADER);
      for (const table of await tableNames(conn)) {
        const [[create]] = await conn.query<RowDataPacket[]>(`SHOW CREATE TABLE ${mysql.escapeId(table)}`);
        await line(`${String(create["Create Table"]).replace(/\n\s*/g, " ")};`);
        const [keys] = await conn.query<RowDataPacket[]>(`SHOW KEYS FROM ${mysql.escapeId(table)} WHERE Key_name = 'PRIMARY'`);
        const order = keys.map(k => mysql.escapeId(k.Column_name)).join(", ");
        for (let offset = 0; ; offset += 500) {
          const [rows] = await conn.query<RowDataPacket[]>(`SELECT * FROM ${mysql.escapeId(table)} ${order && `ORDER BY ${order}`} LIMIT 500 OFFSET ${offset}`);
          if (rows.length) {
            const columns = Object.keys(rows[0]).map(c => mysql.escapeId(c)).join(", ");
            await line(`INSERT INTO ${mysql.escapeId(table)} (${columns}) VALUES ${rows.map(r => `(${Object.values(r).map(v => mysql.escape(v)).join(", ")})`).join(", ")};`);
          }
          if (rows.length < 500) break;
        }
      }
      await line("-- end");
      gzip.end();
    })();
    await Promise.all([work.catch(err => { gzip.destroy(err); throw err; }), written]);
    await fs.promises.rename(part, path.join(BACKUP_DIR, name));
    await prune();
    return name;
  } catch (err) {
    await fs.promises.rm(part, { force: true });
    throw err;
  } finally {
    await conn.end();
  }
}

export interface BackupFile { name: string; at: string; reason: BackupReason; bytes: number }

export async function listBackups(): Promise<BackupFile[]> {
  const names = (await fs.promises.readdir(BACKUP_DIR).catch(() => [] as string[])).filter(n => BACKUP_NAME.test(n)).sort().reverse();
  return Promise.all(names.map(async name => {
    const [, y, m, d, time, reason] = /^pos-(\d{4})-(\d{2})-(\d{2})-(\d{6})-(\w+)\./.exec(name)!;
    return {
      name, reason: reason as BackupReason, bytes: (await fs.promises.stat(path.join(BACKUP_DIR, name))).size,
      at: `${y}-${m}-${d} ${time.slice(0, 2)}:${time.slice(2, 4)}:${time.slice(4)}`
    };
  }));
}

// Only daily ones are cleared away; anything made on purpose is kept.
async function prune() {
  const daily = (await listBackups()).filter(b => b.reason === "daily");
  for (const old of daily.slice(KEEP)) await fs.promises.rm(path.join(BACKUP_DIR, old.name), { force: true });
}

const lines = (file: string) => {
  const unzipped = fs.createReadStream(file).pipe(createGunzip());
  return { unzipped, rows: readline.createInterface({ input: unzipped, crlfDelay: Infinity }) };
};

// Reads the whole file first, so a damaged one is caught before anything is lost.
export async function checkBackup(file: string): Promise<void> {
  let first = "", last = "";
  try {
    await pipeline(fs.createReadStream(file), createGunzip(), async source => {
      let text = "";
      for await (const chunk of source) {
        text += chunk.toString("utf8");
        if (!first && text.includes("\n")) first = text.slice(0, text.indexOf("\n"));
        text = text.slice(-64);
      }
      last = text.trim().split("\n").pop() ?? "";
    });
  } catch {
    throw new Error("That file is damaged or isn’t a backup.");
  }
  if (first !== HEADER || last !== "-- end") throw new Error("That file is incomplete or isn’t a backup.");
}

export async function restoreBackup(file: string): Promise<void> {
  await checkBackup(file);
  const conn = await connect();
  try {
    await conn.query("SET SESSION time_zone = '+00:00'");
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const table of await tableNames(conn)) await conn.query(`DROP TABLE ${mysql.escapeId(table)}`);
    for await (const row of lines(file).rows) {
      if (row && !row.startsWith("--")) await conn.query(row.replace(/;$/, ""));
    }
  } finally {
    await conn.end();
  }
}
