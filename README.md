# StockSensei — AI-Powered Paper Trading Web App

A production-ready virtual stock trading platform focused on the Indian stock market (NSE/BSE). Practice trading with ₹10,00,000 of virtual money with real-time stock quotes, charts, an AI Signal Engine (Random Forest classifier) predicting Buy/Hold/Sell signals, a personal Watchlist, and a Portfolio Analytics dashboard.

### Phase 2 Features Added:
- **🤖 AI Signal Explainer**: Explains predictions in plain English using technical indicators (RSI, MACD, Moving Averages, Volume, Momentum) analyzed by Groq's LLaMA 3.3 model.
- **🔔 In-App Price Alerts**: Instant price alert triggers delivered directly to the user dashboard notification system.
- **✍️ Trading Journal**: Log trade records combined with psychological state and emotional analysis charts (Confident, FOMO, Greedy, Fearful, Neutral, Excited, Anxious).

### Phase 3 Features Added:
- **👥 Copy Trading Engine**: Follow and automatically mirror trades made by top leaderboard traders in real-time, scaled proportionally to your current cash balance.
- **🔰 Guided Onboarding**: A 5-step interactive tour for new users detailing initial virtual capital, chart navigation, and AI signals.
- **📤 Performance Share Cards**: Export high-resolution PNG performance summary cards of your profile statistics using `html2canvas` with built-in instant sharing links.

### Phase 4 Features Added:
- **🔍 Stock Screener**: Advanced dashboard grid to filter the top 50 NSE stocks dynamically by sector, AI signals, price ranges, and daily change.
- **📅 Earnings Calendar**: Tracks upcoming index earnings announcements and recent reports complete with actual EPS vs. estimates and Beat/Miss surprise metrics.
- **📰 AI Market Summary**: Real-time summary dashboard of NIFTY 50 and SENSEX metrics with daily analyst brief generation powered by Llama 3 on Groq.
- **⚖️ Compare Stocks**: Side-by-side comparative analyzer evaluating up to three tickers with normalized performance charts and 52-week high/low visual indicators.
- **🏆 Trading Challenges**: Weekly restricted leagues (e.g. NIFTY IT Sprint, Banking Bonanza, AI Signals Only) enforcing sector and signal rules on trades with real-time participant leaderboards.
- **🗺️ Sector Heatmap**: An interactive performance map grouping NIFTY stocks by sector, color-coded by daily price percentage changes.

---

## Folder Structure

```
/paper-trading-app
  /backend             → FastAPI (Python) web server
  /frontend            → React (Vite + Tailwind CSS + Recharts) client
  supabase_schema.sql  → SQL schema for database tables, RLS policies, & trigger functions
  phase2_schema.sql    → SQL schema for alert system and journal entries
  notifications_schema.sql → SQL schema for the in-app notification bell system
  phase3_schema.sql    → SQL schema for copy trading and onboarding flags
  phase4_schema.sql    → SQL schema for trading challenges and participant leaderboards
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
   5. **`phase4_schema.sql`** (Creates challenges and challenge participants tables with RLS).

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
