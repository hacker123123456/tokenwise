begin;
create schema tw_private;
revoke all on schema tw_private from public, anon, authenticated, service_role;

create function tw_private.valid_snapshot(s jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare r jsonb; c jsonb;
begin
  if (jsonb_typeof(s) = 'object' and s - array['version','catalogue','rows'] = '{}'
      and s->'version' = '1'::jsonb and jsonb_typeof(s->'catalogue') = 'string'
      and s->>'catalogue' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}-v[1-9][0-9]{0,5}$'
      and jsonb_typeof(s->'rows') = 'array' and jsonb_array_length(s->'rows') between 1 and 20) is not true
    then return false; end if;
  for r in select value from jsonb_array_elements(s->'rows') loop
    if (jsonb_typeof(r) = 'object' and r - array['model','requests','input','output','costs'] = '{}'
        and r->>'model' in (
          'gpt-6.3-astra','gpt-6.2-sol','gpt-6-luna','claude-fable-5-2','claude-opus-5-5',
          'claude-sonnet-5-5','claude-haiku-5-5','gemini-4-carbon','gemini-4-neon','gemini-4-hydrogen',
          'mistral-large-4-0','mistral-small-2603','ministral-3b-2512','deepseek-v4-pro','deepseek-flash',
          'openai/gpt-oss-120b','qwen/qwen3.8-27b','openai/gpt-oss-20b','llama-3.1-8b-instant')
        and jsonb_typeof(r->'requests') = 'number' and r->>'requests' ~ '^[1-9][0-9]{0,15}$'
        and (r->>'requests')::numeric <= 9007199254740991
        and (r->'input')::text ~ '^"(0|[1-9][0-9]{0,59})"$'
        and (r->'output')::text ~ '^"(0|[1-9][0-9]{0,59})"$' and r ? 'costs') is not true
      then return false; end if;
    c := r->'costs';
    if c <> 'null' and (jsonb_typeof(c) = 'object' and c - array['baseline','supported','trial'] = '{}'
        and (c->'baseline')::text ~ '^"(0|[1-9][0-9]{0,59})"$'
        and (c->'supported')::text ~ '^"(0|[1-9][0-9]{0,59})"$'
        and (c->>'supported')::numeric <= (c->>'baseline')::numeric
        and (c->'trial' = 'null' or ((c->'trial')::text ~ '^"(0|[1-9][0-9]{0,59})"$'
          and (c->>'trial')::numeric <= (c->>'supported')::numeric))) is not true
      then return false; end if;
  end loop;
  return true;
end $$;

create table tw_private.reports (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null default replace(gen_random_uuid()::text || gen_random_uuid()::text,'-','')
    check (slug ~ '^[a-f0-9]{64}$'),
  snapshot jsonb not null check (octet_length(snapshot::text) <= 65536 and tw_private.valid_snapshot(snapshot)),
  catalogue_version text generated always as (snapshot->>'catalogue') stored not null,
  created_at timestamptz not null default now(),
  status text not null default 'draft' check (status in ('draft','published','revoked')),
  expires_at timestamptz check (expires_at > created_at),
  revoked_at timestamptz check (revoked_at >= created_at),
  check ((status = 'revoked') = (revoked_at is not null))
);
create index reports_expiry on tw_private.reports(expires_at) where expires_at is not null;

create table tw_private.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references tw_private.reports(id) on delete restrict,
  email text not null check (length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  company text check (length(btrim(company)) between 1 and 120),
  role text check (length(btrim(role)) between 1 and 80),
  spend_band text check (length(btrim(spend_band)) between 1 and 40),
  notice_version text not null check (length(btrim(notice_version)) between 1 and 40),
  acknowledged_at timestamptz not null,
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  delivery_status text not null default 'pending' check (delivery_status in ('pending','sent','failed','suppressed'))
);
create unique index lead_per_report on tw_private.leads(report_id, lower(email));
create index pending_delivery on tw_private.leads(created_at) where delivery_status = 'pending';

create function public.tw_save_report(payload jsonb) returns jsonb
language sql security definer set search_path = '' as $$
  insert into tw_private.reports(snapshot) values(payload)
    returning jsonb_build_object('id',id,'slug',slug)
$$;
create function public.tw_read_report(public_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select snapshot from tw_private.reports where slug = public_slug and status = 'published'
    and revoked_at is null and (expires_at is null or expires_at > now())
$$;

-- One admission mutex across workers, including midnight. Owner alone can adjust the ceiling.
create table tw_private.ai_control (
  singleton boolean primary key default true check (singleton),
  cap_micro bigint not null default 1000000 check (cap_micro between 1 and 5000000),
  blocked boolean not null default false
);
insert into tw_private.ai_control default values;
create table tw_private.ai_days (
  day date primary key,
  charged_micro bigint not null default 0 check (charged_micro >= 0)
);
create table tw_private.ai_reservations (
  id uuid primary key,
  day date not null references tw_private.ai_days,
  held_micro bigint not null check (held_micro between 1 and 5000000),
  actual_micro bigint check (actual_micro between 0 and 1000000000),
  created_at timestamptz not null default clock_timestamp(),
  settled_at timestamptz,
  check ((actual_micro is null) = (settled_at is null))
);
create index outstanding_holds on tw_private.ai_reservations(day) where settled_at is null;
-- One event per admitted request. Exact rolling counts within the locked transaction.
create table tw_private.ai_events (
  reservation_id uuid primary key references tw_private.ai_reservations,
  client_hash text not null check (client_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null
);
create index events_expiry on tw_private.ai_events(expires_at);

create function public.tw_reserve(ticket uuid, client_digest text, hold_micro bigint, budget_micro bigint)
returns text language plpgsql security definer set search_path = '' as $$
declare cfg tw_private.ai_control; ts timestamptz; utc_day date; global_count bigint; client_count bigint;
begin
  if ticket is null or client_digest is null or client_digest !~ '^[0-9a-f]{64}$'
    or hold_micro is null or hold_micro not between 1 and 5000000
    or budget_micro is null or budget_micro not between 1 and 5000000 then return 'invalid'; end if;
  select * into strict cfg from tw_private.ai_control where singleton for update;
  if exists(select from tw_private.ai_reservations where id = ticket) then return 'duplicate'; end if;
  if cfg.blocked then return 'budget'; end if;
  ts := clock_timestamp();
  utc_day := (ts at time zone 'UTC')::date;
  delete from tw_private.ai_events where expires_at <= ts;
  select count(*), count(*) filter (where client_hash = client_digest)
    into global_count, client_count from tw_private.ai_events;
  if global_count >= 20 or client_count >= 5 then return 'rate'; end if;
  insert into tw_private.ai_days(day) values(utc_day) on conflict do nothing;
  update tw_private.ai_days set charged_micro = charged_micro + hold_micro
    where day = utc_day and charged_micro + hold_micro <= least(cfg.cap_micro,budget_micro);
  if not found then return 'budget'; end if;
  insert into tw_private.ai_reservations(id,day,held_micro) values(ticket,utc_day,hold_micro);
  insert into tw_private.ai_events values(ticket,client_digest,ts + interval '60 seconds');
  return 'reserved';
end $$;

create function public.tw_settle(ticket uuid, usage_micro bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare hold tw_private.ai_reservations;
begin
  perform 1 from tw_private.ai_control where singleton for update;
  if not found then return 'blocked'; end if;
  select * into hold from tw_private.ai_reservations where id = ticket for update;
  if not found then return 'missing'; end if;
  if hold.actual_micro is not null then
    return case when hold.actual_micro = usage_micro then 'duplicate' else 'conflict' end;
  end if;
  if usage_micro is null then return 'held'; end if;
  if usage_micro < 0 or usage_micro > 1000000000 then
    update tw_private.ai_control set blocked = true;
    return 'blocked';
  end if;
  update tw_private.ai_days set charged_micro = charged_micro - hold.held_micro + usage_micro where day = hold.day;
  update tw_private.ai_reservations set actual_micro = usage_micro, settled_at = clock_timestamp() where id = ticket;
  if usage_micro > hold.held_micro then
    update tw_private.ai_control set blocked = true;
    return 'blocked';
  end if;
  return 'settled';
end $$;

alter table tw_private.reports enable row level security;
alter table tw_private.leads enable row level security;
alter table tw_private.ai_control enable row level security;
alter table tw_private.ai_days enable row level security;
alter table tw_private.ai_reservations enable row level security;
alter table tw_private.ai_events enable row level security;
revoke all on all tables in schema tw_private from public, anon, authenticated, service_role;
revoke all on all functions in schema tw_private from public, anon, authenticated, service_role;
revoke all on function public.tw_save_report(jsonb), public.tw_read_report(text),
  public.tw_reserve(uuid,text,bigint,bigint), public.tw_settle(uuid,bigint)
  from public, anon, authenticated, service_role;
grant execute on function public.tw_save_report(jsonb), public.tw_read_report(text),
  public.tw_reserve(uuid,text,bigint,bigint), public.tw_settle(uuid,bigint) to service_role;
commit;
