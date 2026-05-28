-- Phase 3 Schema Changes for StockSensei

-- Step 1: Add onboarding_completed column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarding_completed boolean DEFAULT false;

-- Step 2: Create copy_trading table
CREATE TABLE IF NOT EXISTS copy_trading (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  follower_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  leader_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE(follower_id, leader_id)
);

-- Step 3: Enable RLS and add policy for copy_trading
ALTER TABLE copy_trading ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own copy trading" ON copy_trading;
CREATE POLICY "Users manage own copy trading" ON copy_trading
  FOR ALL USING (auth.uid() = follower_id);
