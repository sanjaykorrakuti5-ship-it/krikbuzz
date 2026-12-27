import { useEffect, useState } from "react";
import { API_URL, connectSocket, onSocketMessage } from "./socket";

const OPTIONS = [
  { key: "over_6_plus", label: "6+ runs" },
  { key: "over_under_6", label: "Under 6" },
  { key: "wicket", label: "Wicket" },
  { key: "boundary", label: "Boundary" },
];

export default function Predictions() {
  const [current, setCurrent] = useState({ innings: 1, over: 1 });
  const [selected, setSelected] = useState("");
  const [leaders, setLeaders] = useState([]);
  const [message, setMessage] = useState("");
  const loggedIn = Boolean(localStorage.getItem("token"));

  useEffect(() => {
    connectSocket();
    const unsub = onSocketMessage((data) => {
      if (data.type === "ball" && data.ball) {
        setCurrent({ innings: data.ball.innings, over: data.ball.over });
      }
    });
    return unsub;
  }, []);

  async function loadLeaderboard() {
    const res = await fetch(`${API_URL}/api/predictions/leaderboard`);
    const data = await res.json();
    setLeaders(data.leaders || []);
  }

  useEffect(() => {
    loadLeaderboard();
    const id = setInterval(loadLeaderboard, 15000);
    return () => clearInterval(id);
  }, []);

  async function submit() {
    if (!selected) return;
    setMessage("");
    const res = await fetch(`${API_URL}/api/predictions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        matchId: "demo",
        innings: current.innings,
        over: current.over,
        prediction: selected,
      }),
    });
    const data = await res.json();
    if (!res.ok) return setMessage(data.error || "Failed");
    setMessage("Prediction saved! 🎯");
    setSelected("");
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Predict Over {current.over}</h2>
          <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] text-slate-400">
            +10 pts
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          What happens this over?
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {OPTIONS.map((o) => (
            <button
              key={o.key}
              onClick={() => setSelected(o.key)}
              disabled={!loggedIn}
              className={`rounded-2xl border py-3 text-sm font-semibold transition ${
                selected === o.key
                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                  : "border-white/10 bg-white/5 text-slate-300"
              } disabled:opacity-50`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <button
          onClick={submit}
          disabled={!loggedIn || !selected}
          className="mt-3 w-full rounded-2xl bg-emerald-500 py-3 text-sm font-bold text-slate-900 disabled:bg-white/10 disabled:text-slate-500"
        >
          {loggedIn ? "Submit prediction" : "Login to predict"}
        </button>
        {message && <p className="mt-2 text-center text-sm text-emerald-400">{message}</p>}
      </div>

      <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-xl">
        <h3 className="mb-3 font-bold">🏆 Leaderboard</h3>
        <ol className="space-y-2">
          {leaders.map((l, i) => (
            <li key={l.id} className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-slate-300">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    i === 0
                      ? "bg-amber-400 text-slate-900"
                      : i === 1
                      ? "bg-slate-300 text-slate-900"
                      : i === 2
                      ? "bg-amber-700 text-white"
                      : "bg-white/10 text-slate-400"
                  }`}
                >
                  {i + 1}
                </span>
                {l.name}
              </span>
              <span className="text-sm font-bold text-emerald-400">
                {l.total_points}
              </span>
            </li>
          ))}
          {leaders.length === 0 && (
            <li className="text-sm text-slate-500">No scores yet.</li>
          )}
        </ol>
      </div>
    </div>
  );
}