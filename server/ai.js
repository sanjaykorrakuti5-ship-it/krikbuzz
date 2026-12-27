import "dotenv/config";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-20b";

export function aiConfigured() {
  return Boolean(process.env.GROQ_API_KEY);
}

async function askGroq(system, user, maxTokens = 120) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY missing");

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.7,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Groq error ${res.status}: ${text.slice(0, 200)}`);
  }

    const data = await res.json();
  const msg = data.choices?.[0]?.message || {};
  return (msg.content || msg.reasoning || "").trim();
}

export async function generateCommentary(matchState) {
  const system =
    "You are a cricket commentator. Give ONE short, exciting commentary line (max 25 words) for the given ball. Do not invent facts not present in the data.";

  const user = JSON.stringify(matchState);
  return askGroq(system, user, 300);
}

export async function answerQuestion(question, context) {
  const system =
    "You are a cricket assistant. Answer ONLY using the match data provided. If the answer is not in the data, say you do not have that information. Keep it under 40 words.";

  const user = `Match data: ${JSON.stringify(context)}\n\nQuestion: ${question}`;
  return askGroq(system, user, 400);
}
