do $$
declare actor text; fn regprocedure := 'public.tw_admit_ai(uuid,text,bigint,bigint)'::regprocedure;
begin
  assert (select relrowsecurity from pg_class where oid='tw_private.ai_slots'::regclass);
  assert (select prosecdef and proconfig @> array['search_path=""'] from pg_proc where oid=fn);
  foreach actor in array array['anon','authenticated','service_role'] loop
    assert not has_table_privilege(actor,'tw_private.ai_slots','select,insert,update,delete,truncate');
    assert not has_function_privilege(actor,'public.tw_reserve(uuid,text,bigint,bigint)','execute');
    assert has_function_privilege(actor,fn,'execute')=(actor='service_role');
  end loop;
end $$;
-- Verify a settlement after rollover reconciles the reservation day only.
begin;
do $$
declare k uuid := gen_random_uuid(); today date := (now() at time zone 'UTC')::date;
begin
  insert into tw_private.ai_days values(today-1,200),(today,400);
  insert into tw_private.ai_reservations(id,day,held_micro) values(k,today-1,200);
  assert public.tw_settle(k,30)='settled';
  assert (select charged_micro from tw_private.ai_days where day=today-1)=30;
  assert (select charged_micro from tw_private.ai_days where day=today)=400;
end $$;
rollback;
