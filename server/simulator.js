import { query } from "./db.js";

const MATCH_ID = "demo";
let timer = null;

const OUTCOMES = [
  { runs: 0, w: 35 },
  { runs: 1, w: 30 },
  { runs: 2, w: 12 },
  { runs: 4, w: 14 },
  { runs: 6, w: 6 },
  { runs: 3, w: 3 },
];
const TOTAL_W = OUTCOMES.reduce((s, o) => s + o.w, 0);

function pickRuns() {
  let r = Math.random() * TOTAL_W;
  for (const o of OUTCOMES) {
    if (r < o.w) return o.runs;
    r -= o.w;
  }
  return 0;
}

function randomName(list) {
  return list[Math.floor(Math.random() * list.length)];
}

const BATTERS = ["Rohit", "Virat", "Gill", "Rahul", "Hardik", "Jadeja"];
const BOWLERS = ["Starc", "Cummins", "Hazlewood", "Zampa", "Maxwell"];

export async function startSimulator(onBall) {
  if (timer) return;

  const { rows } = await query(
    "SELECT COALESCE(MAX(seq), 0) AS maxseq FROM balls WHERE match_id = $1",
    [MATCH_ID]
  );
  let seq = Number(rows[0].maxseq);

  timer = setInterval(async () => {
    try {
      seq += 1;
      const runs = pickRuns();
      const isWicket = Math.random() < 0.06 && runs === 0;
      const over = Math.floor((seq - 1) / 6) + 1;
      const ballInOver = ((seq - 1) % 6) + 1;

      const { rows: inserted } = await query(
        `INSERT INTO balls
          (match_id, seq, innings, over, ball_in_over, batter, bowler, runs, is_wicket)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         RETURNING *`,
        [
          MATCH_ID, seq, 1, over, ballInOver,
          randomName(BATTERS), randomName(BOWLERS),
          runs, isWicket,
        ]
      );

      onBall(inserted[0]);
    } catch (err) {
      console.error("Simulator error:", err.message);
    }
  }, 4000);
}

export function stopSimulator() {
  if (timer) clearInterval(timer);
  timer = null;
}

export async function getRecentBalls(matchId = MATCH_ID, limit = 24) {
  const { rows } = await query(
    `SELECT * FROM balls WHERE match_id = $1 ORDER BY seq DESC LIMIT $2`,
    [matchId, limit]
  );
  return rows.reverse();
}