#!/usr/bin/env bash
# Prueba el SQL (RLS + funciones transaccionales) en un Postgres común.
# - Con DATABASE_URL: usa esa base (VACÍA y descartable).
# - Sin DATABASE_URL: levanta un clúster temporal (necesita los binarios de PostgreSQL 15+).
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd ../.. && pwd)"
CLEANUP=""
if [ -z "${DATABASE_URL:-}" ]; then
  PGBIN="$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)"
  DIR="$(mktemp -d)"; chmod 755 "$DIR"
  RUNAS=""; [ "$(id -u)" = 0 ] && { chown postgres "$DIR"; RUNAS="su postgres -c"; }
  run() { if [ -n "$RUNAS" ]; then $RUNAS "$*"; else bash -c "$*"; fi; }
  run "$PGBIN/initdb -D $DIR/data -A trust >/dev/null"
  run "$PGBIN/pg_ctl -D $DIR/data -o '-p 55432 -k $DIR' -l $DIR/log -w start >/dev/null"
  export DATABASE_URL="postgresql://postgres@127.0.0.1:55432/postgres"
  CLEANUP="run \"$PGBIN/pg_ctl -D $DIR/data -m immediate stop >/dev/null\"; rm -rf $DIR"
  trap "$CLEANUP" EXIT
fi
P="psql $DATABASE_URL -v ON_ERROR_STOP=1 -q"
$P -f 00_shim.sql
for f in "$ROOT"/supabase/migrations/*.sql; do $P -f "$f"; done
$P -f 10_flows.sql 2>&1 | grep -E '^(NOTICE:  ok|==|ERROR|CONTEXT|DETAIL|TODAS|psql:)' | sed -e 's/^NOTICE:  //' -e 's/^psql:[^ ]* //'
[ "${PIPESTATUS[0]}" = 0 ] || { echo "FALLARON LAS PRUEBAS"; exit 1; }

echo "== Concurrencia: dos suman a la vez a la misma clienta"
$P -c "insert into auth.users (id,email,email_confirmed_at,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000ad','admin2@estudio.test',now(),'{\"full_name\":\"Admin\"}'),
 ('00000000-0000-0000-0000-0000000000b1','conc@test.com',now(),'{\"full_name\":\"Clienta Concurrente\"}');
 update public.profiles set role='admin' where id='00000000-0000-0000-0000-0000000000ad';"
SUMAR="set request.jwt.claims='{\"sub\":\"00000000-0000-0000-0000-0000000000ad\"}'; set role authenticated; select public.sumar_visita('00000000-0000-0000-0000-0000000000b1');"
for i in 1 2 3 4; do ( $P -c "$SUMAR" >/dev/null 2>"/tmp/conc_$i.err" && echo ok >"/tmp/conc_$i.res" || echo fail >"/tmp/conc_$i.res" ) & done
wait
OK=$(cat /tmp/conc_*.res | grep -c ok || true)
N=$($P -t -A -c "select count(*) from public.visits where profile_id='00000000-0000-0000-0000-0000000000b1' and voided_at is null")
echo "intentos exitosos: $OK · visitas guardadas: $N (esperado: 1 y 1)"
grep -h MISMO_DIA /tmp/conc_*.err | head -1 || true
rm -f /tmp/conc_*.res /tmp/conc_*.err
[ "$OK" = 1 ] && [ "$N" = 1 ] && echo "CONCURRENCIA OK" || { echo "FALLÓ LA CONCURRENCIA"; exit 1; }
