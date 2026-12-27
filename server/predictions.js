import { query } from "./db.js";

const VALID = ["over_6_plus", "over_under_6", "wicket", "boundary"];

export async function createPrediction(req, res) {
  try {
    const { matchId, innings, over, prediction } = req.body;
    if (!matchId || !innings || !over || !prediction) {
      return res.status(400).json({ error: "matchId, innings, over, prediction required" });
    }
    if (!VALID.includes(prediction)) {
      return res.status(400).json({ error: "Invalid prediction option" });
    }

    const result = await query(
      `INSERT INTO predictions (match_id, user_id, innings, over, prediction)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, match_id, innings, over, prediction, points`,
      [matchId, req.user.id, innings, over, prediction]
    );

    res.status(201).json({ prediction: result.rows[0] });
  } catch (err) {
    console.error("Prediction error:", err.message);
    res.status(500).json({ error: "Failed to save prediction" });
  }
}

export async function myPredictions(req, res) {
  try {
    const result = await query(
      "SELECT * FROM predictions WHERE user_id = $1 ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json({ predictions: result.rows });
  } catch (err) {
    console.error("My predictions error:", err.message);
    res.status(500).json({ error: "Failed to load predictions" });
  }
}

export async function leaderboard(req, res) {
  try {
    const result = await query(
      `SELECT u.id, u.name, COALESCE(SUM(p.points), 0) AS total_points
       FROM users u
       LEFT JOIN predictions p ON p.user_id = u.id
       GROUP BY u.id, u.name
       ORDER BY total_points DESC, u.name ASC
       LIMIT 50`
    );
    res.json({ leaders: result.rows });
  } catch (err) {
    console.error("Leaderboard error:", err.message);
    res.status(500).json({ error: "Failed to load leaderboard" });
  }
}

export async function scoreOver(matchId, innings, over) {
  const balls = await query(
    `SELECT runs, is_wicket FROM balls
     WHERE match_id = $1 AND innings = $2 AND over = $3`,
    [matchId, innings, over]
  );

  if (balls.rows.length === 0) return null;

  const totalRuns = balls.rows.reduce((sum, b) => sum + b.runs, 0);
  const wickets = balls.rows.filter((b) => b.is_wicket).length;
  const hasBoundary = balls.rows.some((b) => b.runs >= 4);

  const outcomes = new Set();
  if (totalRuns >= 6) outcomes.add("over_6_plus");
  if (totalRuns < 6) outcomes.add("over_under_6");
  if (wickets > 0) outcomes.add("wicket");
  if (hasBoundary) outcomes.add("boundary");

  const preds = await query(
    `SELECT id, prediction FROM predictions
     WHERE match_id = $1 AND innings = $2 AND over = $3 AND points = 0`,
    [matchId, innings, over]
  );

  let correctCount = 0;
  for (const p of preds.rows) {
    if (outcomes.has(p.prediction)) {
      await query("UPDATE predictions SET points = 10 WHERE id = $1", [p.id]);
      correctCount++;
    }
  }

  return { totalRuns, wickets, hasBoundary, correctCount };
}