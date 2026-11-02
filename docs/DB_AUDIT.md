# Database Schema & Query Audit

This document audits all database tables, columns, query usage in `backend/main.py`, and frontend/backend accesses to `portfolios` and `exited_trades` to support clean, idempotent migrations and hardened Row Level Security (RLS) policies.

---

## 1. Challenges & Challenge Participants Usage Audit (`backend/main.py`)

### Table: `challenges`
- **Columns Read**:
  - `id`
  - `title`
  - `description`
  - `challenge_type`
  - `target_tickers`
  - `start_date`
  - `end_date`
  - `is_active`
- **Columns Written (via `seed_challenges`)**:
  - `title` (text)
  - `description` (text)
  - `challenge_type` (text)
  - `target_tickers` (text[])
  - `start_date` (timestamptz / iso string)
  - `end_date` (timestamptz / iso string)
  - `is_active` (boolean)
- **Primary Key / Defaults**:
  - `id`: uuid DEFAULT gen_random_uuid() PRIMARY KEY
  - `is_active`: boolean DEFAULT true
  - `created_at`: timestamptz DEFAULT now()

### Table: `challenge_participants`
- **Columns Read**:
  - `id`
  - `challenge_id`
  - `user_id`
  - `starting_value`
  - `current_value`
  - `return_percent`
  - Inner join relationship: `challenges!inner(...)`
- **Columns Written**:
  - `challenge_id` (uuid)
  - `user_id` (uuid)
  - `starting_value` (numeric)
  - `current_value` (numeric)
  - `return_percent` (numeric)
  - `joined_at` / `created_at` (timestamptz DEFAULT now())
- **Constraints & Indexes**:
  - Primary Key: `id` (uuid DEFAULT gen_random_uuid())
  - Foreign Key: `challenge_id REFERENCES challenges(id) ON DELETE CASCADE`
  - Foreign Key: `user_id REFERENCES auth.users(id) ON DELETE CASCADE`
  - Unique Constraint: `UNIQUE(challenge_id, user_id)`
  - Indexes: `challenge_participants(user_id)`, `challenges(is_active, end_date)`

---

## 2. Portfolios Access Audit

### A. Backend (`backend/main.py`)
All queries reading `portfolios` were checked for client type:
1. **User Client (`db` - RLS enforced with user's JWT)**:
   - Line 682: `get_portfolio` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 765: `execute_trade` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 1018: `exit_trade` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 1131: `get_trade_history` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 1206: `get_exited_trades` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 1590: `get_portfolio_analytics` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 1892: `get_portfolio_risk_metrics` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 2020: `get_user_badges` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 2442: `get_portfolio_sharecard` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 3432: `join_challenge` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 3753: `chat_with_ai_assistant` -> `.eq("user_id", user_id)` (reads own portfolio)
   - Line 3805: `audit_portfolio_health` -> `.eq("user_id", user_id)` (reads own portfolio)

   **Every single `db.table("portfolios")` query filters by `.eq("user_id", user_id)`.**

2. **Admin Service-Role Client (`supabase`)**:
   - Line 685: `get_portfolio` -> Insert initial portfolio for user
   - Line 876: `execute_trade` -> Update own cash
   - Line 902, 919, 967: Copy-trading engine updating follower cash
   - Line 1055: `exit_trade` -> Update own cash
   - Line 1249: `get_leaderboard` -> Reads all portfolios `select("id, user_id, cash")` across users to compute global ranking using admin client
   - Line 2595: `get_following` -> Reads leader portfolios `in_("user_id", leader_ids)` using admin client
   - Line 3435: `join_challenge` -> Fallback initialize portfolio using admin client
   - Line 3500: `get_challenge_leaderboard` -> Reads challenge participant portfolios `in_("user_id", user_ids)` using admin client

**Conclusion on Portfolios**: No route in `backend/main.py` reads other users' portfolios via the RLS client (`db`). Cross-user reads (leaderboard, copy-trading, challenge leaderboards) explicitly use the global admin `supabase` client (service-role). Therefore, tightening the RLS SELECT policy on `public.portfolios` from `using (true)` to `using (auth.uid() = user_id)` is completely safe and does not break any backend route.

### B. Frontend (`frontend/src`)
- `DashboardPage.jsx` and `PortfolioPage.jsx` fetch portfolio data exclusively via the backend API: `GET ${API_BASE_URL}/api/portfolio`.
- There are **no direct Supabase queries** to `portfolios` from frontend pages/components.
- Only `apiMockInterceptor.js` references `portfolios` for local offline mocking.

---

## 3. Exited Trades Table Audit

- In `backend/main.py`:
  - Line 1075: `existing_exit = db.table("exited_trades").select(...)` uses user RLS client to check for recent exits.
  - Line 1082: `supabase.table("exited_trades").insert(...)` uses the **admin `supabase` client (service-role)**!
  - Line 1194: `supabase.table("exited_trades").insert(...)` in `reconstruct_exited_trades` uses the **admin `supabase` client (service-role)**!
  - Line 1216: `res = db.table("exited_trades").select(...)` uses user RLS client to fetch own exited trades.
- Since the backend **already inserts `exited_trades` exclusively using the admin `supabase` client**, users never need INSERT permissions on `exited_trades`.
- Therefore, we can safely drop the user INSERT policy `"Users can insert their own exited trades"` without modifying backend code.

---

## 4. Complete Table Inventory Used by Application

1. `profiles`
2. `portfolios`
3. `holdings`
4. `trades`
5. `exited_trades`
6. `watchlist`
7. `price_alerts`
8. `journal_entries`
9. `copy_trading`
10. `notifications`
11. `challenges`
12. `challenge_participants`

All 12 tables are represented across the consolidated migrations.
