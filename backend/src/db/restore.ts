import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { pool } from "../config/db";
import { BACKUP_DIR, checkBackup, listBackups, restoreBackup, writeBackup } from "./backup";
import { runMigrations } from "./migrate";

// Puts a backup back, replacing everything in the database:
//   npm run restore                 lists the backups
//   npm run restore -- <file>       restores one
async function run() {
  const wanted = process.argv[2];
  if (!wanted) {
    const all = await listBackups();
    console.log(all.length ? `Backups in ${BACKUP_DIR}:\n${all.map(b => `  ${b.name}`).join("\n")}\n\nTo restore one: npm run restore -- <name>` : `No backups in ${BACKUP_DIR}.`);
    return;
  }
  const file = [path.resolve(process.env.INIT_CWD ?? ".", wanted), path.join(BACKUP_DIR, wanted)].find(f => fs.existsSync(f));
  if (!file) throw new Error(`Can’t find ${wanted}.`);
  await checkBackup(file);

  if (process.argv[3] !== "--yes") {
    const ask = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await ask.question(`This replaces everything in the database with ${path.basename(file)}. Stop the app first.\nType RESTORE to continue: `);
    ask.close();
    if (answer.trim() !== "RESTORE") { console.log("Nothing was changed."); return; }
  }
  console.log(`Saved what was there as ${await writeBackup("restore")}`);
  await restoreBackup(file);
  await runMigrations(); // an older backup may predate recent changes
  console.log("Restored. Start the app again.");
}

run()
  .catch(err => { console.error((err as Error).message); process.exitCode = 1; })
  .finally(() => pool.end());
