do $$
declare actor text; fn regprocedure; receipt jsonb; ticket uuid; c jsonb;
begin
  foreach actor in array array['anon','authenticated','service_role'] loop
    assert not has_schema_privilege(actor,'tw_private','usage');
    assert not exists(select from pg_class where relnamespace='tw_private'::regnamespace and relkind='r'
      and (not relrowsecurity or has_table_privilege(actor,oid,'select,insert,update,delete,truncate')));
    foreach fn in array array['public.tw_admit_lead(text,text,text,text,text,boolean,text,boolean)'::regprocedure,
      'public.tw_claim_lead(uuid,boolean)'::regprocedure,'public.tw_finish_lead(uuid,uuid,text)'::regprocedure] loop
      assert has_function_privilege(actor,fn,'execute')=(actor='service_role');
      assert (select prosecdef and proconfig @> array['search_path=""'] from pg_proc where oid=fn);
    end loop;
  end loop;
  assert public.tw_admit_lead('Test','test@example.invalid',null,null,null,false,repeat('a',64),true)='"invalid"';
  receipt := public.tw_admit_lead('Test',' TEST@example.invalid ','Demo','Engineer','Hello',true,repeat('a',64),true);
  ticket := (receipt->>'ticket')::uuid;
  assert exists(select from tw_private.leads where id=ticket and contact_consent and not marketing_opt_in
    and acknowledged_at=created_at and notice_version='review-v1' and full_name='Test'
    and email='test@example.invalid' and report_id is null and delivery_status='pending');
  assert public.tw_admit_lead('Other','test@example.invalid',null,null,null,true,repeat('b',64),true)='"received"';
  assert (select count(*) from tw_private.lead_events)=1;
  c := public.tw_claim_lead(ticket,false);
  assert c - array['email','claim','consent']='{}';
  assert public.tw_claim_lead(ticket,true) is null;
  assert not public.tw_finish_lead(ticket,gen_random_uuid(),'accepted');
  assert public.tw_finish_lead(ticket,(c->>'claim')::uuid,'failed');
  assert public.tw_claim_lead(ticket,false) is null;
  c := public.tw_claim_lead(ticket,true);
  assert public.tw_finish_lead(ticket,(c->>'claim')::uuid,'uncertain');
  assert public.tw_claim_lead(ticket,true) is null;
  update tw_private.leads set created_at=now()-interval '25 hours' where id=ticket;
  assert public.tw_admit_lead('Test','test@example.invalid',null,null,null,true,repeat('b',64),false)='"received"';
  assert exists(select from tw_private.leads where contact_consent and delivery_status='suppressed'
    and public.tw_claim_lead(id,true) is null);
  assert (select count(*) from tw_private.lead_events)=2;
  update tw_private.lead_events set expires_at=now()-interval '1 second';
end $$;
begin;
grant usage on schema tw_private to anon,authenticated;
grant select on tw_private.leads,tw_private.lead_events to anon,authenticated;
set local role anon;
do $$ begin assert not exists(select from tw_private.leads); assert not exists(select from tw_private.lead_events); end $$;
set local role authenticated;
do $$ begin assert not exists(select from tw_private.leads); assert not exists(select from tw_private.lead_events); end $$;
rollback;
