import { query } from "./db.js";

const BANNED = ["spam", "scam", "abuse", "idiot", "stupid"];

const RATE = new Map();
const LIMIT = 5;
const WINDOW = 10000;

function isRateLimited(userId) {
  const now = Date.now();
  const times = (RATE.get(userId) || []).filter((t) => now - t < WINDOW);
  times.push(now);
  RATE.set(userId, times);
  return times.length > LIMIT;
}

function moderate(text) {
  const clean = text.trim().replace(/\s+/g, " ");
  const lower = clean.toLowerCase();
  const found = BANNED.find((w) => lower.includes(w));
  return { clean, blocked: Boolean(found), reason: found };
}

export async function saveChatMessage(user, matchId, rawText) {
  if (!rawText || typeof rawText !== "string") {
    return { error: "Message required" };
  }
  if (rawText.length > 200) {
    return { error: "Message too long (max 200)" };
  }
  if (isRateLimited(user.id)) {
    return { error: "Slow down, too many messages" };
  }

  const { clean, blocked, reason } = moderate(rawText);
  if (blocked) {
    return { error: `Message blocked: contains "${reason}"` };
  }

  const { rows } = await query(
    `INSERT INTO chat_messages (match_id, user_id, text)
     VALUES ($1,$2,$3)
     RETURNING id, match_id, user_id, text, created_at`,
    [matchId, user.id, clean]
  );
  return { message: { ...rows[0], name: user.name, role: user.role } };
}

export async function recentMessages(matchId = "demo", limit = 50) {
  const { rows } = await query(
    `SELECT c.id, c.match_id, c.user_id, c.text, c.created_at, u.name, u.role
     FROM chat_messages c
     JOIN users u ON u.id = c.user_id
     WHERE c.match_id = $1
     ORDER BY c.id DESC
     LIMIT $2`,
    [matchId, limit]
  );
  return rows.reverse();
}

export async function deleteMessage(req, res) {
  const { id } = req.params;
  const { rowCount } = await query(
    "DELETE FROM chat_messages WHERE id = $1",
    [id]
  );
  if (rowCount === 0) return res.status(404).json({ error: "Not found" });
  res.json({ deleted: true });
}

export async function chatHistory(req, res) {
  const messages = await recentMessages(req.query.matchId || "demo");
  res.json({ messages });
}