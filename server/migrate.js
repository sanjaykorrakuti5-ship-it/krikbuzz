import fs from "fs";
import { pool } from "./db.js";

const sql = fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8");

try {
  await pool.query(sql);
  await pool.query(
    `INSERT INTO matches (id, team_a, team_b) VALUES ('demo', 'India', 'Australia')
     ON CONFLICT (id) DO NOTHING`
  );
  const { rows } = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name"
  );
  console.log("Tables:", rows.map((r) => r.table_name).join(", "));
} catch (err) {
  console.error("Migration failed:", err);
} finally {
  await pool.end();
}