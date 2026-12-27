const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:4000/ws";

let socket = null;
const listeners = new Set();

function deriveScore(balls) {
  if (!balls.length) return { runs: 0, wickets: 0 };
  const inn = balls[balls.length - 1].innings;
  const ib = balls.filter((b) => b.innings === inn);
  return {
    runs: ib.reduce((s, b) => s + b.runs, 0),
    wickets: ib.filter((b) => b.is_wicket).length,
  };
}

export const store = {
  balls: [],
  score: { runs: 0, wickets: 0 },
  lastOver: null,
  connected: false,
};

function handle(data) {
  if (data.type === "history") {
    store.balls = data.balls || [];
    store.score = data.score || deriveScore(store.balls);
  }

  if (data.type === "ball") {
    const isNewMatch =
      data.ball.innings === 1 &&
      data.ball.over === 1 &&
      data.ball.ball_in_over === 1;

    if (isNewMatch) {
      store.balls = [data.ball];
      store.lastOver = null;
    } else {
      const exists = store.balls.some((b) => b.id === data.ball.id);
      if (!exists) store.balls = [...store.balls, data.ball].slice(-200);
    }

    if (data.score) store.score = data.score;
    else store.score = deriveScore(store.balls);
  }

  if (data.type === "over_complete") {
    store.lastOver = data;
  }

  listeners.forEach((fn) => fn(data));
}

export function connectSocket() {
  if (
    socket &&
    (socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING)
  ) {
    return socket;
  }

  const token = localStorage.getItem("token") || "";
  socket = new WebSocket(`${WS_URL}?token=${token}`);

  socket.addEventListener("open", () => {
    store.connected = true;
    listeners.forEach((fn) => fn({ type: "status" }));
  });

  socket.addEventListener("close", () => {
    store.connected = false;
    listeners.forEach((fn) => fn({ type: "status" }));
    setTimeout(connectSocket, 3000);
  });

  socket.addEventListener("message", (event) => {
    try {
      handle(JSON.parse(event.data));
    } catch {
      // ignore malformed
    }
  });

  return socket;
}

export function onSocketMessage(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function sendChat(text) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "chat", text }));
  }
}

export { API_URL };