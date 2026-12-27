import "dotenv/config";
import { readFileSync } from "fs";
import { pool } from "./db.js";

const sql = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");

try {
  await pool.query(sql);
  console.log("✅ Tables created successfully");
} catch (err) {
  console.error("❌ Migration failed:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}