# StockSensei Database Migrations

This directory contains clean, idempotent SQL migrations for StockSensei's Supabase PostgreSQL database.

> [!WARNING]
> **Pre-Execution Notice**: Always test these migration scripts on a development copy, staging branch, or backup of your Supabase database before running them on your production project.

---

## Migration Execution Order

Execute each script sequentially in the **Supabase SQL Editor** (`Dashboard -> SQL Editor -> New query`):

### 1. `migrations/001_base.sql`
- **Purpose**: Creates all 10 core tables (`profiles`, `portfolios`, `holdings`, `trades`, `exited_trades`, `watchlist`, `price_alerts`, `journal_entries`, `copy_trading`, `notifications`).
- Sets up primary keys, foreign keys, unique constraints, performance indexes, base Row Level Security (RLS) policies, and the automated `on_auth_user_created` trigger for initial user onboarding and virtual cash allocation.
- **Safe to rerun**: Uses `IF NOT EXISTS` and drops policies before recreating them.

### 2. `migrations/002_challenges.sql`
- **Purpose**: Creates the `challenges` and `challenge_participants` tables required by the challenges engine and leaderboard.
- Adds indexes for active dates and user lookup.
- Enables RLS so challenges are publicly viewable while participation records are strictly managed by the respective user.

### 3. `migrations/003_rls_hardening.sql`
- **Purpose**: Hardens data privacy and security.
- Replaces permissive `using (true)` portfolio read policy with `using (auth.uid() = user_id)`. Cross-user aggregations (e.g. Leaderboard, Copy Trading) are handled safely via the backend service-role client.
- Drops redundant user `INSERT` policy on `exited_trades` because all exited trade recording and reconciliation is handled by the backend admin service role.

### 4. `migrations/004_trade_functions.sql`
- **Purpose**: Atomic trade execution stored function.
- Creates `execute_trade(p_user_id, p_ticker, p_trade_type, p_quantity, p_price)` with row-level locking (`SELECT ... FOR UPDATE`), transaction rollback on insufficient cash or quantity, and automated weighted-average holding updates.
- Revokes execute from `public`, `anon`, and `authenticated` and grants execution exclusively to `service_role`.
