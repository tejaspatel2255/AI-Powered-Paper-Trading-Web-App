-- ========================================================
-- STOCKSENSEI MIGRATION 007: SECURITY & RLS HARDENING
-- 1. Lock down challenge_participants INSERT/UPDATE to service_role only
-- 2. Add opt-in copy-trading consent (profiles.leader_allows_copy) & RLS
-- 3. Lock down exited_trades mutations to service_role only
-- 4. Case-insensitive unique username index & safe handle_new_user() trigger
-- ========================================================

-- 1. CHALLENGE PARTICIPANTS: Prevent client-side spoofing of starting_value / return_percent
DROP POLICY IF EXISTS "Users can join challenges" ON public.challenge_participants;

DROP POLICY IF EXISTS "Restrict challenge_participants insert to service role" ON public.challenge_participants;
CREATE POLICY "Restrict challenge_participants insert to service role"
ON public.challenge_participants FOR INSERT
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict challenge_participants update to service role" ON public.challenge_participants;
CREATE POLICY "Restrict challenge_participants update to service role"
ON public.challenge_participants FOR UPDATE
USING (false)
WITH CHECK (false);

-- 2. EXITED TRADES: Explicit write-denial for client tokens (service_role only via RPC)
DROP POLICY IF EXISTS "Restrict exited_trades insert to service role" ON public.exited_trades;
CREATE POLICY "Restrict exited_trades insert to service role"
ON public.exited_trades FOR INSERT
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict exited_trades update to service role" ON public.exited_trades;
CREATE POLICY "Restrict exited_trades update to service role"
ON public.exited_trades FOR UPDATE
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Restrict exited_trades delete to service role" ON public.exited_trades;
CREATE POLICY "Restrict exited_trades delete to service role"
ON public.exited_trades FOR DELETE
USING (false);

-- 3. COPY TRADING CONSENT: Opt-in column on profiles + RLS enforcement
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS leader_allows_copy BOOLEAN NOT NULL DEFAULT false;

DROP POLICY IF EXISTS "Users manage own copy trading" ON public.copy_trading;

DROP POLICY IF EXISTS "Users can view own copy trading" ON public.copy_trading;
CREATE POLICY "Users can view own copy trading"
ON public.copy_trading FOR SELECT
USING (auth.uid() = follower_id OR auth.uid() = leader_id);

DROP POLICY IF EXISTS "Users can follow opted-in leaders" ON public.copy_trading;
CREATE POLICY "Users can follow opted-in leaders"
ON public.copy_trading FOR INSERT
WITH CHECK (
    auth.uid() = follower_id
    AND follower_id <> leader_id
    AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = leader_id
          AND p.leader_allows_copy = true
    )
);

DROP POLICY IF EXISTS "Users can update own copy trading if leader opted in" ON public.copy_trading;
CREATE POLICY "Users can update own copy trading if leader opted in"
ON public.copy_trading FOR UPDATE
USING (auth.uid() = follower_id)
WITH CHECK (
    auth.uid() = follower_id
    AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = leader_id
          AND p.leader_allows_copy = true
    )
);

DROP POLICY IF EXISTS "Users can unfollow copy trading" ON public.copy_trading;
CREATE POLICY "Users can unfollow copy trading"
ON public.copy_trading FOR DELETE
USING (auth.uid() = follower_id);

-- 4. CASE-INSENSITIVE UNIQUE USERNAME INDEX
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes
        WHERE schemaname = 'public' AND indexname = 'idx_profiles_username_lower'
    ) THEN
        BEGIN
            CREATE UNIQUE INDEX idx_profiles_username_lower ON public.profiles (LOWER(username));
        EXCEPTION WHEN unique_violation THEN
            RAISE NOTICE 'Skipping idx_profiles_username_lower due to existing case-insensitive duplicates';
        END;
    END IF;
END;
$$;

-- 5. HARDENED NEW USER SIGNUP TRIGGER
-- Never derives username from email, enforces [A-Za-z0-9_] 3..20 chars,
-- blocks reserved words, and retries on unique_violation.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_profile_id UUID;
    raw_meta TEXT;
    base_name TEXT;
    candidate TEXT;
    suffix TEXT;
    attempts INT := 0;
    reserved_names TEXT[] := ARRAY[
        'admin', 'administrator', 'root', 'system', 'support',
        'moderator', 'mod', 'stocksensei', 'api', 'null',
        'undefined', 'anonymous', 'trader', 'help', 'security'
    ];
BEGIN
    raw_meta := COALESCE(new.raw_user_meta_data->>'username', '');
    base_name := regexp_replace(TRIM(raw_meta), '[^A-Za-z0-9_]', '', 'g');

    IF LENGTH(base_name) < 3 OR LENGTH(base_name) > 20 OR LOWER(base_name) = ANY(reserved_names) THEN
        base_name := 'trader_' || substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 8);
    END IF;

    candidate := base_name;

    LOOP
        attempts := attempts + 1;
        BEGIN
            INSERT INTO public.profiles (id, username, onboarding_completed, leader_allows_copy)
            VALUES (new.id, candidate, false, false)
            RETURNING id INTO new_profile_id;
            EXIT;
        EXCEPTION WHEN unique_violation THEN
            IF attempts >= 10 THEN
                candidate := 'trader_' || substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 12);
                INSERT INTO public.profiles (id, username, onboarding_completed, leader_allows_copy)
                VALUES (new.id, candidate, false, false)
                RETURNING id INTO new_profile_id;
                EXIT;
            END IF;
            suffix := substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 4);
            candidate := substring(base_name FROM 1 FOR 15) || '_' || suffix;
        END;
    END LOOP;

    INSERT INTO public.portfolios (user_id, cash)
    VALUES (new_profile_id, 1000000.00);

    RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
