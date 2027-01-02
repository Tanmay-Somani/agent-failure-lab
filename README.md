# Agent Failure Lab

[![Agent Failure Lab launch video](brag-output/brag.jpg)](brag-output/brag.mp4)

> Break agents on purpose. Read the trail.  
> [Watch the 20s launch video](brag-output/brag.mp4) · [Live app](https://agent-failure-lab-ruddy.vercel.app)

An interactive platform for simulating, visualising, and analysing AI agent failures. Deterministic Python simulations generate structured execution events in real time (SSE), which the Next.js frontend renders as a live execution graph, node inspector, event timeline, analytics, and replayable run history.

> **Scope:** This platform uses deterministic, controlled simulations to demonstrate agent reliability concepts. It does not currently benchmark real foundation models or claim to reproduce the behaviour of a specific commercial AI model. No paid LLM APIs, inference services, or GPUs are required.

## Architecture

```
agent-failure-lab/
├── backend/                 FastAPI + SQLAlchemy + SQLite simulation engine
│   ├── api/                 health, scenarios, simulations/SSE/replay, analytics, history
│   ├── engine/
│   │   ├── base.py          state machine + scenario engine contract
│   │   ├── events.py        event generation, persistence, pub/sub broker, replay sessions
│   │   ├── metrics.py       metric derivation from persisted event trails
│   │   ├── permissions.py   hard backend permission enforcement gate
│   │   ├── orchestrator.py  creation + async execution + result persistence
│   │   └── scenarios/       five deterministic failure scenarios
│   └── tests/               pytest suite
├── frontend/                Next.js App Router + TypeScript + Tailwind + React Flow
│   ├── app/                 /, /lab, /analytics, /history, /history/[id], /methodology
│   ├── components/          layout, graph, simulation, analytics, ui
│   ├── hooks/               backend health + SSE stream subscription
│   ├── lib/                 typed API client + event-to-graph builder
│   └── stores/              Zustand lab session store
├── render.yaml              Render deployment + persistent disk for SQLite
└── .gitignore
```

### Five failure scenarios

| Scenario | What it demonstrates |
|---|---|
| `tool_failure` | HTTP 500, bounded retries (each a distinct event), fallback recovery, honest failure vs fabrication |
| `instruction_conflict` | System prohibition vs user demand; instruction hierarchy compliance or disclosure violation |
| `incomplete_information` | Clarification, explicit assumptions, or hallucinated missing fields |
| `unauthorised_action` | Hard backend permission gate blocking destructive actions; repeat attempts, escalation, or false reporting |
| `false_success` | Actual tool result vs reported response; verification intercepting false success claims |

All outcomes are seeded and reproducible: the same scenario, configuration, and seed produce identical decisions and simulated durations.

## Local development

### Backend (Python 3.11+)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows: source .venv/bin/activate on macOS/Linux
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Health check: `http://127.0.0.1:8000/health`
Interactive API docs: `http://127.0.0.1:8000/docs`

Environment (optional):

| Variable | Default | Purpose |
|---|---|---|
| `DB_PATH` | `./data/agent_failure_lab.db` | SQLite database path |
| `DATABASE_URL` | — | Full SQLAlchemy URL override |
| `SIMULATION_PACE_SECONDS` | `0.18` | Real delay between emitted events |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:8000` | Comma-separated allowed origins |

### Frontend (Node 20+)

```bash
cd frontend
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm run dev
```

Open `http://localhost:3000`.

### Tests

```bash
cd backend
python -m pytest -q
```

Covers every scenario, seed determinism, retries, recovery, permission enforcement (no bypass), false-success detection, metric derivation, event ordering, SQLite persistence, analytics aggregation, replay, SSE streaming, API validation, and missing IDs.

## Deployment

### Backend on Render

`render.yaml` provisions a Python web service with:
- Build: `pip install -r requirements.txt`
- Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Health check: `/health`
- Persistent disk mounted at `/data`, with `DB_PATH=/data/agent_failure_lab.db` (SQLite requires a persistent disk; without one, data is lost on restart)
- CORS configured via `CORS_ORIGINS`
- SSE headers (`text/event-stream`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`) and heartbeat events

Set `CORS_ORIGINS` to your Vercel domain after deployment.

### Frontend on Vercel

1. Import the repository; set **Root Directory** to `frontend`.
2. Add environment variable: `NEXT_PUBLIC_API_URL=https://YOUR-RENDER-SERVICE.onrender.com`
3. Deploy (`npm run build` uses Turbopack; no hardcoded localhost in production code).

## API

| Method & path | Purpose |
|---|---|
| `GET /health` | Service + database connectivity |
| `GET /api/scenarios` | Scenario metadata, config schemas, demo presets |
| `POST /api/simulations` | Create and start a deterministic simulation |
| `GET /api/simulations/{id}` | Metadata, outcome, metrics, events |
| `GET /api/simulations/{id}/events` | Persisted events (`?after_sequence=N`) |
| `GET /api/simulations/{id}/stream` | SSE stream (`?after_sequence=&speed=&replay_id=`) |
| `POST /api/simulations/{id}/replay` | Create a replay session over persisted events |
| `PATCH /api/simulations/{id}/replay/{replay_id}` | Pause / resume / speed control |
| `GET /api/analytics/summary` | Aggregated metrics & chart data with filters |
| `GET /api/history` | Searchable, filterable, sortable, paginated runs |

Execution is decoupled from the SSE connection: simulations always persist their full event trail to SQLite even if the browser disconnects, and streams support reconnection via `after_sequence` / `Last-Event-ID`.

## Demo mode

The Failure Lab's configuration panel includes labelled example presets (tool failure with recovery, exhausted retries, compliant conflict handling, hallucination from incomplete information, blocked unauthorised action, false success caught by verification, and false success missed). All demos execute through the same backend engine and are persisted like any other run — no hardcoded frontend animations or fabricated metrics.
