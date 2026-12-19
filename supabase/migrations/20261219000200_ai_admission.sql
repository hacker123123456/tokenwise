begin;
-- Holds outlive leases. Expiry of a slot NEVER authorizes a refund.
create table tw_private.ai_slots (
  ticket uuid primary key references tw_private.ai_reservations(id),
  client_digest text not null unique check (client_digest ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null
);
alter table tw_private.ai_slots enable row level security;
revoke all on tw_private.ai_slots from public,anon,authenticated,service_role;

create function public.tw_admit_ai(ticket uuid, client_digest text, hold_micro bigint, budget_micro bigint)
returns text language plpgsql security definer set search_path = '' as $$
declare ts timestamptz; decision text;
begin
  -- Serialize against both tw_reserve and tw_settle, under PostgREST READ COMMITTED.
  perform 1 from tw_private.ai_control where singleton for update;
  if not found then return 'blocked'; end if;
  ts := clock_timestamp();
  if exists(select from tw_private.ai_reservations r where r.id=$1) then return 'duplicate'; end if;
  delete from tw_private.ai_slots s where s.expires_at <= ts or exists
    (select from tw_private.ai_reservations r where r.id=s.ticket and r.actual_micro is not null);
  if (select count(*) from tw_private.ai_slots) >= 3 or
     exists(select from tw_private.ai_slots s where s.client_digest=$2)
    then return 'busy'; end if;
  if budget_micro is null then return 'invalid'; end if;
  decision := public.tw_reserve(ticket,client_digest,hold_micro,least(budget_micro,1000000));
  if decision='reserved' then
    insert into tw_private.ai_slots values(ticket,client_digest,ts+interval '120 seconds');
  end if;
  return decision;
end $$;
-- The narrower entry point is mandatory even if an older client is still running.
revoke all on function public.tw_reserve(uuid,text,bigint,bigint) from public,anon,authenticated,service_role;
revoke all on function public.tw_admit_ai(uuid,text,bigint,bigint) from public,anon,authenticated,service_role;
grant execute on function public.tw_admit_ai(uuid,text,bigint,bigint) to service_role;
commit;
