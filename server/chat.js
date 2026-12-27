import { query } from "./db.js";

export async function saveChatMessage(user, matchId, text) {
  try {
    const message = String(text || "").trim();
    if (!message) {
      return { error: "Message cannot be empty" };
    }
    if (message.length > 500) {
      return { error: "Message too long (max 500 chars)" };
    }

    const result = await query(
      `INSERT INTO chat_messages (match_id, user_id, message)
       VALUES ($1, $2, $3)
       RETURNING id, match_id, message, created_at`,
      [matchId, user.id, message]
    );

    const row = result.rows[0];
    return {
      message: {
        id: row.id,
        match_id: row.match_id,
        message: row.message,
        user_name: user.name,
        created_at: row.created_at,
      },
    };
  } catch (err) {
    console.error("Save chat error:", err.message);
    return { error: "Failed to save message" };
  }
}

export async function recentMessages(matchId, limit = 30) {
  const result = await query(
    `SELECT c.id, c.match_id, c.message, c.created_at, u.name AS user_name
     FROM chat_messages c
     JOIN users u ON u.id = c.user_id
     WHERE c.match_id = $1 AND c.is_flagged = FALSE
     ORDER BY c.created_at DESC
     LIMIT $2`,
    [matchId, limit]
  );
  return result.rows.reverse();
}

export async function chatHistory(req, res) {
  try {
    const matchId = req.query.matchId || "demo";
    const messages = await recentMessages(matchId, 100);
    res.json({ messages });
  } catch (err) {
    console.error("Chat history error:", err.message);
    res.status(500).json({ error: "Failed to load chat" });
  }
}

export async function deleteMessage(req, res) {
  try {
    const { id } = req.params;
    const result = await query(
      "DELETE FROM chat_messages WHERE id = $1 RETURNING id",
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Message not found" });
    }
    res.json({ deleted: result.rows[0].id });
  } catch (err) {
    console.error("Delete message error:", err.message);
    res.status(500).json({ error: "Failed to delete message" });
  }
}