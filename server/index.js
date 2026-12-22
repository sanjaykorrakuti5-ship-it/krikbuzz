import express from "express";
import { signup, login, me, requireAuth } from "./auth.js";
import http from "http";
import { attachWebSocket } from "./ws.js";
import cors from "cors";
import "dotenv/config";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});
app.post("/api/auth/signup", signup);
app.post("/api/auth/login", login);
app.get("/api/auth/me", requireAuth, me);

const PORT = process.env.PORT || 4000;
const server = http.createServer(app);
attachWebSocket(server);

server.listen(process.env.PORT || 4000, () => {
  console.log(`API on port ${process.env.PORT || 4000}`);
});