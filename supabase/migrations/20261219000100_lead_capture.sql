begin;

-- Keep the existing FK for report-linked records. Standalone requests require consent.
alter table tw_private.leads
  alter column report_id drop not null,
  add column full_name text check (length(btrim(full_name)) between 1 and 100),
  add column message text check (length(btrim(message)) between 1 and 1000),
  add column contact_consent boolean not null default false,
  add column claim_token uuid,
  add column claimed_at timestamptz,
  add column notification_attempts smallint not null default 0 check (notification_attempts between 0 and 2),
  add constraint standalone_consent check (report_id is not null or
    (contact_consent and full_name is not null and notice_version='review-v1'
     and not marketing_opt_in and spend_band is null and email=lower(btrim(email)))),
  drop constraint leads_delivery_status_check,
  add constraint lead_delivery_state check (delivery_status in
    ('pending','sending','accepted','sent','failed','uncertain','suppressed')),
  add constraint lead_claim_state check ((delivery_status='sending') = (claim_token is not null));
create index lead_identity_time on tw_private.leads(lower(btrim(email)),created_at desc);
create table tw_private.lead_events (
  id uuid primary key default gen_random_uuid(),
  client_digest text not null check (client_digest ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null
);
alter table tw_private.leads enable row level security;
alter table tw_private.lead_events enable row level security;
revoke all on tw_private.leads,tw_private.lead_events from public,anon,authenticated,service_role;

create function public.tw_admit_lead(
  person text, address text, organization text, designation text, note text,
  agreed boolean, client_hash text, notify_owner boolean
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare ts timestamptz; identity_email text := lower(btrim(address)); saved uuid;
begin
  if agreed is not true or person is null or btrim(person)='' or identity_email is null
    or client_hash is null or client_hash !~ '^[a-f0-9]{64}$' then return '"invalid"'::jsonb; end if;
  perform pg_advisory_xact_lock(627614,63);
  ts := clock_timestamp();
  delete from tw_private.lead_events where expires_at <= ts;
  -- Check limits before identity to avoid an email lookup oracle at capacity.
  if (select count(*) from tw_private.lead_events) >= 20 or
     (select count(*) from tw_private.lead_events where client_digest=client_hash) >= 3
    then return '"rate"'::jsonb; end if;
  if exists(select from tw_private.leads where lower(btrim(email))=identity_email
      and created_at > ts-interval '24 hours' and contact_consent and report_id is null)
    then return '"received"'::jsonb; end if;
  insert into tw_private.leads(full_name,email,company,role,message,contact_consent,
    notice_version,acknowledged_at,created_at,delivery_status)
  values(btrim(person),identity_email,nullif(btrim(organization),''),nullif(btrim(designation),''),
    nullif(btrim(note),''),true,'review-v1',ts,ts,case when notify_owner then 'pending' else 'suppressed' end)
  returning id into saved;
  insert into tw_private.lead_events(client_digest,expires_at) values(client_hash,ts+interval '1 hour');
  if notify_owner then return jsonb_build_object('ticket',saved); end if;
  return '"received"'::jsonb;
end $$;

-- No read/list operation. Only one worker can take a pending notification.
create function public.tw_claim_lead(ticket uuid, manual_retry boolean)
returns jsonb language sql security definer set search_path = '' as $$
  update tw_private.leads set delivery_status='sending',claim_token=gen_random_uuid(),
    claimed_at=clock_timestamp(),notification_attempts=notification_attempts+1
  where id=ticket and report_id is null and contact_consent and notice_version='review-v1'
    and created_at > now()-interval '23 hours' and notification_attempts < 2
    and (delivery_status='pending' or (manual_retry and delivery_status='failed'))
  returning jsonb_build_object('claim',claim_token,'email',email,'consent',acknowledged_at)
$$;

create function public.tw_finish_lead(ticket uuid, token uuid, outcome text)
returns boolean language sql security definer set search_path = '' as $$
  with changed as (
    update tw_private.leads set delivery_status=outcome,claim_token=null
    where id=ticket and report_id is null and delivery_status='sending' and claim_token=token
      and outcome in ('accepted','failed','uncertain') returning id
  ) select exists(select from changed)
$$;

revoke all on function public.tw_admit_lead(text,text,text,text,text,boolean,text,boolean),
  public.tw_claim_lead(uuid,boolean),public.tw_finish_lead(uuid,uuid,text)
  from public,anon,authenticated,service_role;
grant execute on function public.tw_admit_lead(text,text,text,text,text,boolean,text,boolean),
  public.tw_claim_lead(uuid,boolean),public.tw_finish_lead(uuid,uuid,text) to service_role;
commit;
