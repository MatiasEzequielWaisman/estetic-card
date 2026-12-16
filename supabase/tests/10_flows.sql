\set ON_ERROR_STOP on
begin;

create schema t;
create function t.as_user(uid uuid) returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;
create function t.as_anon() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
end $$;
create function t.as_root() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end $$;
create function t.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FALLÓ: %', msg; end if;
  raise notice 'ok  - %', msg;
end $$;
-- Ejecuta sql y exige que falle con un mensaje/sqlstate que contenga lo esperado.
create function t.throws(sql text, expected text, msg text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    if sqlerrm like '%' || expected || '%' or sqlstate = expected then
      raise notice 'ok  - % (%)', msg, sqlerrm;
      return;
    end if;
    raise exception 'FALLÓ: % — error inesperado: % [%]', msg, sqlerrm, sqlstate;
  end;
  raise exception 'FALLÓ: % — no dio error', msg;
end $$;
create function t.user(uid uuid, mail text, meta jsonb default '{}') returns void language sql as $$
  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values (uid, mail, now(), meta);
$$;
-- Suma una visita como admin y la "viaja" N días al pasado (para simular visitas en días distintos).
create function t.sum_back(p uuid, days int) returns void language plpgsql as $$
declare vid uuid;
begin
  perform t.as_user('00000000-0000-0000-0000-0000000000ad');
  vid := (public.sumar_visita(p) ->> 'visit_id')::uuid;
  perform t.as_root();
  update public.visits set visited_on = public.studio_today() - days where id = vid;
end $$;

grant usage on schema t to public;
grant execute on all functions in schema t to public;

-- ===== Datos base =====
select t.user('00000000-0000-0000-0000-0000000000ad', 'admin@estudio.test', '{"full_name":"Admin Estudio"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000ad';

select t.user('00000000-0000-0000-0000-00000000000a', 'ana@test.com',
  '{"full_name":"Ana Pérez","phone":"5491155550001","accepts_promos":"true","accepted_terms":"true","role":"admin"}'::jsonb);
select t.user('00000000-0000-0000-0000-00000000000b', 'bea@test.com', '{"full_name":"Bea Gómez","phone":"5491155550002","accepts_promos":"true","accepted_terms":"true"}'::jsonb);
select t.user('00000000-0000-0000-0000-00000000000c', 'cami@test.com', '{"full_name":"Cami Ruiz","phone":"5491155550003","accepts_promos":"false","accepted_terms":"true"}'::jsonb);

\echo '== 1. Perfiles y tarjetas'
select t.ok((select role from public.profiles where id = '00000000-0000-0000-0000-00000000000a') = 'clienta',
  'el rol viene siempre como clienta aunque los metadatos digan admin');
select t.ok((select count(*) from public.cards where status = 'activa' and visits_count = 0) = 4, 'cada perfil abre su tarjeta en 0/6');
select t.ok((select length(qr_token) from public.profiles limit 1) = 32, 'el token del QR es aleatorio de 32 caracteres');
select t.ok((select qr_token ~ '^[0-9a-f]{32}$' and qr_token not like '%5491%' from public.profiles where full_name = 'Ana Pérez'), 'el token no contiene el teléfono');
select t.ok((select length(referral_code) from public.profiles where full_name = 'Ana Pérez') = 8, 'código de recomendación de 8 caracteres');
select t.throws($$select t.user(gen_random_uuid(), 'otra@test.com', '{"full_name":"Otra","phone":"5491155550001"}')$$, 'profiles_phone_key', 'teléfono repetido rechazado');
select t.throws($$select t.user(gen_random_uuid(), 'ANA@test.com', '{"full_name":"Otra Ana"}')$$, 'profiles_email_key', 'email repetido rechazado (sin importar mayúsculas)');

\echo '== 2. Una clienta intenta ver datos de otra'
select t.as_user('00000000-0000-0000-0000-00000000000a');
select t.ok((select count(*) from public.profiles) = 1, 'Ana solo ve su propio perfil');
select t.ok((select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000b') = 0, 'Ana no ve el perfil de Bea');
select t.ok((select count(*) from public.profiles where phone = '5491155550002' or email = 'bea@test.com') = 0, 'Ana no encuentra a Bea por teléfono ni email');
select t.ok((select count(*) from public.profiles where qr_token = (select qr_token from public.profiles) and id <> auth.uid()) = 0, 'sin acceso a otros tokens');
select t.ok((select count(*) from public.cards) = 1, 'Ana solo ve su tarjeta');
select t.ok((select count(*) from public.v_clientas) = 1, 'la vista de clientas respeta RLS');
select t.ok((select count(*) from public.client_notes) = 0, 'Ana no lee notas de la administradora');
select t.ok((select count(*) from public.audit_log) = 0, 'Ana no lee la auditoría');
select t.ok((select count(*) from public.reminders) = 0, 'Ana no lee los recordatorios');
select t.throws($$select public.sumar_visita('00000000-0000-0000-0000-00000000000a')$$, 'NO_AUTORIZADA', 'Ana no puede sumarse visitas');
select t.throws($$select public.canjear_premio('00000000-0000-0000-0000-00000000000a')$$, 'NO_AUTORIZADA', 'Ana no puede canjear premios');
select t.throws($$select public.clientas_para_recordar()$$, 'NO_AUTORIZADA', 'Ana no ve la lista de recordatorios');
select t.throws($$insert into public.visits (card_id, profile_id, visited_on) select id, profile_id, current_date from public.cards$$, '42501', 'Ana no inserta visitas directo');
select t.throws($$update public.cards set visits_count = 5$$, '42501', 'Ana no edita su tarjeta');
select t.throws($$update public.profiles set role = 'admin'$$, '42501', 'Ana no se hace administradora');
select t.throws($$update public.profiles set qr_token = 'x'$$, '42501', 'Ana no cambia su token');
update public.studio_settings set name = 'hack';
select t.ok((select name from public.studio_settings) <> 'hack', 'Ana no edita la configuración (RLS)');
update public.profiles set full_name = 'Ana P.' where id = '00000000-0000-0000-0000-00000000000b';
select t.ok((select count(*) from public.profiles) = 1, 'actualizar el perfil de otra no afecta a nadie (0 filas)');
update public.profiles set full_name = 'Ana Pérez', birthday = '1990-05-04' where id = '00000000-0000-0000-0000-00000000000a';
select t.ok((select birthday from public.profiles) = date '1990-05-04', 'Ana sí edita sus propios datos');
select t.ok((select count(*) from public.studio_settings) = 1, 'la configuración es legible');
select t.as_anon();
select t.throws('select * from public.profiles', '42501', 'sin sesión no se lee nada de profiles');
select t.ok((select count(*) from public.studio_settings) = 1, 'sin sesión sí se lee la configuración pública');
select t.throws('select * from public.cards', '42501', 'sin sesión no se leen tarjetas');

\echo '== 3. Sumar dos veces el mismo día'
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select t.ok((public.sumar_visita('00000000-0000-0000-0000-00000000000a') -> 'card' ->> 'visits_count')::int = 1, 'primera suma: 1/6');
select t.throws($$select public.sumar_visita('00000000-0000-0000-0000-00000000000a')$$, 'MISMO_DIA', 'la segunda suma el mismo día se bloquea');
select t.ok((select visits_count from public.cards where profile_id = '00000000-0000-0000-0000-00000000000a' and status <> 'canjeada') = 1, 'el bloqueo no sumó nada');
select t.ok((public.sumar_visita('00000000-0000-0000-0000-00000000000a', true) -> 'card' ->> 'visits_count')::int = 2, 'con confirmación explícita sí suma: 2/6');
select t.ok((select count(*) from public.visits where same_day_override) = 1, 'la visita forzada queda marcada');
select t.as_root();
select t.throws($$insert into public.visits (card_id, profile_id, visited_on) select id, profile_id, public.studio_today() from public.cards where profile_id = '00000000-0000-0000-0000-00000000000a' and status = 'activa'$$,
  'visits_one_per_day', 'la base también impide duplicar el día aunque se salte la función');

\echo '== 4. Llegar a 6/6 y canjear'
select t.sum_back('00000000-0000-0000-0000-00000000000b', 40);
select t.sum_back('00000000-0000-0000-0000-00000000000b', 30);
select t.sum_back('00000000-0000-0000-0000-00000000000b', 20);
select t.sum_back('00000000-0000-0000-0000-00000000000b', 10);
select t.ok((select visits_count || '/' || visits_required || ' ' || status from public.cards where profile_id = '00000000-0000-0000-0000-00000000000b' and status <> 'canjeada') = '4/6 activa', 'Bea: 4/6 activa');
select t.ok((select count(*) from public.rewards where profile_id = '00000000-0000-0000-0000-00000000000b') = 0, 'todavía sin premio');
-- amiga de Bea se registra ANTES de que Bea complete su tarjeta (caso en_espera)
select t.user('00000000-0000-0000-0000-0000000000f1', 'gabi@test.com',
  jsonb_build_object('full_name','Gabi Sosa','phone','5491155550010','ref',(select referral_code from public.profiles where id = '00000000-0000-0000-0000-00000000000b')));
select t.sum_back('00000000-0000-0000-0000-00000000000b', 5);
select t.ok((select visits_count || '/' || visits_required || ' ' || status from public.cards where profile_id = '00000000-0000-0000-0000-00000000000b' and status <> 'canjeada') = '5/6 completa', 'Bea: 5 pagas = tarjeta completa (6.º gratis)');
select t.ok((select status from public.rewards where profile_id = '00000000-0000-0000-0000-00000000000b') = 'disponible', 'premio disponible');
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select t.throws($$select public.sumar_visita('00000000-0000-0000-0000-00000000000b')$$, 'PREMIO_PENDIENTE', 'con premio pendiente no se suma otra visita normal');
select t.as_user('00000000-0000-0000-0000-00000000000b');
select t.ok((select count(*) from public.rewards where status = 'disponible') = 1, 'Bea ve su premio por canjear');

\echo '== 5. Recomendar a una amiga'
select t.as_root();
select t.ok((select status from public.referrals where referred_id = '00000000-0000-0000-0000-0000000000f1') = 'pendiente', 'Gabi quedó vinculada a Bea como pendiente');
select t.user('00000000-0000-0000-0000-0000000000e1', 'eli@test.com',
  jsonb_build_object('full_name','Eli Díaz','phone','5491155550020','ref',(select referral_code from public.profiles where id = '00000000-0000-0000-0000-00000000000a')));
select t.ok((select status from public.referrals where referred_id = '00000000-0000-0000-0000-0000000000e1') = 'pendiente', 'Eli quedó vinculada a Ana como pendiente');
select t.as_user('00000000-0000-0000-0000-00000000000a');
select t.ok((select status from public.mis_recomendaciones() where first_name = 'Eli') = 'pendiente', 'Ana ve a Eli como pendiente');
select t.ok((select count(*) from public.profiles where full_name like 'Eli%') = 0, 'Ana no puede leer el perfil de Eli');
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select public.sumar_visita('00000000-0000-0000-0000-0000000000e1');
select t.ok((select visits_count from public.cards where profile_id = '00000000-0000-0000-0000-00000000000a' and status <> 'canjeada') = 3, 'primera visita de Eli: Ana pasa de 2 a 3 (visita extra)');
select t.ok((select status from public.referrals where referred_id = '00000000-0000-0000-0000-0000000000e1') = 'visita_sumada', 'recomendación en visita_sumada');
select t.as_root();
update public.visits set visited_on = public.studio_today() - 3 where profile_id = '00000000-0000-0000-0000-0000000000e1';
select t.sum_back('00000000-0000-0000-0000-0000000000e1', 1);
select t.ok((select visits_count from public.cards where profile_id = '00000000-0000-0000-0000-00000000000a' and status <> 'canjeada') = 3, 'la segunda visita de Eli no vuelve a acreditar');
select t.as_user('00000000-0000-0000-0000-00000000000a');
select t.ok((select status from public.mis_recomendaciones() where first_name = 'Eli') = 'visita_sumada', 'Ana ve a Eli como visita sumada');
select t.as_user('00000000-0000-0000-0000-0000000000ad');
-- Deshacer la primera visita de Eli revierte el bono
select public.deshacer_visita((select id from public.visits where profile_id = '00000000-0000-0000-0000-0000000000e1' order by created_at limit 1));
select t.ok((select visits_count from public.cards where profile_id = '00000000-0000-0000-0000-00000000000a' and status <> 'canjeada') = 2, 'deshacer la visita de la amiga revierte la visita extra');
select t.ok((select status from public.referrals where referred_id = '00000000-0000-0000-0000-0000000000e1') = 'pendiente', 'la recomendación vuelve a pendiente');
select t.throws($$select public.deshacer_visita((select id from public.visits where kind = 'bonus' and voided_at is not null limit 1))$$, 'YA_ANULADA', 'una visita anulada no se anula dos veces');
-- Duplicados y autorrecomendación
select t.as_root();
select t.throws($$select t.user(gen_random_uuid(), 'nueva@test.com', jsonb_build_object('full_name','Copia','phone','5491155550020'))$$, 'profiles_phone_key', 'una amiga no puede repetir teléfono');
select t.user('00000000-0000-0000-0000-0000000000e2', 'self@test.com',
  jsonb_build_object('full_name','Self Test','phone','5491155550030','ref',(select referral_code from public.profiles where id = '00000000-0000-0000-0000-0000000000e2')));
select t.ok((select count(*) from public.referrals where referred_id = '00000000-0000-0000-0000-0000000000e2') = 0, 'no se genera recomendación con código propio/inexistente');
select t.ok((select count(*) from public.referrals r where r.referrer_id = r.referred_id) = 0, 'nadie se recomienda a sí misma');
select t.throws($$insert into public.referrals (referrer_id, referred_id) values ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000a')$$, 'referrals_check', 'la base rechaza la autorrecomendación');
select t.throws($$insert into public.referrals (referrer_id, referred_id) values ('00000000-0000-0000-0000-00000000000c','00000000-0000-0000-0000-0000000000e1')$$, 'referrals_referred_id_key', 'una amiga solo puede tener una recomendación');

\echo '== 6. Amiga que se registra con la tarjeta llena (en espera) y canje'
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select public.sumar_visita('00000000-0000-0000-0000-0000000000f1');
select t.ok((select status from public.referrals where referred_id = '00000000-0000-0000-0000-0000000000f1') = 'en_espera', 'tarjeta de Bea llena: la visita extra queda en espera');
select t.ok((select visits_count from public.cards where profile_id = '00000000-0000-0000-0000-00000000000b' and status <> 'canjeada') = 5, 'la tarjeta llena de Bea no cambia');
select t.ok((public.canjear_premio('00000000-0000-0000-0000-00000000000b') -> 'card' ->> 'visits_count')::int = 1, 'al canjear se abre tarjeta nueva y se aplica la visita en espera (1/6)');
select t.ok((select count(*) from public.cards where profile_id = '00000000-0000-0000-0000-00000000000b' and status = 'canjeada' and visits_count = 6) = 1, 'la tarjeta anterior queda cerrada en 6/6 (historial)');
select t.ok((select status from public.rewards where profile_id = '00000000-0000-0000-0000-00000000000b') = 'canjeado', 'el premio quedó canjeado');
select t.ok((select kind from public.visits where profile_id = '00000000-0000-0000-0000-00000000000b' and kind = 'premio') = 'premio', 'se registró la visita del relleno gratis');
select t.ok((select status from public.referrals where referred_id = '00000000-0000-0000-0000-0000000000f1') = 'visita_sumada', 'la recomendación en espera se acreditó');
select t.throws($$select public.canjear_premio('00000000-0000-0000-0000-00000000000b')$$, 'SIN_PREMIO', 'no se puede canjear dos veces');
select t.throws($$select public.deshacer_visita((select id from public.visits where kind = 'premio' and profile_id = '00000000-0000-0000-0000-00000000000b'))$$, 'CANJE_NO_REVERSIBLE', 'no se deshace un canje si la tarjeta nueva ya tiene visitas');
select t.throws($$select public.deshacer_visita((select id from public.visits where profile_id = '00000000-0000-0000-0000-00000000000b' and kind = 'normal' order by visited_on limit 1))$$, 'TARJETA_CERRADA', 'no se deshacen visitas de tarjetas cerradas');

\echo '== 7. Deshacer canje y mismo día en canje'
select t.as_root();
select t.user('00000000-0000-0000-0000-0000000000d1', 'dani@test.com', '{"full_name":"Dani Luna","phone":"5491155550040","accepts_promos":"true"}');
select t.sum_back('00000000-0000-0000-0000-0000000000d1', 40);
select t.sum_back('00000000-0000-0000-0000-0000000000d1', 30);
select t.sum_back('00000000-0000-0000-0000-0000000000d1', 20);
select t.sum_back('00000000-0000-0000-0000-0000000000d1', 10);
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select public.sumar_visita('00000000-0000-0000-0000-0000000000d1'); -- hoy
select t.throws($$select public.canjear_premio('00000000-0000-0000-0000-0000000000d1')$$, 'MISMO_DIA', 'canjear el mismo día de la 5.ª visita pide confirmación');
select public.canjear_premio('00000000-0000-0000-0000-0000000000d1', true);
select t.ok((select visits_count from public.cards where profile_id = '00000000-0000-0000-0000-0000000000d1' and status <> 'canjeada') = 0, 'nueva tarjeta en 0/6');
select public.deshacer_visita((select id from public.visits where kind = 'premio' and profile_id = '00000000-0000-0000-0000-0000000000d1'));
select t.ok((select status from public.cards where profile_id = '00000000-0000-0000-0000-0000000000d1' and status <> 'canjeada') = 'completa', 'deshacer el canje reabre la tarjeta completa');
select t.ok((select status from public.rewards where profile_id = '00000000-0000-0000-0000-0000000000d1') = 'disponible', 'y el premio vuelve a disponible');
select t.ok((select count(*) from public.cards where profile_id = '00000000-0000-0000-0000-0000000000d1') = 1, 'sin tarjetas duplicadas');

\echo '== 8. Deshacer una visita común'
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select public.deshacer_visita((select id from public.visits where profile_id = '00000000-0000-0000-0000-0000000000d1' and kind = 'normal' order by visited_on desc limit 1));
select t.ok((select visits_count || ' ' || status from public.cards where profile_id = '00000000-0000-0000-0000-0000000000d1' and status <> 'canjeada') = '4 activa', 'deshacer baja el contador y quita el estado completa');
select t.ok((select status from public.rewards where profile_id = '00000000-0000-0000-0000-0000000000d1') = 'anulado', 'el premio se anula');
select public.sumar_visita('00000000-0000-0000-0000-0000000000d1');
select t.ok((select status from public.rewards where profile_id = '00000000-0000-0000-0000-0000000000d1') = 'disponible', 'al volver a completar, el premio se reactiva');

\echo '== 9. Recordatorios'
select t.as_root();
select t.user('00000000-0000-0000-0000-0000000000c1', 'lola@test.com', '{"full_name":"Lola Vega","phone":"5491155550050","accepts_promos":"true"}');
select t.user('00000000-0000-0000-0000-0000000000c2', 'mica@test.com', '{"full_name":"Mica Paz","phone":"5491155550051","accepts_promos":"true"}');
select t.user('00000000-0000-0000-0000-0000000000c3', 'nora@test.com', '{"full_name":"Nora Gil","phone":"5491155550052","accepts_promos":"false"}');
select t.sum_back('00000000-0000-0000-0000-0000000000c1', 25);
select t.sum_back('00000000-0000-0000-0000-0000000000c2', 10);
select t.sum_back('00000000-0000-0000-0000-0000000000c3', 30);
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select t.ok((select count(*) from public.clientas_para_recordar() where full_name = 'Lola Vega') = 1, 'Lola (25 días, acepta promos) figura');
select t.ok((select count(*) from public.clientas_para_recordar() where full_name in ('Mica Paz', 'Nora Gil')) = 0, 'Mica (10 días) y Nora (no acepta promos) no figuran');
select t.ok((public.resumen_admin() ->> 'para_recordar')::int = (select count(*) from public.clientas_para_recordar() where not sent_today), 'el resumen cuenta a las clientas por recordar (aun sin recordatorio previo)');
select t.ok((public.resumen_admin() ->> 'para_recordar')::int >= 1, 'el resumen muestra al menos a Lola por recordar');
select t.ok((select days_since from public.clientas_para_recordar() where full_name = 'Lola Vega') = 25, 'días desde la última visita correctos');
select public.marcar_recordatorio_enviado('00000000-0000-0000-0000-0000000000c1', 'Hola Lola');
select t.ok((select sent_today from public.clientas_para_recordar() where full_name = 'Lola Vega') = true, 'enviado hoy: sigue visible con marca');
select t.as_root();
update public.reminders set sent_at = now() - interval '5 days';
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select t.ok((select count(*) from public.clientas_para_recordar() where full_name = 'Lola Vega') = 0, 'a los 5 días del recordatorio ya no se vuelve a listar');
select t.as_root();
update public.reminders set sent_at = now() - interval '22 days';
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select t.ok((select count(*) from public.clientas_para_recordar() where full_name = 'Lola Vega') = 1, 'pasados otros 21 días vuelve a listarse');
select t.as_root();
update public.reminders set sent_at = now() - interval '24 days';        -- recordatorio anterior a la visita nueva
update public.visits set visited_on = public.studio_today() - 22 where profile_id = '00000000-0000-0000-0000-0000000000c1';
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select t.ok((select count(*) from public.clientas_para_recordar() where full_name = 'Lola Vega') = 1, 'con visita nueva posterior al recordatorio vuelve a entrar al pasar 21 días');
select t.as_root();
update public.reminders set sent_at = now() - interval '10 days';        -- recordatorio posterior a la última visita
select t.as_user('00000000-0000-0000-0000-0000000000ad');
select t.ok((select count(*) from public.clientas_para_recordar() where full_name = 'Lola Vega') = 0, 'recordatorio reciente posterior a la última visita: no se repite');

\echo '== 10. Resumen, auditoría, configuración'
select t.ok((public.resumen_admin() ->> 'visitas_mes') is not null, 'resumen_admin devuelve datos');
select t.ok((public.resumen_admin() ->> 'premios_por_canjear')::int >= 1, 'premios por canjear cuenta los disponibles');
select t.ok((select count(*) from public.audit_log where action = 'visita_sumada') > 5, 'la auditoría registra las sumas');
select t.ok((select count(*) from public.audit_log where actor_name = 'Admin Estudio') > 5, 'la auditoría guarda quién lo hizo');
select t.ok((select count(*) from public.audit_log where action in ('premio_canjeado', 'visita_deshecha', 'recomendacion_acreditada', 'recordatorio_enviado')) >= 4, 'canjes, deshacer, recomendaciones y envíos quedan registrados');
update public.studio_settings set visits_per_card = 4;
select t.as_root();
select t.user('00000000-0000-0000-0000-0000000000aa', 'zoe@test.com', '{"full_name":"Zoe Rey"}');
select t.ok((select visits_required from public.cards where profile_id = '00000000-0000-0000-0000-0000000000aa') = 4, 'el cambio de configuración aplica a tarjetas nuevas');
select t.ok((select visits_required from public.cards where profile_id = '00000000-0000-0000-0000-00000000000a' and status <> 'canjeada') = 6, 'y no altera las tarjetas ya abiertas');
select t.as_user('00000000-0000-0000-0000-00000000000a');
select t.ok((select count(*) from public.audit_log) = 0, 'Ana no ve la auditoría (0 filas)');

rollback;
\echo 'TODAS LAS PRUEBAS PASARON'
