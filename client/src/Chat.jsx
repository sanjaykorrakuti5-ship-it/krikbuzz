import { useEffect, useRef, useState } from "react";
import { connectSocket, onSocketMessage, sendChat } from "./socket";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const me = JSON.parse(localStorage.getItem("user") || "null");
  const loggedIn = Boolean(localStorage.getItem("token"));

  useEffect(() => {
    connectSocket();
    const unsub = onSocketMessage((data) => {
      if (data.type === "chat_history") setMessages(data.messages || []);
      if (data.type === "chat") setMessages((prev) => [...prev, data.message]);
      if (data.type === "chat_error") {
        setError(data.error);
        setTimeout(() => setError(""), 3000);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;
    sendChat(text);
    setText("");
  }

  return (
    <div className="flex flex-col rounded-3xl border border-white/10 bg-slate-900/60 shadow-xl">
      <div className="h-[26rem] overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="mt-16 text-center text-sm text-slate-500">
            No messages yet. Say hi! 👋
          </p>
        )}
        {messages.map((m) => {
          const mine = me && m.user_name === me.name;
          return (
            <div
              key={m.id}
              className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
            >
              <span className="mb-0.5 px-1 text-[11px] text-slate-500">
                {m.user_name}
              </span>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  mine
                    ? "rounded-br-sm bg-emerald-500 text-slate-900"
                    : "rounded-bl-sm bg-white/10 text-slate-200"
                }`}
              >
                {m.message}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {error && <p className="px-4 pb-1 text-xs text-red-400">{error}</p>}

      <form onSubmit={handleSend} className="flex gap-2 border-t border-white/10 p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={loggedIn ? "Type a message..." : "Login to chat"}
          disabled={!loggedIn}
          className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!loggedIn}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-900 disabled:bg-white/10 disabled:text-slate-500"
        >
          Send
        </button>
      </form>
    </div>
  );
}