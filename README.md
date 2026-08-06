# StockSensei — AI-Powered Paper Trading Web App

> Practice Indian stock market trading with ₹10,00,000 of virtual money. Get real-time NSE/BSE quotes, AI signal engine predictions, price alerts, a personal watchlist, and in-depth portfolio performance analytics with zero risk.

**Live Demo**: [ai-powered-paper-trading-web-app.vercel.app](https://ai-powered-paper-trading-web-app.vercel.app)

---

## 🛠️ Tech Stack & Key Integrations

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Recharts |
| **Backend** | FastAPI (Python 3.11), Uvicorn |
| **Database** | Supabase (PostgreSQL with Row Level Security - RLS) |
| **AI Engine** | Random Forest Classifier (scikit-learn) + Groq (LLaMA 3.3 explanations) |
| **PWA** | Service Worker, web app manifest, offline capability, install promotion banner |
| **Analytics** | PostHog (identity mapping and event-based execution tracking) |
| **Deployment** | Vercel (Frontend), Render (Backend) |

---

## 📂 Project Directory Structure

Here is an overview of the workspace files and directories:

```text
paper-trading-app/
├── backend/                  # Python FastAPI Backend
│   ├── main.py               # Main application entry point & API endpoints
│   ├── auth.py               # Supabase JWT token verification dependency
│   ├── database.py           # Supabase client instantiation
│   ├── ai_engine.py          # Random Forest ML model training & evaluation
│   ├── requirements.txt      # Python dependencies
│   ├── .env.example          # Template for environment configuration
│   └── .env                  # Local secret storage (git-ignored)
├── frontend/                 # React Frontend
│   ├── public/               # Static assets & PWA manifest.json
│   ├── src/
│   │   ├── assets/           # Dynamic images & logo marks
│   │   ├── components/       # Reusable React components
│   │   │   ├── ErrorBoundary.jsx      # Fallback UI handler for runtime errors
│   │   │   ├── ExitedTradesTable.jsx   # List of closed position logs
│   │   │   ├── HoldingsTable.jsx       # Active positions list
│   │   │   ├── Navbar.jsx              # Responsive header navigation
│   │   │   ├── NewsSection.jsx         # Live stock news list
│   │   │   ├── OnboardingModal.jsx     # First-time user tour guide
│   │   │   ├── PortfolioSummary.jsx    # General metrics cards
│   │   │   ├── PWAInstallBanner.jsx    # Promotion bar for desktop/mobile installs
│   │   │   ├── ShareCardModal.jsx      # Canvas PNG card WhatsApp generator
│   │   │   ├── StockChart.jsx          # Recharts technical charts
│   │   │   ├── TradeHistory.jsx        # Raw transaction log table
│   │   │   └── TradePanel.jsx          # Live Buy/Sell window
│   │   ├── context/
│   │   │   └── AuthContext.jsx         # Context provider for user session
│   │   ├── hooks/
│   │   │   └── useAnalytics.js         # Analytics trigger wrapper (PostHog)
│   │   ├── pages/            # Core dashboard routing pages
│   │   │   ├── AlertsPage.jsx          # Price alert manager
│   │   │   ├── AnalyticsPage.jsx       # P&L tracking & performance analytics
│   │   │   ├── ComparePage.jsx         # Head-to-head stock comparison matrix & presets
│   │   │   ├── CopyTradingPage.jsx     # Mirror trading profiles & leaderboards
│   │   │   ├── DashboardPage.jsx       # Main trading workspace & technical charts
│   │   │   ├── EarningsPage.jsx        # Quarterly earnings calendar (P&L beats/misses)
│   │   │   ├── GuidePage.jsx           # User guide, interactive simulator & academy
│   │   │   ├── HeatmapPage.jsx         # NIFTY 50 sector performance color map
│   │   │   ├── JournalPage.jsx         # Reflective trading psychology diary
│   │   │   ├── LandingPage.jsx         # Application landing & features overview
│   │   │   ├── LeaderboardPage.jsx     # Global user rankings & win-rate metrics
│   │   │   ├── Login.jsx               # User authentication login page
│   │   │   ├── MarketSummaryPage.jsx   # Broader indices monitor & AI market summary
│   │   │   ├── NotFoundPage.jsx        # Dead route fallback (404)
│   │   │   ├── PortfolioPage.jsx       # Real-time holdings dashboard & cash balance
│   │   │   ├── RegisterPage.jsx        # User signup registration page
│   │   │   ├── ScreenerPage.jsx        # Multi-factor technical stock scanner
│   │   │   └── WatchlistPage.jsx       # Tracked stock assets monitor
│   │   ├── App.jsx           # Routing configuration & setup
│   │   ├── apiMockInterceptor.js # Interceptor that handles offline/dev mocking
│   │   ├── config.js         # Global constant configurations
│   │   ├── index.css         # Custom stylesheet & global styles
│   │   ├── main.jsx          # React app DOM mount point
│   │   └── supabaseClient.js # Supabase JavaScript client
│   ├── .env.example          # Vite environment variable template
│   ├── .env.local            # Local client secrets (git-ignored)
│   ├── package.json          # Node dependencies
│   ├── vite.config.js        # Vite config & Rolldown code-splitting settings
│   └── vercel.json           # Vercel deployment rewrite rules
├── supabase_schema.sql       # Profiles, portfolios, active holdings & trades
├── supabase_schema_update.sql # Watchlist schema & RLS rules
├── watchlist_schema.sql      # Watchlist table creation
├── onboarding_schema.sql     # Onboarding column patch
├── notifications_schema.sql  # In-app alerts bell notifications
├── phase2_schema.sql         # Price alerts and trade journals
├── phase3_schema.sql         # Copy trading and onboarding columns
├── exited_trades_schema.sql  # Realized trade history table
├── .gitignore                # Global ignore pattern definitions
└── README.md                 # Project guide
```

---

## 🗃️ Database Setup (Supabase)

To initialize the database, create a project on [Supabase](https://supabase.com) and execute the SQL files in the workspace root in the following order:

1. **`supabase_schema.sql`** — Initializes core profiles, portfolios, active holdings, and trade records tables along with signup trigger functions.
2. **`supabase_schema_update.sql`** — Appends watchlist tables with row-level policies.
3. **`onboarding_schema.sql`** — Appends onboarding column to profiles.
4. **`notifications_schema.sql`** — Initializes in-app notification center logs.
5. **`phase2_schema.sql`** — Appends alerts tracker and trade journal logs.
6. **`phase3_schema.sql`** — Appends copy trading structures.
7. **`exited_trades_schema.sql`** — Creates the closed positions database layout for realized P&L records.

---

## 🚀 Running the Project Locally

### 1. Backend Setup (FastAPI)

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy `.env.example` to `.env` and configure:
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   SUPABASE_JWT_SECRET=your-jwt-secret
   ALLOWED_ORIGINS=http://localhost:5173,https://your-frontend.vercel.app
   NEWS_API_KEY=your-news-api-key
   GROQ_API_KEY=gsk_your-groq-key
   ```
5. Start the FastAPI development server:
   ```bash
   python main.py
   ```
   *The backend will run at `http://localhost:8000`.*

### 2. Frontend Setup (React/Vite)

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm modules:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local` and configure:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   VITE_API_URL=http://localhost:8000
   VITE_USE_MOCK=false
   VITE_POSTHOG_KEY=your-posthog-project-key
   ```
4. Run the frontend build server:
   ```bash
   npm run dev
   ```
   *The application will open at `http://localhost:5173`.*

---

## ☁️ Production Deployment

### Backend on Render
- **Build Command**: `pip install -r backend/requirements.txt`
- **Start Command**: `cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT`
- Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `ALLOWED_ORIGINS`, `NEWS_API_KEY`, and `GROQ_API_KEY` under the Web Service Environment variables.

### Frontend on Vercel
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` (points to your Render URL), and `VITE_USE_MOCK=false`.

---

## 🛡️ Security Architecture & RLS Model

StockSensei implements a dual-client security model to enforce the **Principle of Least Privilege**:

1. **Per-Request User Authentication (RLS Client)**:
   - For all standard, user-owned operations (e.g., retrieving portfolios, entering/exiting trades, viewing watchlists, managing journals, configuring price alerts, and interacting with the AI chat assistant), the FastAPI backend initializes a scoped Supabase client with the user's incoming JWT.
   - This ensures PostgreSQL **Row Level Security (RLS)** is active on the database level, preventing any user from accessing, guessing, or mutating records belonging to another user.

2. **Isolated Administrative Client (Service Role)**:
   - The elevated `service_role` client is strictly restricted to operations that legitimately cross user boundaries (e.g., copy-trading follower updates, leaderboard aggregations, background alert checker threads, and system-level initialization of user portfolios upon signup/joining challenges).
   - Any endpoint using the service-role client contains explicit authentication and authorization validation logic to prevent misuse.

This architecture ensures robust defense-in-depth, preventing credential leakage and securing tenant data isolations.
