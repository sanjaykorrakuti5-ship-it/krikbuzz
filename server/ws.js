import { WebSocketServer } from "ws";
import { startSimulator, getRecentBalls } from "./simulator.js";

export function attachWebSocket(server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  const broadcast = (obj) => {
    const msg = JSON.stringify(obj);
    for (const client of wss.clients) {
      if (client.readyState === 1) client.send(msg);
    }
  };

  wss.on("connection", async (ws) => {
    try {
      const recent = await getRecentBalls("demo", 24);
      ws.send(JSON.stringify({ type: "history", balls: recent }));
    } catch (err) {
      console.error("History error:", err.message);
    }
  });

  startSimulator((ball) => broadcast({ type: "ball", ball }));

  return wss;
}