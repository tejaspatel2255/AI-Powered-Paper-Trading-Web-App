-- ========================================================
-- STOCKSENSEI MIGRATION 008: SCALABILITY TABLES & RPC
-- 1. stock_signals: precomputed ML signals from background worker
-- 2. leaderboard_snapshots: periodic ranked leaderboard snapshots
-- 3. get_leaderboard_traders: paginated SQL aggregation RPC
-- 4. copy_trade_log: async copy-trading audit log with status
-- ========================================================

-- 1. STOCK SIGNALS TABLE
CREATE TABLE IF NOT EXISTS public.stock_signals (
    ticker TEXT PRIMARY KEY,
    signal TEXT NOT NULL CHECK (signal IN ('BUY', 'HOLD', 'SELL')),
    confidence NUMERIC(5, 2) NOT NULL,
    validation_accuracy NUMERIC(5, 2),
    model_note TEXT,
    computed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.stock_signals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anyone to read stock signals" ON public.stock_signals;
CREATE POLICY "Allow anyone to read stock signals"
ON public.stock_signals FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Restrict stock signals writes to service role" ON public.stock_signals;
CREATE POLICY "Restrict stock signals writes to service role"
ON public.stock_signals FOR INSERT
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict stock signals updates to service role" ON public.stock_signals;
CREATE POLICY "Restrict stock signals updates to service role"
ON public.stock_signals FOR UPDATE
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict stock signals deletes to service role" ON public.stock_signals;
CREATE POLICY "Restrict stock signals deletes to service role"
ON public.stock_signals FOR DELETE
USING (false);


-- 2. LEADERBOARD SNAPSHOTS TABLE
CREATE TABLE IF NOT EXISTS public.leaderboard_snapshots (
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
    computed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_snapshots_rank
ON public.leaderboard_snapshots(rank ASC);

ALTER TABLE public.leaderboard_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anyone to read leaderboard snapshots" ON public.leaderboard_snapshots;
CREATE POLICY "Allow anyone to read leaderboard snapshots"
ON public.leaderboard_snapshots FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Restrict leaderboard snapshot inserts to service role" ON public.leaderboard_snapshots;
CREATE POLICY "Restrict leaderboard snapshot inserts to service role"
ON public.leaderboard_snapshots FOR INSERT
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict leaderboard snapshot updates to service role" ON public.leaderboard_snapshots;
CREATE POLICY "Restrict leaderboard snapshot updates to service role"
ON public.leaderboard_snapshots FOR UPDATE
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict leaderboard snapshot deletes to service role" ON public.leaderboard_snapshots;
CREATE POLICY "Restrict leaderboard snapshot deletes to service role"
ON public.leaderboard_snapshots FOR DELETE
USING (false);


-- 3. PAGINATED SQL AGGREGATION RPC FOR LEADERBOARD
CREATE OR REPLACE FUNCTION public.get_leaderboard_traders(
    p_limit INT DEFAULT 50,
    p_offset INT DEFAULT 0
)
RETURNS TABLE (
    user_id UUID,
    username TEXT,
    leader_allows_copy BOOLEAN,
    cash NUMERIC,
    followers_count BIGINT,
    holdings JSONB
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
        COALESCE(h.items, '[]'::jsonb) AS holdings
    FROM public.portfolios p
    LEFT JOIN public.profiles pr ON pr.id = p.user_id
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
    ORDER BY p.created_at ASC, p.user_id ASC
    LIMIT LEAST(GREATEST(p_limit, 1), 100)
    OFFSET GREATEST(p_offset, 0);
$$;

REVOKE EXECUTE ON FUNCTION public.get_leaderboard_traders(INT, INT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_leaderboard_traders(INT, INT) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_leaderboard_traders(INT, INT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_traders(INT, INT) TO service_role;


-- 4. COPY TRADE LOG TABLE
CREATE TABLE IF NOT EXISTS public.copy_trade_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    leader_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    ticker TEXT NOT NULL,
    trade_type TEXT NOT NULL CHECK (trade_type IN ('BUY', 'SELL')),
    requested_quantity NUMERIC(15, 4) NOT NULL,
    executed_quantity NUMERIC(15, 4) NOT NULL DEFAULT 0,
    price NUMERIC(15, 2) NOT NULL,
    status TEXT NOT NULL CHECK (
        status IN ('executed', 'skipped_insufficient_cash', 'skipped_insufficient_holding', 'failed')
    ),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_copy_trade_log_follower
ON public.copy_trade_log(follower_id, created_at DESC);

ALTER TABLE public.copy_trade_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own copy trade logs" ON public.copy_trade_log;
CREATE POLICY "Users can view own copy trade logs"
ON public.copy_trade_log FOR SELECT
USING (auth.uid() = follower_id OR auth.uid() = leader_id);

DROP POLICY IF EXISTS "Restrict copy_trade_log inserts to service role" ON public.copy_trade_log;
CREATE POLICY "Restrict copy_trade_log inserts to service role"
ON public.copy_trade_log FOR INSERT
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict copy_trade_log updates to service role" ON public.copy_trade_log;
CREATE POLICY "Restrict copy_trade_log updates to service role"
ON public.copy_trade_log FOR UPDATE
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict copy_trade_log deletes to service role" ON public.copy_trade_log;
CREATE POLICY "Restrict copy_trade_log deletes to service role"
ON public.copy_trade_log FOR DELETE
USING (false);
