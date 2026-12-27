import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "http";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import jwt from "jsonwebtoken";

import { signup, login, me } from "./auth.js";
import { createPrediction, myPredictions, leaderboard } from "./predictions.js";
import { chatHistory, deleteMessage } from "./chat.js";
import { generateCommentary, answerQuestion, aiConfigured } from "./ai.js";
import { query } from "./db.js";
import { attachWebSocket } from "./ws.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = http.createServer(app);

const ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "https://krikbuzz.vercel.app",
];

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
      return cb(null, true);
    },
    credentials: true,
  })
);
app.use(express.json());

function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
}

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.post("/api/auth/signup", signup);
app.post("/api/auth/login", login);
app.get("/api/auth/me", authRequired, me);

app.post("/api/predictions", authRequired, createPrediction);
app.get("/api/predictions/mine", authRequired, myPredictions);
app.get("/api/predictions/leaderboard", leaderboard);

app.get("/api/chat", chatHistory);
app.delete("/api/chat/:id", authRequired, deleteMessage);

app.get("/api/ai/commentary", async (req, res) => {
  try {
    const matchId = req.query.matchId || "demo";
    const r = await query(
      `SELECT innings, over, ball_in_over, batsman, bowler, runs, is_wicket, commentary
       FROM balls WHERE match_id = $1 ORDER BY id DESC LIMIT 1`,
      [matchId]
    );
    const ball = r.rows[0];
    if (!ball) return res.json({ commentary: "Match about to begin. Stay tuned!" });

    if (!aiConfigured()) {
      return res.json({ commentary: ball.commentary, ai: false });
    }

    const text = await generateCommentary(ball);
    res.json({ commentary: text, ai: true });
  } catch (err) {
    console.error("AI commentary error:", err.message);
    res.status(500).json({ error: "Failed to generate commentary" });
  }
});

app.post("/api/ai/ask", async (req, res) => {
  try {
    const { matchId = "demo", question = "" } = req.body;
    const r = await query(
      `SELECT innings, over, ball_in_over, batsman, bowler, runs, is_wicket, commentary
       FROM balls WHERE match_id = $1 ORDER BY id DESC LIMIT 12`,
      [matchId]
    );
    const balls = r.rows;
    if (balls.length === 0) return res.json({ answer: "No ball has been bowled yet." });

    const context = {
      recentBalls: balls,
      totalRuns: balls.reduce((s, b) => s + b.runs, 0),
      wickets: balls.filter((b) => b.is_wicket).length,
    };

    if (!aiConfigured()) {
      return res.json({
        answer: `AI is not configured. Recent: ${context.totalRuns} runs, ${context.wickets} wicket(s).`,
        ai: false,
      });
    }

    const answer = await answerQuestion(question, context);
    res.json({ answer, ai: true });
  } catch (err) {
    console.error("AI ask error:", err.message);
    res.status(500).json({ error: "Failed to answer" });
  }
});

attachWebSocket(server);

const distPath = path.join(__dirname, "../client/dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`API on port ${PORT}`);
  console.log(`WebSocket ready at /ws`);
});