import crypto from "node:crypto";
import { pool } from "../config/db";
import { env } from "../config/env";
import { runMigrations } from "./migrate";
import { seedDatabase } from "./seed";

// Runs once at server start so a hosted deploy needs no manual steps:
//  1. applies pending migrations,
//  2. makes sure JWT signing secrets exist (generated once, kept in the DB,
//     unless JWT_SECRET / JWT_REFRESH_SECRET are set in the environment),
//  3. loads the sample data on an empty database — only when SEED_PASSWORD is
//     set, and never over existing data, so the demo staff accounts get the
//     owner's chosen password instead of the public "till-2026".
export async function bootstrap() {
  await runMigrations();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_secrets (
      name VARCHAR(60) PRIMARY KEY,
      value VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  env.jwt.accessSecret ||= await secret("jwt_access");
  env.jwt.refreshSecret ||= await secret("jwt_refresh");

  const [rows]: any = await pool.query("SELECT COUNT(*) AS n FROM staff");
  if (Number(rows[0].n) > 0) return;

  const seedPassword = process.env.SEED_PASSWORD;
  if (!seedPassword) {
    console.warn("Database is empty and SEED_PASSWORD is not set: no staff accounts exist yet. Set SEED_PASSWORD and restart to load the sample data.");
    return;
  }
  if (env.isProduction && seedPassword === "till-2026") {
    console.warn("Refusing to seed with the public demo password in production. Choose a different SEED_PASSWORD.");
    return;
  }
  console.log("Empty database: loading sample data…");
  await seedDatabase(seedPassword, false);
}

async function secret(name: string): Promise<string> {
  await pool.query("INSERT IGNORE INTO app_secrets (name, value) VALUES (?, ?)", [name, crypto.randomBytes(48).toString("hex")]);
  const [rows]: any = await pool.query("SELECT value FROM app_secrets WHERE name = ?", [name]);
  return rows[0].value as string;
}
