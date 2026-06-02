# StockSensei — AI-Powered Paper Trading Web App

A production-ready virtual stock trading platform focused on the Indian stock market (NSE/BSE). Practice trading with ₹10,00,000 of virtual money with real-time stock quotes, charts, an AI Signal Engine (Random Forest classifier) predicting Buy/Hold/Sell signals, a personal Watchlist, and a Portfolio Analytics dashboard.

---

## Key Production Features Added

### 📱 1. Viewport & Responsive Layout Setup
- **Mobile First Viewports**: Configured the standard `<meta name="viewport">` scaling tag for robust layout rendering across all display boundaries.
- **Fluid Layout Boundaries**: Replaced hardcoded width limits on parent containers with dynamic CSS grid tracks (`repeat(auto-fit, minmax(280px, 1fr))`) and Flexbox layouts.
- **Glassmorphic Navigation Bar**: Collapses into a responsive hamburger panel on viewport widths under `768px` for smooth mobile browsing.

### 🔍 2. Live Search Autocomplete & Supported Assets Catalog
- **Interactive Autocomplete**: Predicts and filters stocks dynamically based on ticker symbols, company names, or sectors as you type in the search bar.
- **Market Assets Directory**: A beautiful, popover overlay modal listing all predefined Indian Nifty 50 assets grouped with sectors, making asset selection seamless.

### 🛡️ 3. Production Rate Limiting
- **Thread-safe Rate Limiter**: Added a custom python class inside the FastAPI server tracking IP request frequencies.
- **Protected Endpoints**:
  - `GET /api/signal/explain/{ticker}` (5 requests per 60s)
  - `GET /api/market-summary` (10 requests per 60s)
  - `POST /api/trade` (3 requests per 60s, dynamically tracked for `BUY` and `SELL`)
  - `GET /api/screener` (10 requests per 60s)
- **Error Response Protocol**: Triggers an HTTP 429 Too Many Requests response carrying client error notices and custom `Retry-After` headers.

### 📲 4. Progressive Web App (PWA) Integration
- **Web App Manifest (`manifest.json`)**: Outlines stock-trading application colors, name properties, PWA modes, and launcher icon assets.
- **Vector Branding Icon (`favicon.svg`)**: Polished SVG icon used for multi-resolution browser favicons and splash-screens.
- **PWA Install Banner (`PWAInstallBanner.jsx`)**: Displays custom prompt overlays asking users to add StockSensei to their homescreen after their 3rd session visit (tracked via `localStorage`).

### 📈 5. PostHog Client Analytics
- **Identity Dispatching**: Connects registered emails to client metrics profiles on signup actions.
- **Feature Interaction Tracking**: Records stock lookup commands and analytics tab visits.
- **Trading Fetch Interceptor**: Uses a global native fetch hook that logs completed trade events with ticker, trade action, and quantities without changing pre-existing dashboard components.

### ⚡ 6. Rolldown Build Chunk Splitting
- **Optimized Compilation**: Configured Vite's default Rolldown engine in `vite.config.js` to split monolithic bundles into separate chunks:
  - `vendor` (React core & Router modules)
  - `charts` (Recharts visualization library)
  - `supabase` (Supabase database client)
  - `vendor-helpers` (Supporting packages like PostHog)

### 🛡️ 7. Error Boundaries & Fallback Pages
- **JavaScript Error Boundary (`ErrorBoundary.jsx`)**: Catches React component render crashes and presents a clean error UI with recovery mechanisms (automatic or manual reload options).
- **Custom 404 Page (`NotFoundPage.jsx`)**: Returns an aligned 404 response screen when navigating to dead URL locations.

---

## Folder Structure

```text
/paper-trading-app
  /backend             → FastAPI (Python) web server with custom IP Rate Limiter
  /frontend            → React client with PostHog analytics & PWA manifest
  supabase_schema.sql  → SQL schema for database tables, RLS policies, & trigger functions
  phase2_schema.sql    → SQL schema for alert system and journal entries
  notifications_schema.sql → SQL schema for the in-app notification bell system
  phase3_schema.sql    → SQL schema for copy trading and onboarding flags
  README.md            → Deployment and running guide
```

---

## Getting Started

### 1. Database Setup (Supabase)
1. Create a free account at [Supabase](https://supabase.com/).
2. Create a new project.
3. Once the database is ready, go to the **SQL Editor** tab in the Supabase Dashboard.
4. Run the SQL files in the following order:
   1. **`supabase_schema.sql`** (Creates core user profile, portfolio, holdings, and trade logs).
   2. **`phase2_schema.sql`** (Creates alert conditions and journal entries tables).
   3. **`notifications_schema.sql`** (Creates the in-app notifications system).
   4. **`phase3_schema.sql`** (Creates copy trading tracking and profiles onboarding column).

---

### 2. Backend Local Setup (FastAPI)
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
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
4. Configure environment variables. Copy `.env.example` to `.env`:
   ```bash
   copy .env.example .env
   ```
   Provide the credentials:
   - `SUPABASE_URL`: Found in Supabase API settings.
   - `SUPABASE_SERVICE_ROLE_KEY`: Service role API key from settings.
   - `SUPABASE_JWT_SECRET`: JWT secret used to verify client tokens.
   - `NEWS_API_KEY`: NewsAPI key for company news feeds.
   - `GROQ_API_KEY`: Groq API key for LLaMA 3.3 technical signal explanations.
   - `PORT`: (Optional, defaults to 8000).
5. Start the FastAPI dev server:
   ```bash
   python main.py
   ```
   The backend will be running at `http://localhost:8000`.

---

### 3. Frontend Local Setup (React)
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables. Copy `.env.example` to `.env.local`:
   ```bash
   copy .env.example .env.local
   ```
   Provide the credentials:
   - `VITE_SUPABASE_URL`: Your Supabase API URL.
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase public anonymous API key.
   - `VITE_API_URL`: URL of your backend (locally `http://localhost:8000`).
4. Start the frontend:
   ```bash
   npm run dev
   ```
   The app will open at `http://localhost:5173`.

---

## Deployment Guide

### Backend Deployment (Render - Free Tier)
1. Create a [Render](https://render.com/) account and select **New Web Service**.
2. Connect your Git repository.
3. Configure settings:
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r backend/requirements.txt`
   - **Start Command**: `cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT`
4. In the **Environment Variables** tab, add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_JWT_SECRET`
   - `NEWS_API_KEY`
   - `GROQ_API_KEY`
5. Click **Deploy**. Copy the public URL (e.g. `https://xxx.onrender.com`).

### Frontend Deployment (Vercel - Free Tier)
1. Create a [Vercel](https://vercel.com/) account.
2. Select **Add New** -> **Project** and import your repository.
3. Configure project settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `paper-trading-app/frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add the following **Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_URL` (Set to your Render backend URL)
5. Click **Deploy**.
