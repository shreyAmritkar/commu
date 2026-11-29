# Tonely

Practice difficult conversations with an LLM-played character that reacts to what you actually say, then get structured feedback and style-inspired alternative replies.

<p align="center">
  <img src="./assets/d-chat.png" width="45%">
  <img src="./assets/d-library.png" width="45%">
</p>

## Features

- **Realistic roleplay.** Five seeded scenarios (pushing back on a deadline, a chore dispute, declining a loan, networking, salary negotiation), each with its own character. The character's mood (6 levels) and your goal progress update every turn.
- **Bounded sessions.** Each scenario has a turn limit, and the backend decides when the conversation ends, not the model.
- **Structured feedback.** Scores (1-10) for clarity, tone, empathy, assertiveness, strategy and effectiveness, plus an outcome, strengths, improvements and concrete suggestions.
- **Alternative replies.** Rewrite any of your messages in one of five style profiles inspired by fictional characters, with a comparison of wording, tone, strategy and likely effect.
- **Async by design.** Feedback and alternatives are generated in the background. A live notification (SSE) arrives when they are ready.
- **Accounts and history.** JWT auth, per-user history of your last 50 sessions, and daily usage quotas.

## Tech Stack

| Layer | Choice |
|---|---|
| Backend | Java 21 (virtual threads), Spring Boot 3.3, Spring Security + JWT |
| Data | PostgreSQL 16, Spring Data JPA, Flyway migrations |
| Coordination | Redis 7 (Lettuce): rate limits (Bucket4j), cluster-wide LLM concurrency cap, pub/sub for notifications |
| Background jobs | JobRunr (persisted in Postgres) |
| LLM | Ollama, `llama3.1:8b` by default, behind an `LlmClient` interface |
| Frontend | Plain HTML/CSS/JS single-page app, no build step, served by Spring Boot |
| Packaging | Docker Compose (app, Postgres, Redis, Ollama) |

## Architecture

```mermaid
flowchart LR
  B[Browser SPA] -->|REST + SSE| A[Spring Boot app :8080]
  A --> P[(PostgreSQL: state, jobs, notifications)]
  A --> R[(Redis: rate limits, LLM permits, pub/sub)]
  A -->|chat API| O[Ollama]
  J[JobRunr workers in the app] --> O
```

- **Synchronous path:** starting a session and each turn call the model directly and return the character's reply.
- **Asynchronous path:** completing a session enqueues a feedback job, and requesting an alternative enqueues another. The client polls or waits for an SSE notification.
- **No reverse proxy:** nginx is not used. The Spring Boot container serves both the UI and the API on port 8080. The whole stack is still containerized.

Deeper dives: [arch.md](arch.md) · [flowchart.md](flowchart.md)

## Key Engineering Decisions

- **The model is an untrusted component.** Output is requested in JSON mode, parsed into typed records, and validated (enum moods, clamped scores, all six dimensions required). Malformed output gets one retry, then a clean error. User text is wrapped in tags and treated as dialogue, not instructions.
- **The backend owns state.** Session status, turn counts and termination live in Postgres. Turns use an optimistic check, so a concurrent change returns `TURN_CONFLICT` instead of corrupting the transcript.
- **No LLM call inside a DB transaction, and nothing is saved unless the reply validates.** A failed or slow model call never leaves a half-written turn or holds a connection.
- **Slow work is background work.** Feedback and alternatives run as JobRunr jobs that are idempotent (status-claim updates, unique `(session, turn, style)`), retried up to 5 times with backoff, and recovered if stale after 15 minutes.
- **Two-level concurrency cap on the LLM.** A per-instance semaphore plus a cluster-wide Redis semaphore (sorted set with leases, heartbeat renewal and Lua scripts) share one 20-second wait budget. Overflow returns `503 AI_BUSY` with `Retry-After`.
- **Layered abuse protection.** Redis token-bucket limits per IP or user per endpoint, rolling 24-hour DB quotas (20 sessions, 300 messages, 40 alternatives), an 8 KB body cap and a 1000-character message cap. Limits fail closed by default if Redis is down.
- **Notifications are database-first.** The row is the source of truth (unique `dedupe_key`). SSE and Redis pub/sub only push it, so a missed event is caught up on reconnect or poll.
- **Security basics.** Stateless JWT, BCrypt, a dummy-hash compare on unknown emails, `404` instead of `403` for other users' sessions, strict CSP, and a trusted-proxy list for client IPs.

## Getting Started (Docker)

**Requirements:** Docker with Compose v2, roughly 8 GB of free RAM and about 5 GB of disk for the model. Ollama runs on CPU by default, so replies can take a while.

```bash
git clone <repo-url> && cd shreyamritkar-commu

# JWT_SECRET is required (32+ characters)
echo "JWT_SECRET=$(openssl rand -base64 48)" > .env

docker compose up --build
```

1. On first run the `ollama-pull` container downloads the model. Watch it with `docker compose logs -f ollama-pull` and wait until it exits. Until then AI calls return an "Ollama does not have the model" error.
2. Open **http://localhost:8080**, register an account and pick a scenario.
3. Stop with `docker compose down`. Add `-v` to also delete the database and the model cache.

| Service | Port | Note |
|---|---|---|
| App (UI + API) | 8080 | |
| JobRunr dashboard | 8000 | Background job monitoring |
| PostgreSQL | 5432 | |
| Redis | 127.0.0.1:6379 | Local only |
| Ollama | 11434 | |

Optional `.env` overrides: `POSTGRES_PASSWORD`, `OLLAMA_MODEL`. Rate limits, quotas, timeouts and concurrency are configurable through environment variables (see `backend/src/main/resources/application.yml`).

## API Overview

All endpoints except register and login require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Create an account or sign in, returns a JWT |
| GET | `/api/auth/me` | Current user |
| GET | `/api/scenarios`, `/api/scenarios/{id}` | Browse scenarios |
| GET | `/api/styles` | Communication style profiles |
| POST | `/api/sessions` | Start a session (`scenarioId`, `styleId`), returns the opening line |
| GET | `/api/sessions/history`, `/api/sessions/{id}` | Past sessions, or one session with its turns |
| POST | `/api/sessions/{id}/turns` | Send a message, returns the character's reaction |
| POST | `/api/sessions/{id}/complete` | Request feedback: `202` while pending, `200` when ready |
| GET | `/api/sessions/{id}/results` | Feedback and alternatives |
| POST | `/api/sessions/{id}/alternative-replies` | Request an alternative for one of your turns (`turnId`, optional `styleId`) |
| GET | `/api/notifications` | List notifications |
| POST | `/api/notifications/{id}/read`, `/api/notifications/read-all` | Mark as read |
| GET | `/api/notifications/stream` | Live notifications (SSE) |

Errors return a JSON body with a stable `code` (for example `RATE_LIMITED`, `QUOTA_EXCEEDED`, `AI_BUSY`, `TURN_CONFLICT`). `429` and `503` responses include `Retry-After`.

## Known Limitations

- **Not hardened for public exposure.** There is no TLS or reverse proxy. The JobRunr dashboard (8000) has no authentication, and the Postgres and Ollama ports are published. Fine for local or demo use. Put a proxy in front and restrict ports before deploying.
- **Local-model quality and speed.** Responses depend on a local 8B model, and CPU inference is slow. GPU support is not configured in the Compose file.
- **Feedback is LLM-judged.** Scores have not been validated against human raters.
- **Redis is a hard dependency.** By default, rate limiting and the LLM limiter fail closed (`503`) when Redis is unavailable. Pub/sub notifications are at-most-once, so clients rely on polling to catch up.
- **Approximate global cap.** If a permit lease expires while a model call is still running, the cluster-wide limit can be briefly exceeded.
- **At-least-once jobs.** Handlers are idempotent, but a retried job may repeat an LLM call and waste compute.
- **Limited content.** Five seeded scenarios, one character each, and no UI for authoring scenarios. Only Ollama is implemented as an LLM provider.
- **Privacy and tests.** Transcripts are stored unencrypted, and there is no account or data deletion endpoint. There is no automated test suite yet.