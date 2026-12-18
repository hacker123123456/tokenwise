do $$
declare actor text; f record;
begin
  assert (select count(*) from pg_class where relnamespace='tw_private'::regnamespace and relkind='r' and relrowsecurity) = 6;
  foreach actor in array array['anon','authenticated','service_role'] loop
    assert not has_schema_privilege(actor,'tw_private','usage');
    assert not exists (select from pg_class where relnamespace='tw_private'::regnamespace and relkind='r'
      and has_table_privilege(actor,oid,'select,insert,update,delete,truncate'));
    for f in select oid,prosecdef,proconfig from pg_proc where pronamespace='public'::regnamespace and proname like 'tw_%' loop
      assert f.prosecdef and f.proconfig @> array['search_path=""'];
      assert has_function_privilege(actor,f.oid,'execute') = (actor='service_role');
    end loop;
  end loop;
end $$;

set role service_role;
select public.tw_save_report('{"version":1,"catalogue":"2026-12-15-v1","rows":[{"model":"gpt-6.2-sol","requests":1,"input":"1","output":"1","costs":{"baseline":"10","supported":"9","trial":null}}]}');
reset role;
do $$
declare r tw_private.reports;
begin
  select * into strict r from tw_private.reports;
  assert public.tw_read_report(r.slug) is null;
  update tw_private.reports set status='published';
  assert public.tw_read_report(r.slug) = r.snapshot;
  update tw_private.reports set created_at=now()-interval '2 days', expires_at=now()-interval '1 day';
  assert public.tw_read_report(r.slug) is null;
  update tw_private.reports set expires_at=null, status='revoked', revoked_at=now();
  assert public.tw_read_report(r.slug) is null;
  assert not tw_private.valid_snapshot(jsonb_set(r.snapshot,'{rows,0,email}','"private"'));
  assert not tw_private.valid_snapshot(r.snapshot #- '{rows,0,costs,trial}');
  assert not tw_private.valid_snapshot(jsonb_set(r.snapshot,'{rows,0,costs,supported}','"11"'));
  insert into tw_private.leads(report_id,email,notice_version,acknowledged_at) values(r.id,'test@example.invalid','v1',now());
end $$;
-- Temporarily grant SELECT to isolate RLS from ACLs. Roll back all test grants.
begin;
grant usage on schema tw_private to anon, authenticated;
grant select on tw_private.leads,tw_private.reports to anon, authenticated;
set local role anon;
do $$ begin assert not exists(select from tw_private.leads); assert not exists(select from tw_private.reports); end $$;
set local role authenticated;
do $$ begin assert not exists(select from tw_private.leads); assert not exists(select from tw_private.reports); end $$;
rollback;
