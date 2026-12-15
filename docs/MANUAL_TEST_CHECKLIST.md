# StockSensei Manual Test Checklist

## 1. Database Migrations (Run in Order via Supabase SQL Editor or `scripts/apply_migrations.py`)
- `001_base.sql` — Core tables (`profiles`, `portfolios`, `holdings`, `trades`, `exited_trades`, `watchlist`, `price_alerts`, `journal_entries`, `copy_trading`, `notifications`)
- `002_challenges.sql` — Weekly challenges & `challenge_participants`
- `003_rls_hardening.sql` — Portfolio/trades RLS tightening
- `004_trade_functions.sql` — Atomic `execute_trade` RPC
- `005_exit_position.sql` — Atomic `execute_exit_position` RPC & exited trades backfill
- `007_security.sql` — Challenge participant insert lockdown, copy-trading opt-in consent, hardened `handle_new_user()`
- `008_scale_tables.sql` — `stock_signals`, `leaderboard_snapshots`, `get_leaderboard_traders` RPC, `copy_trade_log`
- `009_fair_competitions.sql` — `pre_existing_holdings`, admin-only `flagged_accounts`, `leaderboard_weekly_snapshots`
- `010_ai_honesty.sql` — `model_probability`, `majority_baseline`, `validation_samples`, `low_confidence` on `stock_signals`

## 2. Core Flows
1. **Auth & Password Reset:** Sign up with 8+ char password & valid username; test Forgot Password → `/reset-password`; test Logout clears `ss_cache_*` and `sessionStorage`.
2. **Trading & Exit:** Execute `BUY`, `SELL`, and `Exit Entire Position` (confirm modal, no `window.alert`/`window.confirm`); verify `exited_trades` updates.
3. **Screener & Watchlist:** Verify signals load from `stock_signals` (or show `Pending`), `AIDisclaimer` is visible, and unavailable prices show `"Price unavailable"`.
4. **Leaderboard & Challenges:** Toggle `All Time` vs `This Week (IST)` on Leaderboard; verify pre-existing holdings show `"not eligible"` in challenge results.
5. **Privacy & Account:** Test Analytics Consent banner, `/privacy`, `/terms`, Account → **Export My Data (JSON)**, and **Delete Account**.
