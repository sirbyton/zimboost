-- ZimBoost secure wallet-backed order submission
alter table public.orders add column if not exists request_id uuid;
create unique index if not exists orders_request_id_uidx on public.orders(request_id) where request_id is not null;

create or replace function public.handle_new_zimboost_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  insert into public.wallet_accounts (user_id, balance, promotional_balance, currency)
  values (new.id, 0, 0, 'USD') on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_zimboost_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_zimboost on auth.users;
create trigger on_auth_user_created_zimboost after insert on auth.users
for each row execute function public.handle_new_zimboost_user();

create or replace function public.place_order(p_service_id uuid,p_target_url text,p_quantity integer,p_request_id uuid)
returns table(order_id uuid,order_status text,charged_amount numeric,remaining_balance numeric,was_existing boolean)
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid; v_service public.services%rowtype; v_wallet public.wallet_accounts%rowtype;
  v_order public.orders%rowtype; v_total numeric(12,2); v_order_id uuid;
begin
  v_user_id := auth.uid();
  if v_user_id is null then raise exception 'Please sign in before placing an order.' using errcode='28000'; end if;
  if p_request_id is null then raise exception 'Order request identifier is required.'; end if;
  if p_target_url is null or length(trim(p_target_url))>2048 or trim(p_target_url)!~* '^https?://[^[:space:]]+$' then
    raise exception 'Enter a valid http or https profile/post URL.';
  end if;
  if p_quantity is null or p_quantity<=0 then raise exception 'Quantity must be a positive whole number.'; end if;
  select * into v_service from public.services s where s.id=p_service_id and s.is_active=true for share;
  if not found then raise exception 'This service is unavailable.'; end if;
  if v_service.contact_for_price or v_service.price is null or v_service.pricing_quantity is null then
    raise exception 'Please contact support for this service.';
  end if;
  if p_quantity<coalesce(v_service.minimum_quantity,1) then raise exception 'Minimum quantity for this service is %.',v_service.minimum_quantity; end if;
  if v_service.maximum_quantity is not null and p_quantity>v_service.maximum_quantity then
    raise exception 'Maximum quantity for this service is %.',v_service.maximum_quantity;
  end if;
  v_total:=round((p_quantity::numeric/v_service.pricing_quantity::numeric)*v_service.price,2);
  if v_total<=0 then raise exception 'Order total must be at least $0.01.'; end if;
  select * into v_wallet from public.wallet_accounts w where w.user_id=v_user_id for update;
  if not found then
    insert into public.wallet_accounts(user_id,balance,promotional_balance,currency) values(v_user_id,0,0,'USD') on conflict(user_id) do nothing;
    select * into v_wallet from public.wallet_accounts w where w.user_id=v_user_id for update;
  end if;
  select * into v_order from public.orders o where o.request_id=p_request_id and o.user_id=v_user_id;
  if found then
    return query select v_order.id,v_order.status,v_order.total_amount,v_wallet.balance,true; return;
  end if;
  if v_wallet.balance<v_total then raise exception 'Insufficient wallet balance. Your available balance is $%.',v_wallet.balance; end if;
  insert into public.orders(user_id,service_id,platform,service_name,target_url,quantity,unit_price,pricing_quantity,total_amount,status,request_id)
  values(v_user_id,v_service.id,v_service.platform,v_service.service_name,trim(p_target_url),p_quantity,v_service.price,v_service.pricing_quantity,v_total,'pending',p_request_id)
  returning id into v_order_id;
  update public.wallet_accounts set balance=balance-v_total,updated_at=now() where user_id=v_user_id returning * into v_wallet;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,reference,description)
  values(v_user_id,'order_debit',v_total,v_wallet.balance,'order:'||v_order_id::text,'Order payment: '||v_service.service_name);
  return query select v_order_id,'pending'::text,v_total,v_wallet.balance,false;
end;
$$;
revoke all on function public.place_order(uuid,text,integer,uuid) from public,anon;
grant execute on function public.place_order(uuid,text,integer,uuid) to authenticated;
drop policy if exists "order owner create pending" on public.orders;
revoke insert,update,delete on public.orders from anon,authenticated;
revoke insert,update,delete on public.wallet_accounts from anon,authenticated;
revoke insert,update,delete on public.wallet_transactions from anon,authenticated;
grant select on public.services to anon,authenticated;
grant select on public.orders,public.wallet_accounts,public.wallet_transactions to authenticated;

create or replace function public.ensure_zimboost_wallet()
returns numeric language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_balance numeric;
begin
  if v_user is null then raise exception 'Authentication required.' using errcode='28000'; end if;
  insert into public.profiles(id) values(v_user) on conflict(id) do nothing;
  insert into public.wallet_accounts(user_id,balance,promotional_balance,currency)
  values(v_user,0,0,'USD') on conflict(user_id) do nothing;
  select balance into v_balance from public.wallet_accounts where user_id=v_user;
  return v_balance;
end;
$$;
revoke all on function public.ensure_zimboost_wallet() from public,anon;
grant execute on function public.ensure_zimboost_wallet() to authenticated;

