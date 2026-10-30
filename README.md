# StockSensei — AI-Powered Paper Trading Platform 🚀📈

> **StockSensei** is a full-stack, enterprise-grade paper trading platform engineered for practicing Indian (NSE/BSE) and global stock market trading with **₹10,00,000 in virtual capital**. It offers real-time streaming market data, machine learning signal predictions, high-performance technical analysis charts, live price alerts, and complete portfolio analytics without risking real money.

**Live Application**: [ai-powered-paper-trading-web-app.vercel.app](https://ai-powered-paper-trading-web-app.vercel.app)

---

## 🔥 Features Overview

### 1. 📊 Interactive Technical Analysis & Multi-Timeframe Charting
- **Candlestick (OHLC) & Area Line Views**: Native SVG-based Recharts engine providing smooth rendering.
- **5 High-Performance Technical Indicators**:
  - **EMA 20 & EMA 50**: Exponential Moving Average trendlines.
  - **Bollinger Bands**: Volatility channel envelopes.
  - **RSI (14)**: Relative Strength Index oscillator with overbought/oversold indicators.
  - **MACD**: Moving Average Convergence Divergence momentum indicator.
- **Multiple Timeframes**: `Current Day`, `1D`, `1W`, `1M`, `3M`, `6M`.

### 2. ⚡ Real-Time Live Data Streaming (WebSockets)
- **FastAPI WebSocket Endpoint (`/ws/prices`)**: Pushes real-time stock price fluctuations.
- **Live Visual Price Badges**: Flashing **🟢 Green** and **🔴 Red** badges across active holdings and watchlist assets to indicate tick-level price movements.

### 3. 🔍 Universal Stock Search Engine & Market Directory
- **Dynamic Search Engine**: Search **100,000+ stock symbols** across NSE, BSE, NASDAQ, NYSE, and global exchanges.
- **Fuzzy Search & Punctuation Matching**: Strips ampersands, spaces, and special characters (e.g., searching `l & t`, `l&t`, or `lt` instantly matches *Larsen & Toubro Ltd.*).
- **Market Directory Modal**: Access top preset companies by sector with one click.

### 4. 🤖 AI Predictor & LLaMA 3.3 Strategy Explainer
- **Machine Learning Signal Model**: Uses a Random Forest Classifier (`scikit-learn`) trained on technical indicators to output **BUY**, **HOLD**, or **SELL** signals with confidence scores.
- **AI Signal Explanation Engine**: Powered by Groq (LLaMA 3.3 70B Versatile) to generate detailed natural language trade breakdowns.

### 5. 🔔 Live Price Alert Notifications & Audio Chime Engine
- **Target Price Alert System**: Set custom upper or lower target price alerts.
- **Web Audio Synthesizer**: Generates native audio chimes on price hits without external MP3 asset overhead.
- **Browser Push Notifications**: Native desktop/mobile push alerts when targets are reached.

### 6. 💼 Portfolio Management & Exited Positions Log
- **Live Cash Balance & Unrealized P&L**: Auto-calculates portfolio return, profit percentage, and net worth.
- **One-Click Position Exit**: Sell entire or partial positions with an instant profit/loss modal summary.
- **Exited Trades History**: Logs every closed transaction with entry price, exit price, and realized profit.

### 7. 🛡️ Trade Validation & Challenge Enforcement System
- **Race-Condition Free Validation Pipeline**: Business logic checks and active challenge constraints are evaluated before rate limiter hits are recorded.
- **Cached AI Signal Lookup**: Instant cached lookup (`get_stock_ai_signal`) prevents training-induced trade rejection latency.
- **Active Challenge UI Banner**: Proactive frontend constraint feedback in `TradePanel.jsx` based on `/api/user/active-challenges`.
- **Granular Debug Headers**: Backend provides `X-Debug-Rejected-By` header and `[TRADE_VALIDATION_REJECTED]` server logs for auditability.

### 8. 📱 Progressive Web App (PWA) & Offline Capability
- Installable on Mobile (iOS/Android) and Desktop (Chrome/Edge/Safari).
- Offline capabilities via Service Workers and offline mock interceptor.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Recharts, Lucide Icons |
| **Backend** | FastAPI (Python 3.11), Uvicorn, WebSockets, yfinance, Pandas |
| **Database** | Supabase (PostgreSQL with Row Level Security - RLS) |
| **AI / Machine Learning** | Scikit-Learn (Random Forest) + Groq API (LLaMA 3.3 70B) |
| **Testing** | FastAPI TestClient + Unittest (`test_trade_validation.py`) |
| **PWA Infrastructure** | Service Worker, Web Manifest, Audio API, Web Notifications API |
| **Analytics & Security** | PostHog Event Tracking, PyJWT Token Verification, Rate Limiter |
| **Hosting & Deployment** | Vercel (Frontend), Render (Backend) |

---

## 📂 Project Directory Structure

```text
paper-trading-app/
├── backend/                  # FastAPI Python Backend
│   ├── main.py               # API endpoints, WebSocket price stream, & rate limiting
│   ├── auth.py               # Supabase JWT authentication middleware
│   ├── database.py           # Supabase client initializer
│   ├── ai_engine.py          # Random Forest ML model training & evaluation
│   ├── test_trade_validation.py # Automated integration tests for trade validation & challenges
│   ├── requirements.txt      # Python package requirements
│   ├── .env.example          # Template environment file
│   └── .env                  # Backend environment secrets (git-ignored)
├── frontend/                 # React Vite Frontend
│   ├── public/               # PWA Manifest, icons, and static assets
│   ├── src/
│   │   ├── assets/           # Dynamic imagery & branding assets
│   │   ├── components/       # UI Components
│   │   │   ├── ErrorBoundary.jsx      # Global React runtime exception boundary
│   │   │   ├── ExitedTradesTable.jsx   # Closed trades realized P&L log
│   │   │   ├── HoldingsTable.jsx       # Active positions table
│   │   │   ├── Navbar.jsx              # Responsive navigation bar
│   │   │   ├── NewsSection.jsx         # Stock market news feed
│   │   │   ├── OnboardingModal.jsx     # Interactive platform tour guide
│   │   │   ├── PortfolioSummary.jsx    # Overview metrics cards
│   │   │   ├── PWAInstallBanner.jsx    # Web app install notification
│   │   │   ├── ShareCardModal.jsx      # Social media P&L card generator
│   │   │   ├── StockChart.jsx          # Recharts technical chart engine
│   │   │   ├── TradeHistory.jsx        # Raw transaction log
│   │   │   └── TradePanel.jsx          # Order execution window
│   │   ├── context/
│   │   │   └── AuthContext.jsx         # User session & authentication state
│   │   ├── hooks/
│   │   │   ├── useAnalytics.js         # PostHog telemetry hook
│   │   │   └── useWebSocketPrices.js   # Live price streaming hook
│   │   ├── pages/            # View Pages
│   │   │   ├── AlertsPage.jsx          # Target price alert monitor
│   │   │   ├── AnalyticsPage.jsx       # P&L charts & win-rate metrics
│   │   │   ├── DashboardPage.jsx       # Trading workstation & interactive charts
│   │   │   ├── PortfolioPage.jsx       # Active portfolio holdings
│   │   │   ├── WatchlistPage.jsx       # Asset monitoring watchlist
│   │   │   ├── ScreenerPage.jsx        # Multi-factor stock filter
│   │   │   ├── LeaderboardPage.jsx     # Global user rankings
│   │   │   ├── GuidePage.jsx           # Trading academy & simulator
│   │   │   ├── HeatmapPage.jsx         # Sector heatmap visualization
│   │   │   ├── JournalPage.jsx         # Trading psychology journal
│   │   │   ├── Login.jsx               # Login page
│   │   │   └── RegisterPage.jsx        # User signup page
│   │   ├── App.jsx           # Primary application routes
│   │   ├── config.js         # Application configurations
│   │   ├── index.css         # Styling stylesheet
│   │   └── main.jsx          # React app mount entry point
│   ├── .env.example          # Vite env template
│   ├── package.json          # Node dependencies
│   ├── vite.config.js        # Vite bundler settings
│   └── vercel.json           # Vercel deployment rewrite rules
├── supabase_schema.sql       # Core database tables & auth triggers
├── phase2_schema.sql         # Alerts and trading journal tables
├── phase3_schema.sql         # Copy trading & user profiles extensions
├── exited_trades_schema.sql  # Closed trades table schema
├── .gitignore                # Git repository exclusions
└── README.md                 # Documentation
```

---

## 🗃️ Database Setup (Supabase)

To set up the Supabase PostgreSQL database, execute the SQL schema files in your Supabase SQL Editor in the following order:

1. **`supabase_schema.sql`**: Core user profiles, portfolios, holdings, and trade records.
2. **`phase2_schema.sql`**: Price alerts and trade journal schemas.
3. **`phase3_schema.sql`**: Copy trading structures and profile extensions.
4. **`exited_trades_schema.sql`**: Realized P&L closed trade logs.

---

## 🧪 Running Automated Tests

To run the trade validation and challenge enforcement unit test suite:
```bash
cd backend
python -m pytest test_trade_validation.py -q
```

To run static lint / syntax verification:
```bash
cd backend
python -m pyflakes main.py
```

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

## 🔐 Security & RLS Policy Model
StockSensei relies on **Supabase Row Level Security (RLS)** to enforce strict data isolation:
- All portfolio actions, holdings queries, watchlists, alerts, and trade history calls are authenticated using the user's **JWT bearer token**.
- Users can only read and write data belonging to their own `user_id`.

---

## 📄 License
This project is open-source and built for educational and paper trading purposes.
