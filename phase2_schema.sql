-- Phase 2 Database Schema Update
-- Run this in the Supabase SQL Editor

-- 1. Create price_alerts table
CREATE TABLE IF NOT EXISTS price_alerts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  ticker text NOT NULL,
  company_name text,
  target_price numeric NOT NULL,
  condition text NOT NULL CHECK (condition IN ('above', 'below')),
  is_triggered boolean DEFAULT false,
  triggered_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS for price_alerts
ALTER TABLE price_alerts ENABLE ROW LEVEL SECURITY;

-- Policy for price_alerts
CREATE POLICY "Users manage own alerts" ON price_alerts
  FOR ALL USING (auth.uid() = user_id);

-- 2. Create journal_entries table
CREATE TABLE IF NOT EXISTS journal_entries (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  trade_id uuid REFERENCES trades(id) ON DELETE SET NULL,
  ticker text NOT NULL,
  trade_type text NOT NULL CHECK (trade_type IN ('BUY', 'SELL')),
  entry_text text NOT NULL,
  emotion text CHECK (emotion IN ('Confident','FOMO','Greedy','Fearful','Neutral','Excited','Anxious')),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS for journal_entries
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;

-- Policy for journal_entries
CREATE POLICY "Users manage own journal" ON journal_entries
  FOR ALL USING (auth.uid() = user_id);
