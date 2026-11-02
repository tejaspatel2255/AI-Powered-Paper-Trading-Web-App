-- ========================================================
-- STOCKSENSEI MIGRATION 002: CHALLENGES SCHEMA
-- Tables, indexes, and RLS policies for active challenges
-- ========================================================

-- 1. CHALLENGES TABLE
CREATE TABLE IF NOT EXISTS public.challenges (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    challenge_type TEXT NOT NULL,
    target_tickers TEXT[] DEFAULT '{}',
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. CHALLENGE PARTICIPANTS TABLE
CREATE TABLE IF NOT EXISTS public.challenge_participants (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    challenge_id UUID REFERENCES public.challenges(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    starting_value NUMERIC(15, 2) DEFAULT 1000000.00 NOT NULL,
    current_value NUMERIC(15, 2) DEFAULT 1000000.00 NOT NULL,
    return_percent NUMERIC(10, 4) DEFAULT 0.0 NOT NULL,
    joined_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_challenge_participant UNIQUE (challenge_id, user_id)
);

-- ========================================================
-- INDEXES
-- ========================================================
CREATE INDEX IF NOT EXISTS idx_challenges_active_end_date ON public.challenges(is_active, end_date);
CREATE INDEX IF NOT EXISTS idx_challenge_participants_user_id ON public.challenge_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_challenge_participants_challenge_id ON public.challenge_participants(challenge_id);

-- ========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================================
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;

-- Challenges Policies:
-- Anyone (authenticated & anonymous) may view active challenges
DROP POLICY IF EXISTS "Allow anyone to view challenges" ON public.challenges;
CREATE POLICY "Allow anyone to view challenges" 
ON public.challenges FOR SELECT 
USING (true);

-- Restrict mutation of challenges table to backend service role only
DROP POLICY IF EXISTS "Restrict challenge mutations to service role" ON public.challenges;
CREATE POLICY "Restrict challenge mutations to service role" 
ON public.challenges FOR ALL 
USING (false) 
WITH CHECK (false);

-- Challenge Participants Policies:
-- Users may view their own participation records
DROP POLICY IF EXISTS "Users can view own challenge participation" ON public.challenge_participants;
CREATE POLICY "Users can view own challenge participation" 
ON public.challenge_participants FOR SELECT 
USING (auth.uid() = user_id);

-- Users may join challenges (insert their own row)
DROP POLICY IF EXISTS "Users can join challenges" ON public.challenge_participants;
CREATE POLICY "Users can join challenges" 
ON public.challenge_participants FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Users may leave challenges (delete their own row)
DROP POLICY IF EXISTS "Users can leave challenges" ON public.challenge_participants;
CREATE POLICY "Users can leave challenges" 
ON public.challenge_participants FOR DELETE 
USING (auth.uid() = user_id);
