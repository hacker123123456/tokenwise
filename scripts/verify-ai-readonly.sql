-- Hosted SQL Editor, owner session. No RPC execution or row identifiers.
begin transaction isolation level repeatable read read only;
set local statement_timeout = '5s';
select cap_micro, blocked, coalesce(d.charged_micro,0) as today_micro,
  least(1000000,cap_micro)-coalesce(d.charged_micro,0) as remaining_micro,
  (select count(*) from tw_private.ai_slots s join tw_private.ai_reservations r
   on r.id=s.ticket where s.expires_at>now() and r.actual_micro is null) as active_slots,
  (select count(*) from tw_private.ai_reservations where actual_micro is null) as unresolved_all_days
from tw_private.ai_control
left join tw_private.ai_days d on d.day=(now() at time zone 'UTC')::date
where singleton;

select p.oid::regprocedure as routine, p.prosecdef, p.proconfig,
  has_function_privilege('anon',p.oid,'execute') as anon_exec,
  has_function_privilege('authenticated',p.oid,'execute') as authenticated_exec,
  has_function_privilege('service_role',p.oid,'execute') as service_exec
from pg_proc p where pronamespace='public'::regnamespace and left(proname,3)='tw_'
order by 1;

select actor, has_schema_privilege(actor,'tw_private','usage') as schema_access,
  count(*) as tables, bool_and(relrowsecurity) as all_rls,
  bool_or(has_table_privilege(actor,c.oid,'select,insert,update,delete,truncate,references,trigger')
    or has_any_column_privilege(actor,c.oid,'select,insert,update,references')) as direct_access
from pg_class c cross join (values ('anon'::name),('authenticated'),('service_role')) roles(actor)
where relnamespace='tw_private'::regnamespace and relkind in ('r','p')
group by actor;
rollback;
