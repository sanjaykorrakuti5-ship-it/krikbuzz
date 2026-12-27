import { useEffect, useState } from "react";
import { connectSocket, onSocketMessage, store } from "./socket";

export default function LiveMatch() {
  const [balls, setBalls] = useState([]);
  const [score, setScore] = useState({ runs: 0, wickets: 0 });
  const [lastOver, setLastOver] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
        const ws = connectSocket();
    setConnected(ws.readyState === WebSocket.OPEN);
    ws.addEventListener("open", () => setConnected(true));
    ws.addEventListener("close", () => setConnected(false));

    const unsub = onSocketMessage((data) => {
      if (data.type === "history") {
        setBalls(data.balls || []);
        const runs = (data.balls || []).reduce((s, b) => s + b.runs, 0);
        const wickets = (data.balls || []).filter((b) => b.is_wicket).length;
        setScore({ runs, wickets });
      }
      if (data.type === "ball") {
        setBalls((prev) => [...prev.slice(-23), data.ball]);
        setScore((prev) => ({
          runs: prev.runs + data.ball.runs,
          wickets: prev.wickets + (data.ball.is_wicket ? 1 : 0),
        }));
      }
      if (data.type === "over_complete") setLastOver(data);
    });

    return () => {
      unsub();
      ws.onopen = null;
    };
  }, []);

  const recent = [...balls].slice(-6).reverse();
  const last = balls[balls.length - 1];

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-600/30 via-slate-900 to-slate-900 p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">
            India vs Australia
          </span>
          <span
            className={`flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
              connected
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-red-500/20 text-red-300"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                connected ? "bg-emerald-400 animate-pulse" : "bg-red-400"
              }`}
            />
            {connected ? "LIVE" : "OFFLINE"}
          </span>
        </div>

        <div className="mt-4 flex items-end gap-3">
          <span className="text-6xl font-black tracking-tight">
            {score.runs}
            <span className="text-emerald-400">/{score.wickets}</span>
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          {last ? `Over ${last.over}.${last.ball_in_over} • Innings ${last.innings}` : "Waiting for first ball..."}
        </p>

        <div className="mt-4 flex gap-2">
          {recent.map((b, i) => (
            <span
              key={b.id ?? i}
              className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${
                b.is_wicket
                  ? "bg-red-500 text-white"
                  : b.runs >= 4
                  ? "bg-emerald-500 text-slate-900"
                  : "bg-white/10 text-slate-200"
              }`}
            >
              {b.is_wicket ? "W" : b.runs}
            </span>
          ))}
        </div>
      </div>

      {lastOver && (
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">
          Over {lastOver.over} done — {lastOver.totalRuns} runs,{" "}
          {lastOver.wickets} wicket(s). {lastOver.correctCount} correct!
        </div>
      )}

      <div>
        <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Ball by ball
        </h2>
        <div className="space-y-2">
          {[...balls].reverse().map((b) => (
            <div
              key={b.id}
              className="flex items-center gap-3 rounded-2xl border border-white/5 bg-white/5 p-3"
            >
              <span className="w-10 text-center text-[11px] font-mono text-slate-500">
                {b.over}.{b.ball_in_over}
              </span>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  b.is_wicket
                    ? "bg-red-500 text-white"
                    : b.runs >= 4
                    ? "bg-emerald-500 text-slate-900"
                    : "bg-white/10 text-slate-200"
                }`}
              >
                {b.is_wicket ? "W" : b.runs}
              </span>
              <span className="text-sm leading-snug text-slate-300">
                {b.commentary}
              </span>
            </div>
          ))}
          {balls.length === 0 && (
            <p className="rounded-2xl border border-white/5 bg-white/5 p-6 text-center text-sm text-slate-500">
              Waiting for the match to start...
            </p>
          )}
        </div>
      </div>
    </div>
  );
}