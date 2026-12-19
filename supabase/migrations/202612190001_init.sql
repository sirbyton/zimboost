-- ZimBoost fresh schema foundation.
-- Apply in the NEW Supabase project only. Never paste service-role keys into the browser.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  referral_code text unique,
  referred_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.wallet_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance numeric(12,2) not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('deposit','order_debit','refund','promo_credit','adjustment')),
  amount numeric(12,2) not null check (amount > 0),
  reference text unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null,
  price_per_unit numeric(12,4) not null check (price_per_unit >= 0),
  unit_size integer not null default 1000 check (unit_size > 0),
  min_quantity integer not null check (min_quantity > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.deposit_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  reference text not null unique,
  amount numeric(12,2) not null check (amount >= 10),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  payment_method text not null default 'Linkwa',
  admin_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid references public.services(id),
  service_name text not null,
  target_url text not null,
  quantity integer not null check (quantity > 0),
  amount numeric(12,2) not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending','processing','completed','partial','cancelled','refunded')),
  created_at timestamptz not null default now()
);

create table if not exists public.referral_rewards (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null default 0.10 check (amount > 0),
  status text not null default 'pending' check (status in ('pending','credited','cancelled')),
  created_at timestamptz not null default now(),
  unique(referred_user_id)
);

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- A user can only read their own customer records. No client-side balance writes.
alter table public.profiles enable row level security;
alter table public.wallet_accounts enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.services enable row level security;
alter table public.deposit_requests enable row level security;
alter table public.orders enable row level security;
alter table public.referral_rewards enable row level security;
alter table public.admin_audit_log enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "wallet_select_own" on public.wallet_accounts for select to authenticated using (user_id = auth.uid());
create policy "transactions_select_own" on public.wallet_transactions for select to authenticated using (user_id = auth.uid());
create policy "services_read_active" on public.services for select to anon, authenticated using (active = true);
create policy "deposits_select_own" on public.deposit_requests for select to authenticated using (user_id = auth.uid());
create policy "deposits_insert_own" on public.deposit_requests for insert to authenticated with check (user_id = auth.uid() and status = 'pending');
create policy "orders_select_own" on public.orders for select to authenticated using (user_id = auth.uid());
create policy "referrals_select_own" on public.referral_rewards for select to authenticated using (referrer_id = auth.uid() or referred_user_id = auth.uid());

-- Intentionally no client policies for audit log, wallet mutations, or admin approval.
-- Add server-side admin authorization and transactional RPCs before enabling those actions.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name',''))
  on conflict (id) do nothing;
  insert into public.wallet_accounts (user_id, balance)
  values (new.id, 0)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Initial catalogue. Prices are USD per 1,000 unless unit_size differs.
insert into public.services(category,name,price_per_unit,unit_size,min_quantity) values
('TikTok','TikTok Followers',3.00,1000,100),
('TikTok','TikTok Views',1.07,1000,50),
('TikTok','TikTok Likes',2.50,1000,50),
('TikTok','TikTok Reposts',1.50,1000,25),
('TikTok','TikTok Saves',1.03,1000,25),
('TikTok','TikTok Shares',1.05,1000,25),
('Facebook','Facebook Followers',3.20,1000,100),
('Facebook','Facebook Likes',3.17,1000,50),
('Facebook','Facebook Views',0.21,1000,50),
('Facebook','Facebook Reactions',0.24,1000,50),
('Facebook','Facebook Shares',1.40,1000,25),
('Instagram','Instagram Followers',3.20,1000,100),
('Instagram','Instagram Likes',1.30,1000,50),
('Instagram','Instagram Views',1.29,1000,50),
('Instagram','Instagram Comments',4.71,1000,50),
('Instagram','Instagram Shares',1.00,1000,25),
('YouTube','YouTube Subscribers',15.00,1000,100),
('YouTube','YouTube Likes',1.20,1000,50),
('YouTube','YouTube Views',1.20,1000,50),
('YouTube','YouTube Comments',4.30,1000,50),
('YouTube','YouTube Shares',1.60,1000,25),
('Extras','Telegram Members',0.50,1000,100),
('Extras','Telegram Bot Starts',0.20,50,50)
on conflict do nothing;
