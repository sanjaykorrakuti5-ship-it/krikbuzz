import { useEffect, useState } from "react";
import { API_URL } from "./socket";

export default function AIPanel() {
  const [commentary, setCommentary] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadCommentary() {
    const res = await fetch(`${API_URL}/api/ai/commentary?matchId=demo`);
    const data = await res.json();
    setCommentary(data.commentary || "");
  }

  useEffect(() => {
    loadCommentary();
    const id = setInterval(loadCommentary, 15000);
    return () => clearInterval(id);
  }, []);

  async function handleAsk(e) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setAnswer("");
    const res = await fetch(`${API_URL}/api/ai/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ matchId: "demo", question }),
    });
    const data = await res.json();
    setAnswer(data.answer || data.error || "...");
    setQuestion("");
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/15 to-slate-900 p-5 shadow-xl">
        <div className="flex items-center gap-2">
          <span className="text-lg">🤖</span>
          <h2 className="font-bold">AI Commentary</h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {commentary || "Loading..."}
        </p>
      </div>

      <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-xl">
        <h3 className="mb-3 text-sm font-semibold text-slate-400">
          Ask about the match
        </h3>
        <form onSubmit={handleAsk} className="flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Who is batting?"
            className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-900 disabled:bg-white/10 disabled:text-slate-500"
          >
            Ask
          </button>
        </form>

        {answer && (
          <div className="mt-3 rounded-2xl bg-white/5 p-3 text-sm text-slate-200">
            {answer}
          </div>
        )}
      </div>
    </div>
  );
}