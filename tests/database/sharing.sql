do $$
declare actor text; routine text; payload jsonb; k uuid := gen_random_uuid(); s text; doc jsonb;
begin
  assert (select relrowsecurity from pg_class where oid='tw_private.publication_events'::regclass);
  foreach actor in array array['anon','authenticated','service_role'] loop
    assert not has_table_privilege(actor,'tw_private.publication_events','select,insert,update,delete,truncate');
    foreach routine in array array['public.tw_publish_report(jsonb,uuid,text)','public.tw_shared_report(text)'] loop
      assert has_function_privilege(actor,routine,'execute') = (actor='service_role');
      assert (select prosecdef and proconfig @> array['search_path=""'] from pg_proc where oid=routine::regprocedure);
    end loop;
  end loop;

  select snapshot into strict payload from tw_private.reports;
  s := public.tw_save_report(payload)->>'slug';
  assert public.tw_shared_report(s) is null;
  begin
    perform public.tw_publish_report(payload || '{"email":"private"}',k,repeat('a',64));
    raise exception 'private payload accepted';
  exception when check_violation then null; end;
  assert not exists(select from tw_private.publication_events);
  s := public.tw_publish_report(payload,k,repeat('a',64))->>'slug';
  assert s ~ '^[a-f0-9]{64}$';
  doc := public.tw_shared_report(s);
  assert doc->'snapshot' = payload and doc - array['snapshot','created','expires'] = '{}';
  assert (doc->>'expires')::timestamptz - (doc->>'created')::timestamptz = interval '720 hours';
  assert public.tw_publish_report(payload,k,repeat('a',64))->>'slug' = s;
  assert public.tw_publish_report(jsonb_set(payload,'{rows,0,requests}','2'),k,repeat('a',64)) = '"conflict"';
  begin
    update tw_private.reports set snapshot=jsonb_set(payload,'{rows,0,requests}','2') where slug=s;
    raise exception 'mutation allowed';
  exception when raise_exception then
    if sqlerrm <> 'immutable report' then raise; end if;
  end;
  update tw_private.reports set status='revoked',revoked_at=clock_timestamp() where slug=s;
  assert public.tw_shared_report(s) is null;
  assert public.tw_publish_report(payload,k,repeat('a',64)) = '"conflict"';
  insert into tw_private.reports(snapshot,status,created_at,expires_at)
    values(payload,'published',now()-interval '2 days',now()-interval '1 day') returning slug into s;
  assert public.tw_shared_report(s) is null;
  assert (select count(*) from tw_private.publication_events) = 1;
  update tw_private.publication_events set expires_at=now()-interval '1 second';
end $$;
