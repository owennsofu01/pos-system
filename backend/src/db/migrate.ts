import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import { writeBackup } from "./backup";
import { env } from "../config/env";

// Deliberately opens its own connection (with multipleStatements enabled,
// which the shared app pool does not use) rather than the pool in config/db —
// migrations run once, outside request handling.
export async function runMigrations() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    ssl: env.db.ssl,
    allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval,
    multipleStatements: true
  });

  await connection.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  const dir = path.join(__dirname, "migrations");
  const files = fs.readdirSync(dir).filter(f => f.endsWith(".sql")).sort();

  const [rows] = await connection.query<mysql.RowDataPacket[]>("SELECT filename FROM schema_migrations");
  const applied = new Set(rows.map(r => r.filename as string));

  const pending = files.filter(f => !applied.has(f));
  if (pending.length && applied.size) {
    // Schema changes can't be rolled back, so keep a way out.
    try { console.log(`Backed up the database first: ${await writeBackup("update")}`); }
    catch (err) { console.error("Couldn’t back up before updating the database:", (err as Error).message); }
  }

  for (const file of pending) {
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    console.log(`Applying migration ${file}...`);
    await connection.query(sql);
    await connection.query("INSERT INTO schema_migrations (filename) VALUES (?)", [file]);
  }

  console.log("Migrations up to date.");
  await connection.end();
}

if (require.main === module) {
  runMigrations().catch(err => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
}
