// Creates (or resets the password of) a platform admin.
// Usage inside the container:
//   docker compose exec app node deploy/create-admin.mjs you@example.com "Your Name" 'a-long-password'
import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";

const [email, name, password] = process.argv.slice(2);
if (!email || !name || !password || password.length < 10) {
  console.error('Usage: node deploy/create-admin.mjs <email> "<name>" <password (10+ chars)>');
  process.exit(1);
}
const client = createClient({ url: process.env.DATABASE_URL ?? "file:/data/reys.db" });
const hash = await bcrypt.hash(password, 10);
const existing = await client.execute({ sql: "SELECT id FROM users WHERE email = ?", args: [email] });
if (existing.rows.length) {
  await client.execute({
    sql: "UPDATE users SET password_hash = ?, role = 'admin', name = ? WHERE email = ?",
    args: [hash, name, email],
  });
  console.log(`✓ Updated ${email} (now a platform admin)`);
} else {
  await client.execute({
    sql: "INSERT INTO users (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, 'admin')",
    args: [crypto.randomUUID(), email, name, hash],
  });
  console.log(`✓ Created platform admin ${email}`);
}
client.close();
