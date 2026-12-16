// Applies Drizzle migrations at container start. Plain JS so the image needs no tsx.
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

const url = process.env.DATABASE_URL ?? "file:/data/reys.db";
const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
await client.execute("PRAGMA journal_mode = WAL");
await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
client.close();
console.log("✓ Database migrated");
