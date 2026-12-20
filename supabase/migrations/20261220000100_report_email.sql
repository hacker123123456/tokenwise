begin;

alter table tw_private.leads
  add column purpose text not null default 'review',
  add column model_preferences text[],
  drop constraint standalone_consent,
  add constraint purpose_consent check (
    (purpose='review' and report_id is not null) or
    (email=lower(btrim(email)) and (
      (purpose in ('review','consultation') and report_id is null and contact_consent
        and full_name is not null and notice_version='review-v1' and not marketing_opt_in) or
      (purpose='alerts' and report_id is null and not contact_consent and marketing_opt_in
        and notice_version='alerts-v1' and coalesce(cardinality(model_preferences),0) between 1 and 20) or
      (purpose='report' and report_id is not null and not contact_consent and not marketing_opt_in
        and notice_version='report-v1')
    ))
  );

-- Replace the old signature with compatible defaults for existing review callers.
drop function public.tw_admit_lead(text,text,text,text,text,boolean,text,boolean);
create function public.tw_admit_lead(
  person text, address text, organization text, designation text, note text,
  agreed boolean, client_hash text, notify_owner boolean,
  intent text default 'review', band text default null, models text[] default null,
  payload jsonb default null, publication uuid default null, share_hash text default null,
  send_report boolean default false
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  ts timestamptz;
  recipient text := lower(btrim(address));
  saved uuid;
  report uuid;
  published jsonb;
  contact boolean := intent in ('review','consultation');
  state text := 'suppressed';
  token uuid;
  duplicate boolean := false;
begin
  if agreed is not true or recipient is null or intent is null
    or intent not in ('review','consultation','report','alerts')
    or (contact and coalesce(btrim(person),'')='')
    or (intent='alerts' and coalesce(cardinality(models),0) not between 1 and 20)
    or (band is not null and band not in ('under-50','50-499','500-999','1000-4999','5000+'))
    or client_hash is null or client_hash !~ '^[a-f0-9]{64}$' then return '"invalid"'; end if;

  perform pg_advisory_xact_lock(627614,63);
  ts := clock_timestamp();
  delete from tw_private.lead_events where expires_at <= ts;
  if (select count(*) from tw_private.lead_events) >= 20 or
     (select count(*) from tw_private.lead_events where client_digest=client_hash) >= 3
    then return '"rate"'; end if;

  if intent='report' then
    -- Publication and the single send claim commit together before any external call.
    published := public.tw_publish_report(payload,publication,share_hash);
    if published->>'slug' is null then return published; end if;
    select id into strict report from tw_private.reports where slug=published->>'slug';
    if exists(select from tw_private.leads where report_id=report and email=recipient)
      then return published || '{"status":"duplicate"}'::jsonb; end if;
    select exists(select from tw_private.leads l join tw_private.reports r on r.id=l.report_id
      where l.email=recipient and l.purpose='report' and l.created_at > ts-interval '24 hours'
        and r.snapshot=payload and l.delivery_status <> 'suppressed') into duplicate;
    if send_report and not duplicate then
      state := 'sending';
      token := gen_random_uuid();
    end if;
  elsif exists(select from tw_private.leads where email=recipient and purpose=intent
      and report_id is null and created_at > ts-interval '24 hours'
      and (contact or model_preferences=models)) then
    return '"received"';
  elsif contact and notify_owner then
    state := 'pending';
  end if;

  insert into tw_private.leads(full_name,email,company,role,message,contact_consent,
    purpose,spend_band,marketing_opt_in,model_preferences,report_id,
    notice_version,acknowledged_at,created_at,delivery_status,claim_token,claimed_at,notification_attempts)
  values(nullif(btrim(person),''),recipient,nullif(btrim(organization),''),nullif(btrim(designation),''),
    nullif(btrim(note),''),contact,intent,band,intent='alerts',case when intent='alerts' then models end,report,
    case when contact then 'review-v1' else intent||'-v1' end,ts,ts,state,token,
    case when token is not null then ts end,case when token is null then 0 else 1 end)
  returning id into saved;
  insert into tw_private.lead_events(client_digest,expires_at) values(client_hash,ts+interval '1 hour');
  if token is not null then return published || jsonb_build_object('ticket',saved,'token',token); end if;
  if intent='report' then return published || jsonb_build_object('status',case when duplicate then 'duplicate' else state end); end if;
  if state='pending' then return jsonb_build_object('ticket',saved); end if;
  return '"received"';
end $$;

create or replace function public.tw_finish_lead(ticket uuid, token uuid, outcome text)
returns boolean language sql security definer set search_path = '' as $$
  with changed as (
    update tw_private.leads set delivery_status=outcome,claim_token=null
    where id=ticket and delivery_status='sending' and claim_token=token
      and outcome in ('accepted','failed','uncertain') returning id
  ) select exists(select from changed)
$$;
revoke all on function public.tw_admit_lead(text,text,text,text,text,boolean,text,boolean,text,text,text[],jsonb,uuid,text,boolean)
  from public,anon,authenticated,service_role;
grant execute on function public.tw_admit_lead(text,text,text,text,text,boolean,text,boolean,text,text,text[],jsonb,uuid,text,boolean)
  to service_role;
commit;
