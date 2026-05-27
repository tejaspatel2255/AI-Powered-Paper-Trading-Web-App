-- ========================================================
-- AI-POWERED PAPER TRADING WEB APP - SCHEMA UPDATE (PHASE 1)
-- ========================================================

-- Create Watchlist Table
create table if not exists public.watchlist (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    ticker text not null,
    added_at timestamp with time zone default timezone('utc'::text, now()) not null,
    
    -- Ensure a user can only add a stock to their watchlist once
    constraint watchlist_user_ticker_unique unique (user_id, ticker)
);

-- Enable Row Level Security (RLS)
alter table public.watchlist enable row level security;

-- RLS Policies
create policy "Users can view their own watchlist" 
on public.watchlist for select 
using (auth.uid() = user_id);

create policy "Users can insert their own watchlist items" 
on public.watchlist for insert 
with check (auth.uid() = user_id);

create policy "Users can delete their own watchlist items" 
on public.watchlist for delete 
using (auth.uid() = user_id);
