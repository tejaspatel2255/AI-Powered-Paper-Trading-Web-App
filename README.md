# StockSensei — AI-Powered Paper Trading Simulator (NSE/BSE)

An Indian-market (NSE/BSE) paper-trading web application built with **FastAPI**, **React 19 + Vite**, and **Supabase (PostgreSQL + Auth)**.

> **Disclaimer:** Educational paper trading only. Not investment advice. Signals are model outputs and can be wrong.

## Key Features
- **Paper Trading Engine:** Atomic PostgreSQL RPCs (`execute_trade`, `execute_exit_position`) with NSE/BSE market-hours enforcement (`09:15–15:30 IST`) and holiday checks (`backend/nse_holidays.json`).
- **Precomputed AI Signals:** Background worker (`backend/worker.py`) trains walk-forward validated Random Forest models with a 5-day embargo and majority-baseline gating.
- **Live & Delayed Quotes:** Batched `yfinance` quotes via `price_service.py` with explicit `is_stale` / `Price unavailable` states and WebSocket streaming (`/ws/prices`).
- **Competitions & Copy Trading:** IST-bounded weekly challenges (Mon 00:00 – Sun 23:59:59 IST), opt-in proportional copy trading, and anti-abuse leaderboard filtering.
- **Privacy & Account Controls:** Consent-gated analytics, `/privacy`, `/terms`, password reset, JSON data export (`GET /api/account/export`), and account deletion (`DELETE /api/account`).

## Environment Variables

### Backend (`backend/.env`)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET`
- `GROQ_API_KEY` (optional; AI narrative unavailable when unset)
- `GROQ_MODEL` (default `openai/gpt-oss-120b`), `GROQ_FALLBACK_MODELS` (default `openai/gpt-oss-20b`), `GROQ_TIMEOUT_SECONDS` (default `20`) — verify active models on [Groq Deprecations](https://console.groq.com/docs/deprecations)
- `NEWS_API_KEY` (optional; passed via header)
- `ALLOWED_ORIGINS`, `ALLOWED_ORIGIN_REGEX`
- `ENABLE_ALERT_WORKER`, `ENABLE_PRICE_WORKER`, `ENABLE_SIGNAL_WORKER`
- `ALLOW_OFFHOURS_TRADING` (`false` by default)
- `REDIS_URL`, `SENTRY_DSN`, `FORWARDED_ALLOW_IPS` (optional)

### Frontend (`frontend/.env`)
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`
- `VITE_WS_URL` (optional WebSocket override)
- `VITE_SITE_URL` (build-time meta URL)
- `VITE_POSTHOG_KEY`, `VITE_SENTRY_DSN` (optional; consent/DSN gated)
- `VITE_USE_MOCK` (`false`; blocked in production builds)

## Migrations (`supabase/migrations/`)
Apply in order (`001` → `010`) via Supabase SQL Editor or `python scripts/apply_migrations.py`:
`001_base.sql`, `002_challenges.sql`, `003_rls_hardening.sql`, `004_trade_functions.sql`, `005_exit_position.sql`, `007_security.sql`, `008_scale_tables.sql`, `009_fair_competitions.sql`, `010_ai_honesty.sql`.

## Automated Tests (87+ tests)
- **Backend:** `cd backend && pip install -r requirements.txt -r requirements-dev.txt && python -m pytest -q` (87 tests)
- **Frontend:** `cd frontend && npm ci && npm test && npm run lint && npm run build` (8 Vitest tests)

## Operations Docs
- [Incident Runbook](docs/RUNBOOK.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [Manual Test Checklist](docs/MANUAL_TEST_CHECKLIST.md)

## License
MIT — see [LICENSE](LICENSE).
