-- ========================================================
-- STOCKSENSEI MIGRATION 003: RLS HARDENING
-- Tighten portfolio privacy and remove redundant user insert on exited_trades
-- ========================================================

-- 1. HARDEN PORTFOLIOS READ ACCESS
-- Replace permissive public read access with strict user-only read policy.
-- (Backend services reading across users like leaderboard/copy-trading use the admin service role client)
DROP POLICY IF EXISTS "Allow read access to portfolios" ON public.portfolios;
CREATE POLICY "Users can only read own portfolio"
ON public.portfolios FOR SELECT
USING (auth.uid() = user_id);

-- 2. HARDEN EXITED TRADES MUTATIONS
-- The backend exclusively inserts exited_trades records via the admin service role client
-- (main.py lines 1082 and 1194). Dropping direct user insert policy prevents console spoofing.
DROP POLICY IF EXISTS "Users can insert their own exited trades" ON public.exited_trades;
