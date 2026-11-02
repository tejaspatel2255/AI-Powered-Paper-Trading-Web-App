-- ========================================================
-- STOCKSENSEI MIGRATION 001: BASE SCHEMA & TABLES
-- Consolidated, idempotent base schema for StockSensei
-- ========================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    onboarding_completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Upgrade profiles table with onboarding_completed column if missing
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'onboarding_completed'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN onboarding_completed BOOLEAN DEFAULT false;
    END IF;
END $$;

-- 2. PORTFOLIOS TABLE
CREATE TABLE IF NOT EXISTS public.portfolios (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
    cash NUMERIC(15, 2) DEFAULT 1000000.00 NOT NULL CHECK (cash >= 0),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. HOLDINGS TABLE
CREATE TABLE IF NOT EXISTS public.holdings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    portfolio_id UUID REFERENCES public.portfolios(id) ON DELETE CASCADE NOT NULL,
    ticker TEXT NOT NULL,
    quantity NUMERIC(15, 4) NOT NULL CHECK (quantity >= 0),
    avg_buy_price NUMERIC(15, 2) NOT NULL CHECK (avg_buy_price >= 0),
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_portfolio_ticker UNIQUE (portfolio_id, ticker)
);

-- 4. TRADES TABLE
CREATE TABLE IF NOT EXISTS public.trades (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    portfolio_id UUID REFERENCES public.portfolios(id) ON DELETE CASCADE NOT NULL,
    ticker TEXT NOT NULL,
    trade_type TEXT NOT NULL CHECK (trade_type IN ('BUY', 'SELL')),
    quantity NUMERIC(15, 4) NOT NULL CHECK (quantity > 0),
    price NUMERIC(15, 2) NOT NULL CHECK (price > 0),
    timestamp TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. EXITED TRADES TABLE
CREATE TABLE IF NOT EXISTS public.exited_trades (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    portfolio_id UUID REFERENCES public.portfolios(id) ON DELETE CASCADE NOT NULL,
    ticker TEXT NOT NULL,
    quantity NUMERIC(15, 4) NOT NULL,
    avg_buy_price NUMERIC(15, 2) NOT NULL,
    exit_price NUMERIC(15, 2) NOT NULL,
    profit_loss NUMERIC(15, 2) NOT NULL,
    profit_loss_percent NUMERIC(15, 2) NOT NULL,
    closed_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. WATCHLIST TABLE
CREATE TABLE IF NOT EXISTS public.watchlist (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    ticker TEXT NOT NULL,
    company_name TEXT,
    added_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT watchlist_user_ticker_unique UNIQUE (user_id, ticker)
);

-- 7. PRICE ALERTS TABLE
CREATE TABLE IF NOT EXISTS public.price_alerts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    ticker TEXT NOT NULL,
    company_name TEXT,
    target_price NUMERIC(15, 2) NOT NULL,
    condition TEXT NOT NULL CHECK (condition IN ('above', 'below')),
    is_triggered BOOLEAN DEFAULT false,
    triggered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. JOURNAL ENTRIES TABLE
CREATE TABLE IF NOT EXISTS public.journal_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    trade_id UUID REFERENCES public.trades(id) ON DELETE SET NULL,
    ticker TEXT NOT NULL,
    trade_type TEXT NOT NULL CHECK (trade_type IN ('BUY', 'SELL')),
    entry_text TEXT NOT NULL,
    emotion TEXT CHECK (emotion IN ('Confident','FOMO','Greedy','Fearful','Neutral','Excited','Anxious')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 9. COPY TRADING TABLE
CREATE TABLE IF NOT EXISTS public.copy_trading (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    leader_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_follower_leader UNIQUE (follower_id, leader_id)
);

-- 10. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'alert' CHECK (type IN ('alert', 'info', 'success')),
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ========================================================
-- INDEXES FOR PERFORMANCE
-- ========================================================
CREATE INDEX IF NOT EXISTS idx_portfolios_user_id ON public.portfolios(user_id);
CREATE INDEX IF NOT EXISTS idx_holdings_portfolio_id ON public.holdings(portfolio_id);
CREATE INDEX IF NOT EXISTS idx_trades_portfolio_id ON public.trades(portfolio_id);
CREATE INDEX IF NOT EXISTS idx_exited_trades_portfolio_id ON public.exited_trades(portfolio_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_user_id ON public.watchlist(user_id);
CREATE INDEX IF NOT EXISTS idx_price_alerts_user_id ON public.price_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_user_id ON public.journal_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_copy_trading_follower_id ON public.copy_trading(follower_id);
CREATE INDEX IF NOT EXISTS idx_copy_trading_leader_id ON public.copy_trading(leader_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

-- ========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exited_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copy_trading ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
DROP POLICY IF EXISTS "Allow public read access to profiles" ON public.profiles;
CREATE POLICY "Allow public read access to profiles" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow users to update their own profile" ON public.profiles;
CREATE POLICY "Allow users to update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Portfolios Policies (Base: Allow public reads; tightened in migration 003)
DROP POLICY IF EXISTS "Allow read access to portfolios" ON public.portfolios;
CREATE POLICY "Allow read access to portfolios" ON public.portfolios FOR SELECT USING (true);

DROP POLICY IF EXISTS "Restrict insert/update of portfolios to service role only" ON public.portfolios;
CREATE POLICY "Restrict insert/update of portfolios to service role only" ON public.portfolios FOR ALL USING (false) WITH CHECK (false);

-- Holdings Policies
DROP POLICY IF EXISTS "Allow read access to holdings" ON public.holdings;
CREATE POLICY "Allow read access to holdings" ON public.holdings FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.portfolios 
        WHERE public.portfolios.id = public.holdings.portfolio_id 
        AND public.portfolios.user_id = auth.uid()
    )
);

DROP POLICY IF EXISTS "Restrict holdings write to service role only" ON public.holdings;
CREATE POLICY "Restrict holdings write to service role only" ON public.holdings FOR ALL USING (false) WITH CHECK (false);

-- Trades Policies
DROP POLICY IF EXISTS "Allow read access to trades" ON public.trades;
CREATE POLICY "Allow read access to trades" ON public.trades FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.portfolios 
        WHERE public.portfolios.id = public.trades.portfolio_id 
        AND public.portfolios.user_id = auth.uid()
    )
);

DROP POLICY IF EXISTS "Restrict trades write to service role only" ON public.trades;
CREATE POLICY "Restrict trades write to service role only" ON public.trades FOR ALL USING (false) WITH CHECK (false);

-- Exited Trades Policies
DROP POLICY IF EXISTS "Users can view their own exited trades" ON public.exited_trades;
CREATE POLICY "Users can view their own exited trades" ON public.exited_trades FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.portfolios 
        WHERE public.portfolios.id = public.exited_trades.portfolio_id 
        AND public.portfolios.user_id = auth.uid()
    )
);

DROP POLICY IF EXISTS "Users can insert their own exited trades" ON public.exited_trades;
CREATE POLICY "Users can insert their own exited trades" ON public.exited_trades FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.portfolios 
        WHERE public.portfolios.id = public.exited_trades.portfolio_id 
        AND public.portfolios.user_id = auth.uid()
    )
);

-- Watchlist Policies
DROP POLICY IF EXISTS "Users manage own watchlist" ON public.watchlist;
CREATE POLICY "Users manage own watchlist" ON public.watchlist FOR ALL USING (auth.uid() = user_id);

-- Price Alerts Policies
DROP POLICY IF EXISTS "Users manage own alerts" ON public.price_alerts;
CREATE POLICY "Users manage own alerts" ON public.price_alerts FOR ALL USING (auth.uid() = user_id);

-- Journal Entries Policies
DROP POLICY IF EXISTS "Users manage own journal" ON public.journal_entries;
CREATE POLICY "Users manage own journal" ON public.journal_entries FOR ALL USING (auth.uid() = user_id);

-- Copy Trading Policies
DROP POLICY IF EXISTS "Users manage own copy trading" ON public.copy_trading;
CREATE POLICY "Users manage own copy trading" ON public.copy_trading FOR ALL USING (auth.uid() = follower_id);

-- Notifications Policies
DROP POLICY IF EXISTS "Users manage own notifications" ON public.notifications;
CREATE POLICY "Users manage own notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id);

-- ========================================================
-- NEW USER SIGNUP TRIGGER (AUTOMATION)
-- ========================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    new_profile_id UUID;
    username_val TEXT;
BEGIN
    username_val := COALESCE(
        new.raw_user_meta_data->>'username',
        split_part(new.email, '@', 1)
    );

    IF EXISTS (SELECT 1 FROM public.profiles WHERE username = username_val) THEN
        username_val := username_val || substring(md5(random()::text) FROM 1 FOR 4);
    END IF;

    INSERT INTO public.profiles (id, username, onboarding_completed)
    VALUES (new.id, username_val, false)
    RETURNING id INTO new_profile_id;

    INSERT INTO public.portfolios (user_id, cash)
    VALUES (new_profile_id, 1000000.00);

    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
