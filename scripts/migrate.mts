import { migrate } from "drizzle-orm/libsql/migrator";
import { mkdirSync } from "node:fs";
import { db } from "../src/db";

if (!process.env.DATABASE_URL) mkdirSync("data", { recursive: true });
await migrate(db, { migrationsFolder: "./drizzle" });
console.log("✓ Database migrated");
