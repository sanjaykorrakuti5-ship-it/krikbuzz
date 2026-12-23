import { WebSocketServer } from "ws";
import jwt from "jsonwebtoken";
import { startSimulator, getRecentBalls } from "./simulator.js";
import { scoreOver } from "./predictions.js";
import { saveChatMessage, recentMessages } from "./chat.js";

export function attachWebSocket(server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  const broadcast = (obj) => {
    const msg = JSON.stringify(obj);
    for (const client of wss.clients) {
      if (client.readyState === 1) client.send(msg);
    }
  };

  wss.on("connection", async (ws, req) => {
    const url = new URL(req.url, "http://localhost");
    const token = url.searchParams.get("token") || "";
    try {
      ws.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      ws.user = null;
    }

    try {
      const recent = await getRecentBalls("demo", 24);
      ws.send(JSON.stringify({ type: "history", balls: recent }));
      const msgs = await recentMessages("demo", 30);
      ws.send(JSON.stringify({ type: "chat_history", messages: msgs }));
    } catch (err) {
      console.error("History error:", err.message);
    }

    ws.on("message", async (raw) => {
      let payload;
      try {
        payload = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (payload.type !== "chat") return;

      if (!ws.user) {
        ws.send(JSON.stringify({ type: "chat_error", error: "Login required" }));
        return;
      }

      const result = await saveChatMessage(ws.user, "demo", payload.text);
      if (result.error) {
        ws.send(JSON.stringify({ type: "chat_error", error: result.error }));
        return;
      }
      broadcast({ type: "chat", message: result.message });
    });
  });

  startSimulator(async (ball) => {
    broadcast({ type: "ball", ball });
    if (ball.ball_in_over === 6) {
      try {
        const result = await scoreOver(ball.match_id, ball.innings, ball.over);
        if (result) {
          broadcast({ type: "over_complete", over: ball.over, ...result });
        }
      } catch (err) {
        console.error("Score error:", err.message);
      }
    }
  });

  return wss;
}