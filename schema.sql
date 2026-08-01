-- ========================================================
-- STOCKSENSEI - CONSOLIDATED IDEMPOTENT SUPABASE SCHEMA
-- Execute this single script in your Supabase SQL Editor
-- ========================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. PROFILES TABLE
create table if not exists public.profiles (
    id uuid references auth.users on delete cascade primary key,
    username text unique not null,
    onboarding_completed boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Ensure onboarding_completed column exists if upgrading existing profiles table
do $$
begin
    if not exists (
        select 1 from information_schema.columns 
        where table_name = 'profiles' and column_name = 'onboarding_completed'
    ) then
        alter table public.profiles add column onboarding_completed boolean default false;
    end if;
end $$;

-- 2. PORTFOLIOS TABLE
create table if not exists public.portfolios (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade unique not null,
    cash numeric(15, 2) default 1000000.00 not null check (cash >= 0),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. HOLDINGS TABLE
create table if not exists public.holdings (
    id uuid default gen_random_uuid() primary key,
    portfolio_id uuid references public.portfolios(id) on delete cascade not null,
    ticker text not null,
    quantity numeric(15, 4) not null check (quantity >= 0),
    avg_buy_price numeric(15, 2) not null check (avg_buy_price >= 0),
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    constraint unique_portfolio_ticker unique (portfolio_id, ticker)
);

-- 4. TRADES TABLE
create table if not exists public.trades (
    id uuid default gen_random_uuid() primary key,
    portfolio_id uuid references public.portfolios(id) on delete cascade not null,
    ticker text not null,
    trade_type text not null check (trade_type in ('BUY', 'SELL')),
    quantity numeric(15, 4) not null check (quantity > 0),
    price numeric(15, 2) not null check (price > 0),
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. EXITED TRADES TABLE
create table if not exists public.exited_trades (
    id uuid default gen_random_uuid() primary key,
    portfolio_id uuid references public.portfolios(id) on delete cascade not null,
    ticker text not null,
    quantity numeric(15, 4) not null,
    avg_buy_price numeric(15, 2) not null,
    exit_price numeric(15, 2) not null,
    profit_loss numeric(15, 2) not null,
    profit_loss_percent numeric(15, 2) not null,
    closed_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. WATCHLIST TABLE
create table if not exists public.watchlist (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    ticker text not null,
    company_name text,
    added_at timestamp with time zone default timezone('utc'::text, now()) not null,
    constraint watchlist_user_ticker_unique unique (user_id, ticker)
);

-- 7. PRICE ALERTS TABLE
create table if not exists public.price_alerts (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    ticker text not null,
    company_name text,
    target_price numeric(15, 2) not null,
    condition text not null check (condition in ('above', 'below')),
    is_triggered boolean default false,
    triggered_at timestamp with time zone,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. JOURNAL ENTRIES TABLE
create table if not exists public.journal_entries (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    trade_id uuid references public.trades(id) on delete set null,
    ticker text not null,
    trade_type text not null check (trade_type in ('BUY', 'SELL')),
    entry_text text not null,
    emotion text check (emotion in ('Confident','FOMO','Greedy','Fearful','Neutral','Excited','Anxious')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. COPY TRADING TABLE
create table if not exists public.copy_trading (
    id uuid default gen_random_uuid() primary key,
    follower_id uuid references public.profiles(id) on delete cascade not null,
    leader_id uuid references public.profiles(id) on delete cascade not null,
    is_active boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    constraint copy_trading_follower_leader_unique unique (follower_id, leader_id)
);

-- 10. NOTIFICATIONS TABLE
create table if not exists public.notifications (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    title text not null,
    message text not null,
    type text default 'info' check (type in ('alert', 'info', 'success')),
    is_read boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================================

alter table public.profiles enable row level security;
alter table public.portfolios enable row level security;
alter table public.holdings enable row level security;
alter table public.trades enable row level security;
alter table public.exited_trades enable row level security;
alter table public.watchlist enable row level security;
alter table public.price_alerts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.copy_trading enable row level security;
alter table public.notifications enable row level security;

-- Profiles Policies
drop policy if exists "Allow public read access to profiles" on public.profiles;
create policy "Allow public read access to profiles" on public.profiles for select using (true);

drop policy if exists "Allow users to update their own profile" on public.profiles;
create policy "Allow users to update their own profile" on public.profiles for update using (auth.uid() = id);

-- Portfolios Policies
drop policy if exists "Allow read access to portfolios" on public.portfolios;
create policy "Allow read access to portfolios" on public.portfolios for select using (true);

drop policy if exists "Restrict insert/update of portfolios to service role only" on public.portfolios;
create policy "Restrict insert/update of portfolios to service role only" on public.portfolios for all using (false) with check (false);

-- Holdings Policies
drop policy if exists "Allow read access to holdings" on public.holdings;
create policy "Allow read access to holdings" on public.holdings for select using (
    exists (select 1 from public.portfolios where public.portfolios.id = public.holdings.portfolio_id and public.portfolios.user_id = auth.uid())
);

drop policy if exists "Restrict holdings write to service role only" on public.holdings;
create policy "Restrict holdings write to service role only" on public.holdings for all using (false) with check (false);

-- Trades Policies
drop policy if exists "Allow read access to trades" on public.trades;
create policy "Allow read access to trades" on public.trades for select using (
    exists (select 1 from public.portfolios where public.portfolios.id = public.trades.portfolio_id and public.portfolios.user_id = auth.uid())
);

drop policy if exists "Restrict trades write to service role only" on public.trades;
create policy "Restrict trades write to service role only" on public.trades for all using (false) with check (false);

-- Exited Trades Policies
drop policy if exists "Users can view their own exited trades" on public.exited_trades;
create policy "Users can view their own exited trades" on public.exited_trades for select using (
    exists (select 1 from public.portfolios where public.portfolios.id = public.exited_trades.portfolio_id and public.portfolios.user_id = auth.uid())
);

drop policy if exists "Users can insert their own exited trades" on public.exited_trades;
create policy "Users can insert their own exited trades" on public.exited_trades for insert with check (
    exists (select 1 from public.portfolios where public.portfolios.id = public.exited_trades.portfolio_id and public.portfolios.user_id = auth.uid())
);

-- Watchlist Policies
drop policy if exists "Users manage own watchlist" on public.watchlist;
create policy "Users manage own watchlist" on public.watchlist for all using (auth.uid() = user_id);

-- Price Alerts Policies
drop policy if exists "Users manage own alerts" on public.price_alerts;
create policy "Users manage own alerts" on public.price_alerts for all using (auth.uid() = user_id);

-- Journal Entries Policies
drop policy if exists "Users manage own journal" on public.journal_entries;
create policy "Users manage own journal" on public.journal_entries for all using (auth.uid() = user_id);

-- Copy Trading Policies
drop policy if exists "Users manage own copy trading" on public.copy_trading;
create policy "Users manage own copy trading" on public.copy_trading for all using (auth.uid() = follower_id);

-- Notifications Policies
drop policy if exists "Users manage own notifications" on public.notifications;
create policy "Users manage own notifications" on public.notifications for all using (auth.uid() = user_id);

-- ========================================================
-- NEW USER SIGNUP TRIGGER FUNCTION
-- ========================================================

create or replace function public.handle_new_user()
returns trigger as $$
declare
    new_profile_id uuid;
    username_val text;
begin
    username_val := coalesce(
        new.raw_user_meta_data->>'username',
        split_part(new.email, '@', 1)
    );

    if exists (select 1 from public.profiles where username = username_val) then
        username_val := username_val || substring(md5(random()::text) from 1 for 4);
    end if;

    insert into public.profiles (id, username, onboarding_completed)
    values (new.id, username_val, false)
    returning id into new_profile_id;

    insert into public.portfolios (user_id, cash)
    values (new_profile_id, 1000000.00);

    return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create or replace trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();
