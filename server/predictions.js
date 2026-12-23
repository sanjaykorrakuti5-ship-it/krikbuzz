import { query } from "./db.js";

const BUCKETS = {
  "0-5": [0, 5],
  "6-10": [6, 10],
  "11+": [11, Infinity],
};

export async function createPrediction(req, res) {
  const { matchId = "demo", innings = 1, over, bucket } = req.body || {};
  if (!over || !BUCKETS[bucket]) {
    return res.status(400).json({ error: "over and valid bucket required" });
  }

  const { rows: last } = await query(
    "SELECT COALESCE(MAX(seq),0) AS maxseq FROM balls WHERE match_id = $1",
    [matchId]
  );
  const currentOver = Math.floor(Number(last[0].maxseq) / 6) + 1;
  if (Number(over) < currentOver) {
    return res.status(400).json({ error: "This over has already started" });
  }

  try {
    const { rows } = await query(
      `INSERT INTO predictions (user_id, match_id, innings, over, bucket)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (user_id, match_id, innings, over)
       DO UPDATE SET bucket = EXCLUDED.bucket, points = NULL
       RETURNING *`,
      [req.user.id, matchId, innings, over, bucket]
    );
    res.status(201).json({ prediction: rows[0] });
  } catch (err) {
    res.status(500).json({ error: "Prediction failed" });
  }
}

export async function myPredictions(req, res) {
  const { rows } = await query(
    `SELECT * FROM predictions WHERE user_id = $1 ORDER BY innings, over`,
    [req.user.id]
  );
  res.json({ predictions: rows });
}

export async function leaderboard(req, res) {
  const { rows } = await query(
    `SELECT u.name, u.id,
            COALESCE(SUM(p.points), 0)::int AS points,
            COUNT(p.id)::int AS predictions
     FROM users u
     LEFT JOIN predictions p ON p.user_id = u.id AND p.points IS NOT NULL
     GROUP BY u.id, u.name
     ORDER BY points DESC, u.name ASC
     LIMIT 50`
  );
  res.json({ leaderboard: rows });
}

export async function scoreOver(matchId, innings, over) {
  const { rows: balls } = await query(
    `SELECT runs FROM balls
     WHERE match_id = $1 AND innings = $2 AND over = $3`,
    [matchId, innings, over]
  );
  if (balls.length < 6) return;

  const total = balls.reduce((s, b) => s + b.runs, 0);
  const correct = Object.entries(BUCKETS)
    .filter(([, [lo, hi]]) => total >= lo && total <= hi)
    .map(([k]) => k)[0];

  const points = total >= 11 ? 15 : total >= 6 ? 10 : 5;

  await query(
    `UPDATE predictions SET points = CASE WHEN bucket = $4 THEN $5 ELSE 0 END
     WHERE match_id = $1 AND innings = $2 AND over = $3 AND points IS NULL`,
    [matchId, innings, over, correct, points]
  );

  return { total, correct, points };
}