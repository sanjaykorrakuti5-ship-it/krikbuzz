import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export async function query(text, params) {
  const result = await pool.query(text, params);
  return result;
}

export async function testConnection() {
  const res = await pool.query("SELECT NOW() AS now");
  console.log("DB connected at:", res.rows[0].now);
}