CREATE TABLE IF NOT EXISTS challenges (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  challenge_type text NOT NULL,
  target_tickers text[],
  start_date timestamptz NOT NULL,
  end_date timestamptz NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS challenge_participants (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  challenge_id uuid REFERENCES challenges(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  starting_value numeric DEFAULT 1000000,
  current_value numeric DEFAULT 1000000,
  return_percent numeric DEFAULT 0,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(challenge_id, user_id)
);

ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;

-- Drop existing select policy if it exists and recreate
DROP POLICY IF EXISTS "Anyone can view challenges" ON challenges;
CREATE POLICY "Anyone can view challenges" ON challenges
  FOR SELECT USING (true);

ALTER TABLE challenge_participants ENABLE ROW LEVEL SECURITY;

-- Drop existing manage policy if it exists and recreate
DROP POLICY IF EXISTS "Users manage own participation" ON challenge_participants;
CREATE POLICY "Users manage own participation" 
  ON challenge_participants
  FOR ALL USING (auth.uid() = user_id);
