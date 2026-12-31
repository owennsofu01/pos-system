import bcrypt from "bcrypt";
import { pool } from "../config/db";
import { staffRepository } from "../repositories/staffRepository";
import { temporaryPassword } from "../utils/passwords";

// For when nobody can sign in to reset it from Settings:
//   npm run reset-password -- someone@example.com
async function run() {
  const email = process.argv[2];
  if (!email) throw new Error("Add the account’s email, e.g. npm run reset-password -- someone@example.com");
  const staff = await staffRepository.findByEmail(email);
  if (!staff) throw new Error(`No account uses ${email}.`);
  const password = temporaryPassword();
  await staffRepository.setPassword(staff.id, await bcrypt.hash(password, 10), true);
  console.log(`Temporary password for ${staff.name}: ${password}\nThey’ll choose their own when they sign in.`);
}

run()
  .catch(err => { console.error((err as Error).message); process.exitCode = 1; })
  .finally(() => pool.end());
