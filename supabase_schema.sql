-- ========================================================
-- AI-POWERED PAPER TRADING WEB APP - DATABASE SCHEMA
-- ========================================================

-- Enable UUID extension if not already enabled
create extension if not exists "uuid-ossp";

-- 1. PROFILES TABLE (linked to auth.users)
create table public.profiles (
    id uuid references auth.users on delete cascade primary key,
    username text unique not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. PORTFOLIOS TABLE
create table public.portfolios (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade unique not null,
    cash numeric(15, 2) default 1000000.00 not null check (cash >= 0),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. HOLDINGS TABLE
create table public.holdings (
    id uuid default gen_random_uuid() primary key,
    portfolio_id uuid references public.portfolios(id) on delete cascade not null,
    ticker text not null,
    quantity numeric(15, 4) not null check (quantity >= 0),
    avg_buy_price numeric(15, 2) not null check (avg_buy_price >= 0),
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    constraint unique_portfolio_ticker unique (portfolio_id, ticker)
);

-- 4. TRADES TABLE
create table public.trades (
    id uuid default gen_random_uuid() primary key,
    portfolio_id uuid references public.portfolios(id) on delete cascade not null,
    ticker text not null,
    trade_type text not null check (trade_type in ('BUY', 'SELL')),
    quantity numeric(15, 4) not null check (quantity > 0),
    price numeric(15, 2) not null check (price > 0),
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================================

alter table public.profiles enable row level security;
alter table public.portfolios enable row level security;
alter table public.holdings enable row level security;
alter table public.trades enable row level security;

-- Profiles Policies
create policy "Allow public read access to profiles"
    on public.profiles for select
    using (true);

create policy "Allow users to update their own profile"
    on public.profiles for update
    using (auth.uid() = id);

-- Portfolios Policies
-- Let users read their own portfolio, and allow public reads for the leaderboard
create policy "Allow read access to portfolios"
    on public.portfolios for select
    using (true);

-- Restrict portfolio inserts and updates ONLY to the service role (backend).
-- This protects virtual cash from being manipulated on the frontend console.
create policy "Restrict insert/update of portfolios to service role only"
    on public.portfolios for all
    using (false)
    with check (false);

-- Holdings Policies
-- Allow users to read their own holdings
create policy "Allow read access to holdings"
    on public.holdings for select
    using (
        exists (
            select 1 from public.portfolios
            where public.portfolios.id = public.holdings.portfolio_id
            and public.portfolios.user_id = auth.uid()
        )
    );

-- Restrict holdings mutations ONLY to backend (service role)
create policy "Restrict holdings write to service role only"
    on public.holdings for all
    using (false)
    with check (false);

-- Trades Policies
-- Allow users to read their own trade logs
create policy "Allow read access to trades"
    on public.trades for select
    using (
        exists (
            select 1 from public.portfolios
            where public.portfolios.id = public.trades.portfolio_id
            and public.portfolios.user_id = auth.uid()
        )
    );

-- Restrict trades inserts ONLY to backend (service role)
create policy "Restrict trades write to service role only"
    on public.trades for all
    using (false)
    with check (false);

-- ========================================================
-- NEW USER SIGNUP TRIGGER (AUTOMATION)
-- ========================================================

-- Automatically create a profile and initialize a portfolio with ₹10,00,000 cash when user registers
create or replace function public.handle_new_user()
returns trigger as $$
declare
    new_profile_id uuid;
    username_val text;
begin
    -- Set username from signup meta, fallback to email prefix
    username_val := coalesce(
        new.raw_user_meta_data->>'username',
        split_part(new.email, '@', 1)
    );

    -- Ensure unique username check in case of collisions
    if exists (select 1 from public.profiles where username = username_val) then
        username_val := username_val || substring(md5(random()::text) from 1 for 4);
    end if;

    -- Create profile
    insert into public.profiles (id, username)
    values (new.id, username_val)
    returning id into new_profile_id;

    -- Create portfolio with ₹1,000,000 (1000000.00) virtual cash
    insert into public.portfolios (user_id, cash)
    values (new_profile_id, 1000000.00);

    return new;
end;
$$ language plpgsql security definer;

-- Attach the trigger to auth.users
create or replace trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();
