-- ========================================================
-- STOCKSENSEI MIGRATION 009: FAIR COMPETITIONS & RANKINGS
-- 1. challenge_participants.pre_existing_holdings snapshot at join time
-- 2. Admin-only flagged_accounts table (strict RLS, service_role only)
-- 3. Leaderboard RPC filtering flagged accounts & min activity/age
-- 4. leaderboard_weekly_snapshots table for IST weekly rankings
-- ========================================================

-- 1. PRE-EXISTING HOLDINGS SNAPSHOT ON CHALLENGE JOIN
ALTER TABLE public.challenge_participants
    ADD COLUMN IF NOT EXISTS pre_existing_holdings JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 2. ADMIN-ONLY FLAGGED ACCOUNTS TABLE (SUSPICIOUS / ABUSE EXCLUSION)
CREATE TABLE IF NOT EXISTS public.flagged_accounts (
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
    reason TEXT NOT NULL,
    flagged_by TEXT NOT NULL DEFAULT 'admin',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.flagged_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Restrict flagged_accounts read to service role" ON public.flagged_accounts;
CREATE POLICY "Restrict flagged_accounts read to service role"
ON public.flagged_accounts FOR SELECT
USING (false);

DROP POLICY IF EXISTS "Restrict flagged_accounts insert to service role" ON public.flagged_accounts;
CREATE POLICY "Restrict flagged_accounts insert to service role"
ON public.flagged_accounts FOR INSERT
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict flagged_accounts update to service role" ON public.flagged_accounts;
CREATE POLICY "Restrict flagged_accounts update to service role"
ON public.flagged_accounts FOR UPDATE
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict flagged_accounts delete to service role" ON public.flagged_accounts;
CREATE POLICY "Restrict flagged_accounts delete to service role"
ON public.flagged_accounts FOR DELETE
USING (false);

-- 3. UPDATED LEADERBOARD AGGREGATION RPC (EXCLUDES FLAGGED & SUB-THRESHOLD ACCOUNTS)
-- Eligibility rule: must not be actively flagged, AND must have either >= 3 trades OR account age >= 24 hours.
DROP FUNCTION IF EXISTS public.get_leaderboard_traders(INT, INT);

CREATE FUNCTION public.get_leaderboard_traders(
    p_limit INT DEFAULT 50,
    p_offset INT DEFAULT 0
)
RETURNS TABLE (
    user_id UUID,
    username TEXT,
    leader_allows_copy BOOLEAN,
    cash NUMERIC,
    followers_count BIGINT,
    holdings JSONB,
    trade_count BIGINT,
    created_at TIMESTAMPTZ,
    is_flagged BOOLEAN
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        p.user_id,
        COALESCE(pr.username, 'Anonymous Trader') AS username,
        COALESCE(pr.leader_allows_copy, false) AS leader_allows_copy,
        p.cash,
        COALESCE(fc.cnt, 0) AS followers_count,
        COALESCE(h.items, '[]'::jsonb) AS holdings,
        COALESCE(tc.cnt, 0) AS trade_count,
        pr.created_at,
        (fa.user_id IS NOT NULL) AS is_flagged
    FROM public.portfolios p
    LEFT JOIN public.profiles pr ON pr.id = p.user_id
    LEFT JOIN public.flagged_accounts fa ON fa.user_id = p.user_id AND fa.is_active = true
    LEFT JOIN (
        SELECT leader_id, COUNT(*)::bigint AS cnt
        FROM public.copy_trading
        WHERE is_active = true
        GROUP BY leader_id
    ) fc ON fc.leader_id = p.user_id
    LEFT JOIN (
        SELECT
            portfolio_id,
            jsonb_agg(jsonb_build_object('ticker', ticker, 'quantity', quantity)) AS items
        FROM public.holdings
        GROUP BY portfolio_id
    ) h ON h.portfolio_id = p.id
    LEFT JOIN (
        SELECT portfolio_id, COUNT(*)::bigint AS cnt
        FROM public.trades
        GROUP BY portfolio_id
    ) tc ON tc.portfolio_id = p.id
    WHERE fa.user_id IS NULL
      AND (
          COALESCE(tc.cnt, 0) >= 3
          OR COALESCE(pr.created_at, p.created_at) <= (now() - interval '24 hours')
      )
    ORDER BY p.created_at ASC, p.user_id ASC
    LIMIT LEAST(GREATEST(p_limit, 1), 100)
    OFFSET GREATEST(p_offset, 0);
$$;

REVOKE EXECUTE ON FUNCTION public.get_leaderboard_traders(INT, INT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_leaderboard_traders(INT, INT) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_leaderboard_traders(INT, INT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_traders(INT, INT) TO service_role;

-- 4. WEEKLY SNAPSHOTS TABLE (IST MONDAY 00:00 TO SUNDAY 23:59:59)
CREATE TABLE IF NOT EXISTS public.leaderboard_weekly_snapshots (
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
    username TEXT NOT NULL,
    allows_copy BOOLEAN NOT NULL DEFAULT false,
    cash NUMERIC(15, 2) NOT NULL,
    holdings_value NUMERIC(15, 2),
    portfolio_value NUMERIC(15, 2),
    total_return_percent NUMERIC(10, 4),
    followers_count INT NOT NULL DEFAULT 0,
    is_stale BOOLEAN NOT NULL DEFAULT false,
    valuation_unavailable BOOLEAN NOT NULL DEFAULT false,
    rank INT NOT NULL,
    week_start_ist TIMESTAMPTZ NOT NULL,
    computed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_weekly_snapshots_rank
ON public.leaderboard_weekly_snapshots(rank ASC);

ALTER TABLE public.leaderboard_weekly_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anyone to read weekly leaderboard snapshots" ON public.leaderboard_weekly_snapshots;
CREATE POLICY "Allow anyone to read weekly leaderboard snapshots"
ON public.leaderboard_weekly_snapshots FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Restrict weekly leaderboard snapshots writes to service role" ON public.leaderboard_weekly_snapshots;
CREATE POLICY "Restrict weekly leaderboard snapshots writes to service role"
ON public.leaderboard_weekly_snapshots FOR ALL
USING (false)
WITH CHECK (false);
