#!/usr/bin/env bash
# Run from repository root. Isolated, socket-only cluster with no hosted connection.
set -euo pipefail
umask 077
tmp=$(mktemp -d /tmp/tokenwise.XXXXXXXX)
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGOPTIONS PGPASSWORD
initdb -D "$tmp/data" -U tw_owner -A trust --no-locale -E UTF8 > /dev/null
pg_ctl -D "$tmp/data" -l "$tmp/server.log" -o "-k $tmp -c listen_addresses='' " -w start
trap 'pg_ctl -D "$tmp/data" -m fast -w stop && rm -rf -- "$tmp"' EXIT
sql() { psql -X -h "$tmp" -U tw_owner -d postgres -qAt -v ON_ERROR_STOP=1 "$@"; }
sql -c "create role anon; create role authenticated; create role service_role bypassrls;"
sql -f supabase/migrations/20261218000100_foundation.sql
sql -f tests/database/permissions.sql
run() { sql -c "set role service_role; $1"; }
race() {
  local i
  for i in {1..24}; do
    run "$1" > "$tmp/result$i" &
  done
  wait
  cat "$tmp"/result* | sort | uniq -c
}
race "select tw_reserve(gen_random_uuid(),repeat('a',64),300000,5000000)"
test "$(grep -hx reserved "$tmp"/result* | wc -l | tr -d ' ')" = 3
test "$(sql -c 'select charged_micro from tw_private.ai_days')" = 900000
id=$(sql -c 'select id from tw_private.ai_reservations limit 1')
test "$(run "select tw_reserve('$id',repeat('a',64),300000,5000000)")" = duplicate
test "$(run "select tw_settle('$id',null)")" = held
test "$(sql -c 'select charged_micro from tw_private.ai_days')" = 900000
race "select tw_settle('$id',100000)"
test "$(grep -hx settled "$tmp"/result* | wc -l | tr -d ' ')" = 1
test "$(sql -c 'select charged_micro from tw_private.ai_days')" = 700000
test "$(run "select tw_settle('$id',0)")" = conflict
race "select tw_reserve(gen_random_uuid(),repeat('a',64),1,1000000)"
test "$(sql -c 'select count(*) from tw_private.ai_events')" = 5
race "select tw_reserve(gen_random_uuid(),replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''),1,1000000)"
test "$(sql -c 'select count(*) from tw_private.ai_events')" = 20
sql -c "update tw_private.ai_events set expires_at = now() - interval '1 second'"
test "$(run "select tw_reserve(gen_random_uuid(),repeat('a',64),1,1000000)")" = reserved
test "$(sql -c 'select count(*) from tw_private.ai_events')" = 1
id=$(sql -c 'select reservation_id from tw_private.ai_events')
test "$(run "select tw_settle('$id',2)")" = blocked
test "$(run "select tw_reserve(gen_random_uuid(),repeat('a',64),1,1000000)")" = budget
echo "PASS permissions, snapshots, publication, concurrent holds, settlement, rolling limits and circuit breaker"

sql -f supabase/migrations/20261218000200_report_sharing.sql
sql -f tests/database/sharing.sql
payload=$(sql -c 'select snapshot from tw_private.reports limit 1')
ticket=$(sql -c 'select gen_random_uuid()')
race "select tw_publish_report('$payload','$ticket',repeat('a',64)) ? 'slug'"
test "$(grep -hx t "$tmp"/result* | wc -l | tr -d ' ')" = 24
test "$(sql -c 'select count(*) from tw_private.publication_events')" = 1
race "select tw_publish_report('$payload',gen_random_uuid(),repeat('a',64)) = '\"rate\"'"
test "$(grep -hx t "$tmp"/result* | wc -l | tr -d ' ')" = 22
race "select tw_publish_report('$payload',gen_random_uuid(),md5(gen_random_uuid()::text)||md5(gen_random_uuid()::text)) = '\"rate\"'"
test "$(grep -hx t "$tmp"/result* | wc -l | tr -d ' ')" = 7
test "$(sql -c "select count(distinct slug) from tw_private.reports where status='published' and expires_at>now()")" = 20
echo "PASS sharing permissions, immutable publication, visibility, replay and concurrency"

sql -f supabase/migrations/20261219000100_lead_capture.sql
sql -f tests/database/leads.sql
race "select tw_admit_lead('Race','race@example.invalid',null,null,null,true,repeat('a',64),true) ? 'ticket'"
test "$(grep -hx t "$tmp"/result* | wc -l | tr -d ' ')" = 1
test "$(sql -c "select count(*) from tw_private.leads where email='race@example.invalid'")" = 1
ticket=$(sql -c "select id from tw_private.leads where email='race@example.invalid'")
race "select tw_claim_lead('$ticket',false) is not null"
test "$(grep -hx t "$tmp"/result* | wc -l | tr -d ' ')" = 1
claim=$(sql -c "select claim_token from tw_private.leads where id='$ticket'")
test "$(run "select tw_finish_lead('$ticket','$claim','accepted')")" = t
test "$(run "select tw_claim_lead('$ticket',true) is null")" = t
race "select tw_admit_lead('Client',gen_random_uuid()::text||'@example.invalid',null,null,null,true,repeat('a',64),false) = '\"rate\"'"
test "$(grep -hx t "$tmp"/result* | wc -l | tr -d ' ')" = 22
test "$(sql -c 'select count(*) from tw_private.lead_events')" = 3
race "select tw_admit_lead('Global',gen_random_uuid()::text||'@example.invalid',null,null,null,true,md5(gen_random_uuid()::text)||md5(gen_random_uuid()::text),false) = '\"rate\"'"
test "$(grep -hx t "$tmp"/result* | wc -l | tr -d ' ')" = 7
test "$(sql -c 'select count(*) from tw_private.lead_events')" = 20
echo "PASS private leads, consent, duplicate window, notification claims, retry and concurrent limits"

# Reset synthetic accounting only in this script's disposable socket-only cluster.
sql -c 'truncate tw_private.ai_events,tw_private.ai_reservations,tw_private.ai_days;
  update tw_private.ai_control set blocked=false,cap_micro=5000000'
sql -f supabase/migrations/20261219000200_ai_admission.sql
sql -f tests/database/admission.sql
race "select tw_admit_ai(gen_random_uuid(),repeat('a',64),25396,1000000)"
test "$(grep -hx reserved "$tmp"/result* | wc -l | tr -d ' ')" = 1
test "$(grep -hx busy "$tmp"/result* | wc -l | tr -d ' ')" = 23
race "select tw_admit_ai(gen_random_uuid(),md5(gen_random_uuid()::text)||md5(gen_random_uuid()::text),25396,1000000)"
test "$(grep -hx reserved "$tmp"/result* | wc -l | tr -d ' ')" = 2
test "$(grep -hx busy "$tmp"/result* | wc -l | tr -d ' ')" = 22
test "$(sql -c 'select charged_micro from tw_private.ai_days')" = 76188
ticket=$(sql -c "select ticket from tw_private.ai_slots where client_digest=repeat('a',64)")
test "$(run "select tw_admit_ai('$ticket',repeat('a',64),25396,1000000)")" = duplicate
race "select tw_settle('$ticket',205)"
test "$(grep -hx settled "$tmp"/result* | wc -l | tr -d ' ')" = 1
test "$(grep -hx duplicate "$tmp"/result* | wc -l | tr -d ' ')" = 23
test "$(run "select tw_admit_ai(gen_random_uuid(),repeat('a',64),25396,1000000)")" = reserved
sql -c "update tw_private.ai_slots set expires_at=now()-interval '1 second'"
test "$(run "select tw_admit_ai(gen_random_uuid(),repeat('a',64),25396,1000000)")" = reserved
test "$(sql -c 'select charged_micro from tw_private.ai_days')" = 101789
test "$(run "select tw_admit_ai(gen_random_uuid(),repeat('d',64),900000,5000000)")" = budget
test "$(sql -c 'select count(*) from tw_private.ai_slots')" = 1
echo "PASS durable admission races, replay, lease expiry without refunds, dollar ceiling"

# Leave exactly one production hold available with all slots reclaimable. Even an
# oversized caller budget must lose to the admission RPC's dollar ceiling.
test "$(run "select tw_admit_ai(gen_random_uuid(),repeat('e',64),872815,5000000)")" = reserved
sql -c "update tw_private.ai_slots set expires_at=now()-interval '1 second'"
race "select tw_admit_ai(gen_random_uuid(),md5(gen_random_uuid()::text)||md5(gen_random_uuid()::text),25396,5000000)"
test "$(grep -hx reserved "$tmp"/result* | wc -l | tr -d ' ')" = 1
test "$(grep -hx budget "$tmp"/result* | wc -l | tr -d ' ')" = 23
test "$(sql -c 'select charged_micro from tw_private.ai_days')" = 1000000
echo "PASS concurrent final hold at the durable dollar ceiling"
sql -f scripts/verify-ai-readonly.sql

sql -f supabase/migrations/20261220000100_report_email.sql
sql -c 'truncate tw_private.lead_events,tw_private.publication_events'
sql -f tests/database/conversions.sql
payload=$(sql -c "select snapshot from tw_private.reports limit 1")
key=$(sql -c "select gen_random_uuid()")
race "select tw_admit_lead(null,'race@example.invalid',null,null,null,true,repeat('5',64),false,'report',null,null,'$payload','$key',repeat('6',64),true) ? 'token'"
test "$(grep -hx t "$tmp"/result* | wc -l | tr -d ' ')" = 1
test "$(grep -hx f "$tmp"/result* | wc -l | tr -d ' ')" = 23
echo "PASS conversion consent, alert preferences, privacy and concurrent report email claims"
