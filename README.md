# Krikbuzz Live

A mobile-first real-time cricket experience: live ball-by-ball simulation,
predictions, leaderboard, moderated chat, and grounded AI commentary/Q&A.

## Live Demo

- App: https://your-live-link.example.com
- Repo: https://github.com/sanjaykorrakuti5-ship-it/krikbuzz

## Features

- Live ball-by-ball score with a demo match simulator
- Sequenced ball replay for new clients (last 24 balls)
- JWT authentication with fan / admin roles
- Per-over predictions and a global leaderboard
- Real-time moderated chat over WebSockets
- Grounded AI commentary and match Q&A (Groq LLM, falls back to match data)

## Tech Stack

- Frontend: React (Vite) + Tailwind CSS
- Backend: Node.js + Express + WebSocket (ws)
- Database: PostgreSQL (Neon)
- AI: Groq LLM, grounded on stored match data

## Project Structure
Krikbuzz/
client/ React frontend (Vite + Tailwind)
server/ Express API + WebSocket + simulator
README.md
ARCHITECTURE.md

## Getting Started

### 1. Backend

```bash
cd server
npm install
```

Create `server/.env`:
DATABASE_URL=your_neon_connection_string
JWT_SECRET=your_long_random_secret
PORT=4000
GROQ_API_KEY=your_groq_key

Set up the database:

```bash
node migrate.js
npm run dev
```

The API runs on http://localhost:4000 and WebSocket on /ws.

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173

## Environment Variables

| Variable       | Where  | Purpose                          |
|----------------|--------|----------------------------------|
| DATABASE_URL   | server | Neon PostgreSQL connection       |
| JWT_SECRET     | server | Signs auth tokens                |
| PORT           | server | API port (default 4000)          |
| GROQ_API_KEY   | server | AI commentary / Q&A              |

Never commit `.env` files. They are git-ignored.

## API Overview

- `GET /api/health` — health check
- `POST /api/auth/signup` / `POST /api/auth/login` — auth
- `GET /api/auth/me` — current user
- `POST /api/predictions` — submit a prediction
- `GET /api/predictions/leaderboard` — leaderboard
- `GET /api/ai/commentary` — AI commentary
- `POST /api/ai/ask` — ask the AI about the match
- WebSocket `/ws` — live balls, chat, over results

## Author

Sanjay Korrakuti