-- Create Exited Trades Table
CREATE TABLE IF NOT EXISTS public.exited_trades (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  portfolio_id UUID REFERENCES public.portfolios(id) ON DELETE CASCADE NOT NULL,
  ticker TEXT NOT NULL,
  quantity NUMERIC NOT NULL,
  avg_buy_price NUMERIC NOT NULL,
  exit_price NUMERIC NOT NULL,
  profit_loss NUMERIC NOT NULL,
  profit_loss_percent NUMERIC NOT NULL,
  closed_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.exited_trades ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Exited Trades
CREATE POLICY "Users can view their own exited trades"
  ON public.exited_trades FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.portfolios
    WHERE public.portfolios.id = exited_trades.portfolio_id
    AND public.portfolios.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert their own exited trades"
  ON public.exited_trades FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.portfolios
    WHERE public.portfolios.id = exited_trades.portfolio_id
    AND public.portfolios.user_id = auth.uid()
  ));
