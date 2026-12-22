-- ZimBoost $0.10 one-time welcome wallet credit.
-- Run once in the SQL Editor of the NEW zimboost-main Supabase project.
-- This is a promotional wallet credit, not a cash payout.

create or replace function public.grant_zimboost_welcome_bonus()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_balance numeric(12,2);
  bonus_tx_id uuid;
begin
  insert into public.wallet_accounts (user_id, balance, currency)
  values (new.id, 0, 'USD')
  on conflict (user_id) do nothing;

  select balance into current_balance
  from public.wallet_accounts
  where user_id = new.id
  for update;

  insert into public.wallet_transactions
    (user_id, transaction_type, amount, balance_after, reference, description)
  values
    (new.id, 'welcome_bonus', 0.10, current_balance + 0.10,
     'welcome:' || new.id::text, 'ZimBoost one-time welcome bonus')
  on conflict (reference) do nothing
  returning id into bonus_tx_id;

  if bonus_tx_id is not null then
    update public.wallet_accounts
    set balance = current_balance + 0.10,
        updated_at = now()
    where user_id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists z_zimboost_welcome_bonus on auth.users;
create trigger z_zimboost_welcome_bonus
after insert on auth.users
for each row execute function public.grant_zimboost_welcome_bonus();

-- Existing accounts are intentionally not credited by this trigger migration.
-- It applies once to accounts created after the trigger is installed.
