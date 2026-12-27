# Architecture

## Overview

Krikbuzz Live is split into a React client and a Node.js server. The server
owns the database, runs the ball simulator, and pushes live updates over a
WebSocket. The client is a mobile-first single page app.
+-------------------+ REST (fetch) +-------------------+

| React (Vite) | <------------------------> | Express API |

| Tailwind UI | | JWT auth |

| | WebSocket /ws | |

| Live / Chat / | <------------------------> | ws + simulator | +-------------------+ +---------+---------+
|
+-------v--------+
| PostgreSQL |
| (Neon) |
+----------------+


## Backend Components

### `index.js`
Creates the HTTP server, mounts REST routes, and attaches the WebSocket
server. Serves the built client in production.

### `db.js`
A thin `pg` Pool wrapper exposing a `query()` helper.

### `auth.js`
Handles signup, login, and current-user lookup. Passwords are hashed, and a
JWT is issued on login. A middleware validates the bearer token and attaches
`req.user`.

### `simulator.js`
Generates a demo match ball every few seconds: computes the next position
(innings / over / ball_in_over) from the database, generates runs, wickets,
and commentary, inserts the ball, and calls back so the ball can be broadcast.

### `predictions.js`
Stores per-over predictions, scores them when an over completes (10 points for
a correct call), and builds the leaderboard with a SQL aggregate.

### `chat.js`
Persists chat messages and returns recent history. Flagged messages are
excluded from feeds.

### `ai.js`
Wraps the Groq chat completions API. `generateCommentary` and
`answerQuestion` are grounded: they only receive match data, and the system
prompt forbids inventing facts. If no API key is set, the server falls back to
stored commentary.

### `ws.js`
Accepts WebSocket connections, authenticates the optional token, sends recent
balls and chat history on connect, broadcasts new balls and chat messages, and
triggers over scoring when the sixth ball of an over is bowled.

## Data Flow

1. The simulator inserts a new ball and calls the broadcast callback.
2. `ws.js` broadcasts `{ type: "ball" }` to all connected clients.
3. On the 6th ball of an over, `scoreOver` awards points to correct predictions
   and a `{ type: "over_complete" }` message is broadcast.
4. Clients render the new score, ball feed, and any over summary.

## Database Schema

- `users` — id, name, email, password_hash, role
- `matches` — id (text), team_a, team_b, status
- `balls` — match_id, innings, over, ball_in_over, batsman, bowler, runs,
  is_wicket, commentary (unique per position)
- `predictions` — match_id, user_id, innings, over, prediction, points
- `chat_messages` — match_id, user_id, message, is_flagged

## Realtime Protocol

Client to server:
- `{ type: "chat", text }`

Server to client:
- `{ type: "history", balls }`
- `{ type: "chat_history", messages }`
- `{ type: "ball", ball }`
- `{ type: "chat", message }`
- `{ type: "chat_error", error }`
- `{ type: "over_complete", over, totalRuns, wickets, correctCount }`

## Security & Moderation

- Passwords hashed; JWT protects writes.
- Secrets live in `.env`, never committed.
- Chat requires login and is length-limited; flagged messages are hidden.

## Deployment

- Frontend: static build served by any static host or by Express in production.
- Backend: Node service with WebSocket support (e.g. Render/Railway).
- Database: Neon PostgreSQL.

Set `NODE_ENV=production` so Express serves the built client.