do $$
declare
  digest text := repeat('c',64);
  payload jsonb;
  reply jsonb;
  retry jsonb;
  key uuid := gen_random_uuid();
  routine regprocedure := 'public.tw_admit_lead(text,text,text,text,text,boolean,text,boolean,text,text,text[],jsonb,uuid,text,boolean)';
begin
  assert not has_function_privilege('anon',routine,'execute');
  assert not has_function_privilege('authenticated',routine,'execute');
  assert has_function_privilege('service_role',routine,'execute');
  assert tw_admit_lead(null,'a@example.invalid',null,null,null,false,digest,false,'alerts',null,array['model'])='"invalid"';
  assert tw_admit_lead(null,'a@example.invalid',null,null,null,true,digest,true,'alerts','50-499',array['model'])='"received"';
  assert (select marketing_opt_in and not contact_consent and model_preferences=array['model']
    and delivery_status='suppressed' and spend_band='50-499' and report_id is null
    from tw_private.leads where purpose='alerts');
  reply := tw_admit_lead('Person','a@example.invalid',null,null,null,true,digest,true,'consultation','5000+');
  assert tw_claim_lead((reply->>'ticket')::uuid,false) is not null;
  select snapshot into payload from tw_private.reports limit 1;
  reply := tw_admit_lead(null,'a@example.invalid','Sensitive','Founder',null,true,digest,true,'report',null,null,payload,key,digest,true);
  assert reply ? 'token' and reply ? 'slug';
  assert tw_shared_report(reply->>'slug')->'snapshot'=payload;
  assert tw_shared_report(reply->>'slug')::text !~ 'Sensitive|Founder|example.invalid';
  assert tw_claim_lead((reply->>'ticket')::uuid,true) is null;
  assert not tw_finish_lead((reply->>'ticket')::uuid,gen_random_uuid(),'accepted');
  assert tw_finish_lead((reply->>'ticket')::uuid,(reply->>'token')::uuid,'accepted');
  assert tw_admit_lead(null,'b@example.invalid',null,null,null,true,digest,false,'report',null,null,payload,gen_random_uuid(),digest,true)='"rate"';
  digest := repeat('d',64);
  retry := tw_admit_lead(null,'a@example.invalid',null,null,null,true,digest,false,'report',null,null,payload,key,digest,true);
  assert retry->>'status'='duplicate' and retry->>'slug'=reply->>'slug' and not retry ? 'token';
  retry := tw_admit_lead(null,'a@example.invalid',null,null,null,true,digest,false,'report',null,null,payload,gen_random_uuid(),digest,true);
  assert retry->>'status'='duplicate' and not retry ? 'token';
  retry := tw_admit_lead(null,'b@example.invalid',null,null,null,true,digest,false,'report',null,null,payload,gen_random_uuid(),digest,false);
  assert retry->>'status'='suppressed' and not retry ? 'token';
end $$;
-- Separate the concurrency fixture from the fixed-window assertions above.
truncate tw_private.publication_events,tw_private.lead_events;
