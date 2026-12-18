begin;

-- The request key identifies a retry, never a draft or a report to update.
alter table tw_private.reports add column publication_key uuid unique;
create table tw_private.publication_events (
  request_key uuid primary key,
  client_digest text not null check (client_digest ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null
);
alter table tw_private.publication_events enable row level security;
revoke all on tw_private.publication_events from public, anon, authenticated, service_role;

create function tw_private.freeze_report() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.id,new.slug,new.snapshot,new.created_at,new.publication_key)
     is distinct from (old.id,old.slug,old.snapshot,old.created_at,old.publication_key)
     or (old.status = 'revoked' and new.status <> 'revoked')
     or (old.expires_at is not null and (new.expires_at is null or new.expires_at > old.expires_at))
  then raise exception 'immutable report'; end if;
  return new;
end $$;
revoke all on function tw_private.freeze_report() from public, anon, authenticated, service_role;
create trigger freeze_report before update on tw_private.reports
  for each row execute function tw_private.freeze_report();

create function public.tw_publish_report(payload jsonb, request_key uuid, client_hash text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare existing tw_private.reports; ts timestamptz; new_slug text;
begin
  if request_key is null or client_hash is null or client_hash !~ '^[0-9a-f]{64}$'
    or payload is null then return '"invalid"'::jsonb; end if;

  -- Short transaction, separate from the AI admission lock.
  perform pg_advisory_xact_lock(627614, 62);
  ts := clock_timestamp();
  select * into existing from tw_private.reports where publication_key = request_key;
  if found then
    if existing.snapshot = payload and existing.status = 'published'
      and existing.revoked_at is null and existing.expires_at > ts then
      return jsonb_build_object('slug',existing.slug);
    end if;
    return '"conflict"'::jsonb;
  end if;

  delete from tw_private.publication_events where expires_at <= ts;
  if (select count(*) from tw_private.publication_events) >= 20 or
     (select count(*) from tw_private.publication_events where client_digest = client_hash) >= 3
  then return '"rate"'::jsonb; end if;

  insert into tw_private.reports(snapshot,publication_key,status,created_at,expires_at)
    values(payload,request_key,'published',ts,ts + interval '720 hours') returning slug into new_slug;
  insert into tw_private.publication_events values(request_key,client_hash,ts + interval '60 seconds');
  return jsonb_build_object('slug',new_slug);
end $$;

create function public.tw_shared_report(public_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('snapshot',snapshot,'created',created_at,'expires',expires_at)
  from tw_private.reports where slug = public_slug and status = 'published'
    and revoked_at is null and expires_at > now()
$$;

revoke all on function public.tw_publish_report(jsonb,uuid,text), public.tw_shared_report(text)
  from public, anon, authenticated, service_role;
grant execute on function public.tw_publish_report(jsonb,uuid,text), public.tw_shared_report(text)
  to service_role;
commit;
