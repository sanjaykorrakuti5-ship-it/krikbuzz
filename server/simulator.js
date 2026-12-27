import { query } from "./db.js";

const MATCH_ID = "demo";
const BALL_INTERVAL_MS = 2000;
const MAX_OVERS = 20;
const MAX_WICKETS = 10;
const NEW_MATCH_PAUSE_MS = 30000;

const BATSMEN = ["Rohit", "Virat", "Gill", "Rahul", "Hardik"];
const BOWLERS = ["Starc", "Cummins", "Hazlewood", "Zampa", "Green"];

const RUN_OPTIONS = [0, 0, 0, 1, 1, 1, 2, 3, 4, 6];

let running = false;
let timer = null;
let busy = false;
let pauseUntil = 0;

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildCommentary(runs, isWicket, batsman, bowler) {
  if (isWicket) return `OUT! ${bowler} gets ${batsman}. Big wicket!`;
  if (runs === 6) return `SIX! ${batsman} launches ${bowler} over the ropes!`;
  if (runs === 4) return `FOUR! Beautiful shot by ${batsman}.`;
  if (runs === 0) return `Dot ball. ${bowler} keeps it tight.`;
  return `${runs} run${runs > 1 ? "s" : ""} taken by ${batsman}.`;
}

async function nextBallPosition() {
  const result = await query(
    `SELECT innings, over, ball_in_over
     FROM balls
     WHERE match_id = $1
     ORDER BY id DESC
     LIMIT 1`,
    [MATCH_ID]
  );

  if (result.rows.length === 0) {
    return { innings: 1, over: 1, ball_in_over: 1 };
  }

  let { innings, over, ball_in_over } = result.rows[0];

  const w = await query(
    `SELECT COUNT(*)::int AS wickets FROM balls
     WHERE match_id = $1 AND innings = $2 AND is_wicket = TRUE`,
    [MATCH_ID, innings]
  );

  const inningsOver =
    w.rows[0].wickets >= MAX_WICKETS ||
    (over >= MAX_OVERS && ball_in_over >= 6);

  if (inningsOver) {
    if (innings >= 2) {
      if (Date.now() < pauseUntil) return null;
      await query("DELETE FROM balls WHERE match_id = $1", [MATCH_ID]);
      pauseUntil = Date.now() + NEW_MATCH_PAUSE_MS;
      return { innings: 1, over: 1, ball_in_over: 1 };
    }
    return { innings: innings + 1, over: 1, ball_in_over: 1 };
  }

  ball_in_over += 1;
  if (ball_in_over > 6) {
    ball_in_over = 1;
    over += 1;
  }
  return { innings, over, ball_in_over };
}

async function generateBall() {
  const pos = await nextBallPosition();
  if (!pos) return null;

  const { innings, over, ball_in_over } = pos;
  const batsman = pick(BATSMEN);
  const bowler = pick(BOWLERS);
  const isWicket = Math.random() < 0.06;
  const runs = isWicket ? 0 : pick(RUN_OPTIONS);
  const commentary = buildCommentary(runs, isWicket, batsman, bowler);

  const result = await query(
    `INSERT INTO balls
       (match_id, innings, over, ball_in_over, batsman, bowler, runs, is_wicket, commentary)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (match_id, innings, over, ball_in_over) DO NOTHING
     RETURNING id, match_id, innings, over, ball_in_over, batsman, bowler, runs, is_wicket, commentary, created_at`,
    [MATCH_ID, innings, over, ball_in_over, batsman, bowler, runs, isWicket, commentary]
  );

  return result.rows[0] || null;
}

export function startSimulator(onBall) {
  if (running) return;
  running = true;

  timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      const ball = await generateBall();
      if (ball && typeof onBall === "function") {
        await onBall(ball);
      }
    } catch (err) {
      console.error("Simulator error:", err.message);
    } finally {
      busy = false;
    }
  }, BALL_INTERVAL_MS);
}

export function stopSimulator() {
  running = false;
  if (timer) clearInterval(timer);
  timer = null;
}

export async function getRecentBalls(matchId, limit = 24) {
  const result = await query(
    `SELECT id, match_id, innings, over, ball_in_over, batsman, bowler, runs, is_wicket, commentary, created_at
     FROM balls
     WHERE match_id = $1
     ORDER BY id DESC
     LIMIT $2`,
    [matchId, limit]
  );
  return result.rows.reverse();
}

export async function getScore(matchId, innings) {
  const r = await query(
    `SELECT COALESCE(SUM(runs), 0)::int AS runs,
            COUNT(*) FILTER (WHERE is_wicket)::int AS wickets
     FROM balls WHERE match_id = $1 AND innings = $2`,
    [matchId, innings]
  );
  return r.rows[0];
}