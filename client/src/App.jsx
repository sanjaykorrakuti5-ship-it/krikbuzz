import { useState } from "react";
import LiveMatch from "./LiveMatch";
import Chat from "./Chat";
import Auth from "./Auth";
import Predictions from "./Predictions";
import AIPanel from "./AIPanel";

const TABS = [
  { key: "live", label: "Live", icon: "🏏" },
  { key: "predict", label: "Predict", icon: "🎯" },
  { key: "chat", label: "Chat", icon: "💬" },
  { key: "ai", label: "AI", icon: "🤖" },
];

export default function App() {
  const [tab, setTab] = useState("live");

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-lg">
              🏏
            </span>
            <div>
              <h1 className="text-sm font-bold leading-none">Krikbuzz Live</h1>
              <p className="text-[11px] text-emerald-400">ball by ball</p>
            </div>
          </div>
          <Auth />
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pb-28 pt-4">
        {tab === "live" && <LiveMatch />}
        {tab === "predict" && <Predictions />}
        {tab === "chat" && <Chat />}
        {tab === "ai" && <AIPanel />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-md">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex flex-1 flex-col items-center gap-1 py-3 text-xs transition ${
                tab === t.key ? "text-emerald-400" : "text-slate-500"
              }`}
            >
              <span className="text-lg">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}