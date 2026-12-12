# StockSensei — AI-Powered Paper Trading Platform 🚀📈

> **StockSensei** is a full-stack, enterprise-grade paper trading platform engineered for practicing Indian (NSE/BSE) stock market trading with **₹10,00,000 in virtual capital**. It offers delayed market data via WebSockets, machine learning signal predictions, high-performance technical analysis charts, live price alerts, and complete portfolio analytics without risking real money.

**Live Application**: [stocksensei.app](https://stocksensei.app)

---

## 🔥 Features Overview

### 1. 📊 Interactive Technical Analysis & Multi-Timeframe Charting
- **Candlestick (OHLC) & Area Line Views**: Native SVG-based Recharts engine providing smooth rendering.
- **5 High-Performance Technical Indicators**:
  - **EMA 20 & EMA 50**: Exponential Moving Average trendlines.
  - **Bollinger Bands**: Volatility channel envelopes.
  - **RSI (14)**: Relative Strength Index oscillator with overbought/oversold indicators.
- **Multiple Timeframes**: `1D`, `1W`, `1M`, `3M`, `6M`.

### 2. ⚡ Delayed WebSocket Price Feed (`/ws/prices`)
- **Background Broadcast Loop**: Broadcasts live updates every 15 seconds to all subscribed clients using real delayed prices from financial markets.
- **Tick-Level Flash Indicators**: Visual green/red price flash badges across active holdings and watchlist items.
- **Delayed Badge**: Clearly displays price latency indicator (`Prices delayed ~15 min`).

### 3. 🔍 Universal Stock Search Engine & Watchlist
- **Dynamic Search Engine**: Search NSE & BSE stock symbols.
- **Fuzzy Search & Punctuation Matching**: Handles punctuation, spaces, and ticker suffixes automatically.
- **Personalized Watchlist**: Real-time asset tracking with instant removal and quick-trade actions.

### 4. 🤖 AI Signal Predictor & LLaMA 3.3 Strategy Explainer
- **Machine Learning Signal Model**: Uses a Random Forest Classifier (`scikit-learn`) trained on technical indicators with out-of-sample validation to output **BUY**, **HOLD**, or **SELL** signals with validation accuracy and confidence scores.
- **AI Signal Explanation Engine**: Powered by Groq (LLaMA 3.3 70B Versatile) to generate structured trade insights.
- **Educational Disclaimer**: Signals are provided exclusively for paper trading education and do not constitute financial advice.

### 5. 🔔 Live Price Alert Notifications & Audio Chime Engine
- **Target Price Alert System**: Set custom upper or lower target price alerts.
- **Web Audio Synthesizer**: Generates native audio chimes on price hits without external MP3 asset overhead.
- **Browser Push Notifications**: Native desktop/mobile push alerts when targets are reached.

### 6. 💼 Atomic Portfolio Management & Exited Positions Log
- **Atomic Execution RPC**: Backed by PostgreSQL stored procedure with row-locking (`FOR UPDATE`) to eliminate race conditions and double-spends.
- **Live Cash Balance & Unrealized P&L**: Auto-calculates portfolio return, profit percentage, and net worth.
- **One-Click Position Exit**: Sell entire or partial positions with an instant profit/loss modal summary.
- **Exited Trades History**: Logs every closed transaction with entry price, exit price, and realized profit.

### 7. 🏆 Weekly Trading Challenges
- **Time-Bound Competitions**: Monday-to-Sunday weekly challenges with automated seeding and timezone-aware expiry.
- **Leaderboard Rankings**: Real-time performance tracking and peer comparison.

### 8. 📱 Progressive Web App (PWA)
- Installable on Mobile (iOS/Android) and Desktop (Chrome/Edge/Safari).
- Service Worker offline shell caching (`/sw.js`).

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS, Recharts, Lucide Icons |
| **Backend** | FastAPI (Python 3.11+), Uvicorn, WebSockets, yfinance, Pandas, Scikit-Learn |
| **Database** | Supabase (PostgreSQL with Row Level Security - RLS) |
| **AI / Machine Learning** | Scikit-Learn (Random Forest Classifier) + Groq API (LLaMA 3.3 70B) |
| **Testing** | Pytest, FastAPI TestClient (`test_endpoints.py`, `test_trade_validation.py`, `test_auth.py`, `test_challenges.py`, `test_ai_validation.py`) |
| **PWA Infrastructure** | Service Worker, Web Manifest, Web Audio API, Web Notifications API |
| **Hosting & Deployment** | Vercel (Frontend), Render (Backend) |

---

## 🔑 Environment Variables Reference

### Backend (`backend/.env`)
| Variable | Required | Description | Example |
|---|---|---|---|
| `SUPABASE_URL` | Yes | Supabase project API URL | `https://xyzcompany.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase privileged service role secret key | `eyJh...` |
| `SUPABASE_JWT_SECRET` | Recommended | Supabase JWT Secret for direct verification (from Project Settings > API) | `your-jwt-secret...` |
| `GROQ_API_KEY` | Yes | Groq cloud API key for LLaMA 3.3 inference | `gsk_...` |
| `ALLOWED_ORIGINS` | No | CORS allowed origins (comma-separated) | `http://localhost:5173,https://your-frontend.vercel.app` |
| `ENABLE_ALERT_WORKER` | No | Toggle background price alert monitoring worker (enable on only ONE instance) | `true` |

### Frontend (`frontend/.env`)
| Variable | Required | Description | Example |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Supabase project public URL | `https://xyzcompany.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase public anonymous API key | `eyJh...` |
| `VITE_API_URL` | Yes | StockSensei FastAPI backend URL | `http://localhost:8000` or production Render URL |
| `VITE_WS_URL` | No | WebSocket delayed price feed URL | `ws://localhost:8000/ws/prices` or `wss://...` |
| `VITE_SITE_URL` | No | Production website base URL | `https://stocksensei.app` |
| `VITE_USE_MOCK` | No | Toggle offline client-side mock interceptor mode | `false` |
| `VITE_POSTHOG_KEY` | No | (Optional) PostHog telemetry tracking key | `phc_...` |

---

## 🗃️ Database Setup & Migration Order (Supabase)

Execute each script sequentially in your **Supabase SQL Editor** (`Dashboard -> SQL Editor -> New query`):

1. **`supabase/migrations/001_base.sql`**: Core user profiles, portfolios, holdings, trade logs, exited trades, watchlist, price alerts, journal entries, copy trading, and notifications with base RLS policies.
2. **`supabase/migrations/002_challenges.sql`**: Active challenges and participant tracking tables with indexes and access rules.
3. **`supabase/migrations/003_rls_hardening.sql`**: Strict privacy policy on portfolios (`auth.uid() = user_id`) and removal of redundant client-side mutation privileges.
4. **`supabase/migrations/004_trade_functions.sql`**: Atomic `execute_trade` stored function with row locking, rollback, and service-role protection.

*(All legacy root SQL files have been consolidated into `supabase/migrations/` and removed).*

---

## 🧪 Testing & Quality Assurance

### Automated Testing (Zero Network Mocked Pipeline)
```bash
# Backend pytest suite (22 unit & integration tests)
cd backend
python -m pytest -q

# Code quality check
python -m pyflakes main.py auth.py database.py ai_engine.py

# Frontend lint & build
cd ../frontend
npm run lint
npm run build
```

### Manual Testing & Verification
For end-to-end testing against a live Supabase database and Groq instance (registration, atomic trades, double-spend concurrency check, price alerts, PWA installation), see:
👉 [**Manual Testing & QA Verification Checklist**](docs/MANUAL_TEST_CHECKLIST.md)

---

## 💻 Local Installation & Setup

### 1. Backend Service (FastAPI)
```bash
cd backend
python -m venv venv

# Windows:
.\venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
python main.py
```
*Backend runs locally at `http://localhost:8000`.*

### 2. Frontend Application (React/Vite)
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs locally at `http://localhost:5173`.*

---

## 🚀 Production Deployment (Railway / Render / Vercel)

### Backend on Railway *(Recommended)*
- **Root Directory**: `/backend`
- **Start Command**:
  ```bash
  uvicorn main:app --host 0.0.0.0 --port $PORT
  ```
- **Networking**: Generate a public domain and set it as `VITE_API_URL` in Vercel.

### Backend on Render (Dockerfile-Free Python Web Service)
- **Environment**: Python 3
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**:
  ```bash
  uvicorn main:app --host 0.0.0.0 --port $PORT
  ```

### Frontend on Vercel
- **Framework Preset**: Vite
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`


---

## 📋 Production Deployment Checklist

### 1. Render Environment Variables (Backend)
Configure these in **Render Dashboard -> Service -> Environment**:
- `SUPABASE_URL`: Your Supabase project URL (`https://<project-ref>.supabase.co`).
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase **service_role** secret key (critical: must be `service_role`, NOT the `anon` key, to permit atomic trading stored procedures).
- `SUPABASE_ANON_KEY`: Your Supabase anonymous public key.
- `SUPABASE_JWT_SECRET`: Found in **Supabase Dashboard -> Project Settings -> API -> JWT Settings -> JWT Secret** for direct signature verification.
- `GROQ_API_KEY`: Groq Cloud API key for LLaMA 3.3 model inference.
- `ALLOWED_ORIGINS`: The exact Vercel frontend origin without trailing slashes, comma-separated if multiple (e.g. `https://stocksensei.vercel.app,http://localhost:5173`).
- `ALLOWED_ORIGIN_REGEX`: *(Optional)* Regex pattern to allow preview deployments (e.g. `https:\/\/.*\.vercel\.app`).
- `ENABLE_ALERT_WORKER`: Set to `true` on exactly ONE backend instance.

### 2. Vercel Environment Variables (Frontend)
Configure these in **Vercel Project Settings -> Environment Variables**:
- `VITE_API_URL`: The production Render backend URL without trailing slash (e.g. `https://ai-powered-paper-trading-web-app.onrender.com`).
- `VITE_SUPABASE_URL`: Your Supabase project URL.
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous public key.
- `VITE_WS_URL`: *(Optional)* The WebSocket URL for delayed prices (e.g. `wss://ai-powered-paper-trading-web-app.onrender.com/ws/prices`).

> ⚠️ **Important**: In Vite applications, `VITE_*` environment variables are baked into static JavaScript bundles at **build time**. If you update any environment variable in Vercel, you must trigger a **Redeploy** (Deployments -> Redeploy) for changes to take effect in the browser.

---

## 🔍 Troubleshooting Guide

| Issue / Error Symptom | Root Cause | Solution & Verification |
|---|---|---|
| **"Failed to fetch" on BUY / SELL** | CORS failure or unhandled 500 error where browser blocks response; sleeping Render instance; or origin mismatch. | 1. Open browser DevTools -> **Network** tab -> inspect the `/api/trade` request status and response.<br>2. Visit `/api/health` directly in your browser to check `supabase_reachable` and `allowed_origins`.<br>3. Verify Render environment variables: ensure `ALLOWED_ORIGINS` has no trailing slashes and matches your Vercel domain exactly.<br>4. Check Render deployment logs for `[TRADE_ERROR]` entries. |
| **"Unavailable" in AI Predictor** | yfinance fetch rate-limiting, temporary network block from cloud IP, or insufficient historical data. | 1. Click the **Retry** button in the AI Predictor badge to re-trigger analysis bypassing cache.<br>2. Check Render backend logs for any `yfinance` download warnings.<br>3. The backend returns a graceful `HOLD (50%)` fallback to prevent UI crashes. |
| **50-second Cold Start Delay** | Render free-tier instances spin down after 15 minutes of inactivity. | 1. The GitHub Actions keep-alive workflow (`.github/workflows/keep_alive.yml`) runs every 5 minutes to keep the instance warm.<br>2. The frontend also executes `warmUpBackend()` on initial load to wake the server early. |
| **"Missing authentication token" (401)** | User session expired or JWT token was not passed in request Authorization header. | Log out and log back in to generate a fresh JWT token. |

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
