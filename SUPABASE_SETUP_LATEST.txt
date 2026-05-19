-- SUPABASE SETUP SQL
-- Run this in your Supabase SQL Editor to create or update the necessary tables.

-- 1. Table for User Profiles (Settings)
create table if not exists user_profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  currency text default 'USD',
  theme text default 'light',
  members jsonb default '[]',
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- 2. Table for Transactions
create table if not exists transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade,
  date date not null,
  amount decimal not null,
  category text,
  "memberId" text,
  notes text,
  type text check (type in ('income', 'expense')),
  "paidById" text,
  currency text default 'USD',
  tags jsonb default '[]',
  comments jsonb default '[]',
  "isRecurring" boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Add missing columns if they don't exist
do $$ 
begin 
  if not exists (select 1 from information_schema.columns where table_name='transactions' and column_name='currency') then
    alter table transactions add column currency text default 'USD';
  end if;
  if not exists (select 1 from information_schema.columns where table_name='transactions' and column_name='tags') then
    alter table transactions add column tags jsonb default '[]';
  end if;
end $$;

-- 3. Table for Goals
create table if not exists goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade,
  name text not null,
  target decimal not null,
  current decimal default 0,
  deadline date,
  type text,
  "interestRate" decimal,
  "minPayment" decimal,
  contributions jsonb default '[]',
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 4. Table for Recurring Transactions
create table if not exists recurring_transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade,
  name text not null,
  amount decimal not null,
  frequency text,
  category text,
  "nextDate" date,
  "memberId" text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 5. Table for Net Worth Snapshots
create table if not exists net_worth_snapshots (
  id text primary key, -- Format: userId-YYYY-MM
  user_id uuid references auth.users on delete cascade,
  date text not null,
  assets jsonb default '[]',
  liabilities jsonb default '[]',
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Enable Row Level Security (RLS)
alter table user_profiles enable row level security;
alter table transactions enable row level security;
alter table goals enable row level security;
alter table recurring_transactions enable row level security;
alter table net_worth_snapshots enable row level security;

-- Policies (Using DO blocks to avoid "already exists" errors)
do $$ 
begin
  if not exists (select 1 from pg_policies where policyname = 'Users can manage their own profile') then
    create policy "Users can manage their own profile" on user_profiles for all using (auth.uid() = id) with check (auth.uid() = id);
  end if;
  
  if not exists (select 1 from pg_policies where policyname = 'Users can manage their own transactions') then
    create policy "Users can manage their own transactions" on transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (select 1 from pg_policies where policyname = 'Users can manage their own goals') then
    create policy "Users can manage their own goals" on goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (select 1 from pg_policies where policyname = 'Users can manage their own recurring') then
    create policy "Users can manage their own recurring" on recurring_transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (select 1 from pg_policies where policyname = 'Users can manage their own net worth') then
    create policy "Users can manage their own net worth" on net_worth_snapshots for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;
