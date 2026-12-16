-- =====================================================================
-- Fidelización para estudio de pestañas — esquema inicial
-- Se aplica con `supabase db push` o pegándolo en el SQL Editor.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------

create table public.studio_settings (
  id smallint primary key default 1 check (id = 1),
  name text not null default 'Mi estudio de pestañas' check (length(trim(name)) between 1 and 80),
  logo_url text,
  color_primary text not null default '#C9A25F' check (color_primary ~ '^#[0-9a-fA-F]{6}$'),
  color_accent text not null default '#D9A0A0' check (color_accent ~ '^#[0-9a-fA-F]{6}$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9]{10,15}$'),
  booking_url text check (booking_url is null or booking_url ~* '^https?://'),
  visits_per_card int not null default 6 check (visits_per_card between 3 and 20),
  reward_name text not null default 'Relleno gratis' check (length(trim(reward_name)) > 0),
  reminder_days int not null default 21 check (reminder_days between 1 and 365),
  reminder_benefit text not null default 'Limpieza gratis',
  reminder_template text not null default '¡Hola {nombre}! ¿Se te notan huecos? Reservá tu relleno esta semana y la limpieza corre por nuestra cuenta. {link}',
  timezone text not null default 'America/Argentina/Buenos_Aires',
  terms_text text,
  privacy_text text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.studio_settings (id) values (1);

create or replace function public.new_referral_code() returns text
language plpgsql as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- 32 símbolos, sin 0/O/1/I
  code text;
  bytes bytea;
  i int;
begin
  loop
    bytes := extensions.gen_random_bytes(8);
    code := '';
    for i in 0..7 loop
      code := code || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where referral_code = code);
  end loop;
  return code;
end $$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'clienta' check (role in ('clienta', 'admin')),
  full_name text not null check (length(trim(full_name)) between 2 and 100),
  email text not null,
  phone text check (phone is null or phone ~ '^[0-9]{10,15}$'),
  birthday date check (birthday is null or birthday between date '1900-01-01' and date '2100-01-01'),
  accepts_promos boolean not null default false,
  terms_accepted_at timestamptz,
  promos_consent_at timestamptz,
  qr_token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  referral_code text not null unique default public.new_referral_code(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_email_key on public.profiles (lower(email));
create unique index profiles_phone_key on public.profiles (phone) where phone is not null;

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  visits_required int not null check (visits_required >= 3),
  visits_count int not null default 0,
  status text not null default 'activa' check (status in ('activa', 'completa', 'canjeada')),
  opened_at timestamptz not null default now(),
  completed_at timestamptz,
  closed_at timestamptz,
  check (visits_count between 0 and visits_required)
);
-- Una sola tarjeta abierta por clienta.
create unique index cards_one_open_per_profile on public.cards (profile_id) where status <> 'canjeada';
create index cards_profile_idx on public.cards (profile_id, opened_at desc);

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'normal' check (kind in ('normal', 'bonus', 'premio')),
  visited_on date not null,
  same_day_override boolean not null default false,
  note text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  voided_by uuid references public.profiles (id) on delete set null,
  void_reason text
);
-- Red de seguridad en la base: una visita (normal o premio) por día, salvo confirmación explícita.
create unique index visits_one_per_day on public.visits (profile_id, visited_on)
  where voided_at is null and kind in ('normal', 'premio') and not same_day_override;
create index visits_card_idx on public.visits (card_id);
create index visits_profile_idx on public.visits (profile_id, visited_on desc);

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  card_id uuid not null unique references public.cards (id) on delete cascade,
  name text not null,
  status text not null default 'disponible' check (status in ('disponible', 'canjeado', 'anulado')),
  earned_at timestamptz not null default now(),
  redeemed_at timestamptz,
  redeemed_by uuid references public.profiles (id) on delete set null
);
create index rewards_profile_idx on public.rewards (profile_id);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles (id) on delete cascade,
  referred_id uuid not null unique references public.profiles (id) on delete cascade,
  status text not null default 'pendiente' check (status in ('pendiente', 'visita_sumada', 'en_espera')),
  created_at timestamptz not null default now(),
  credited_at timestamptz,
  trigger_visit_id uuid references public.visits (id) on delete set null,
  bonus_visit_id uuid references public.visits (id) on delete set null,
  check (referrer_id <> referred_id)
);
create index referrals_referrer_idx on public.referrals (referrer_id);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  sent_by uuid references public.profiles (id) on delete set null,
  sent_at timestamptz not null default now(),
  channel text not null default 'whatsapp_manual',
  message text not null,
  last_visit_on date
);
create index reminders_profile_idx on public.reminders (profile_id, sent_at desc);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  actor_name text,
  action text not null,
  profile_id uuid,
  entity text,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_profile_idx on public.audit_log (profile_id, created_at desc);
create index audit_created_idx on public.audit_log (created_at desc);

create table public.client_notes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 2000),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index client_notes_profile_idx on public.client_notes (profile_id, created_at desc);

-- ---------------------------------------------------------------------
-- Funciones auxiliares
-- ---------------------------------------------------------------------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Fecha de hoy en la zona horaria del estudio (Buenos Aires).
create or replace function public.studio_today() returns date
language sql stable set search_path = public as $$
  select (now() at time zone (select timezone from public.studio_settings where id = 1))::date;
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger studio_settings_touch before update on public.studio_settings
  for each row execute function public.touch_updated_at();

-- Protege columnas sensibles de profiles y mantiene la fecha de consentimiento.
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then
    -- Quien llega desde la app (clienta o administradora) nunca cambia estas columnas.
    if new.id is distinct from old.id
       or new.role is distinct from old.role
       or new.qr_token is distinct from old.qr_token
       or new.referral_code is distinct from old.referral_code
       or new.email is distinct from old.email
       or new.created_at is distinct from old.created_at
       or new.terms_accepted_at is distinct from old.terms_accepted_at then
      raise exception 'CAMPO_PROTEGIDO' using errcode = '42501';
    end if;
  end if;
  if new.accepts_promos is distinct from old.accepts_promos then
    new.promos_consent_at := case when new.accepts_promos then now() else null end;
  end if;
  return new;
end $$;

create trigger profiles_guard_trg before update on public.profiles
  for each row execute function public.profiles_guard();

-- Alta de perfil cuando el email queda confirmado (código de 6 dígitos verificado).
-- El rol SIEMPRE es 'clienta': nunca se toma de los metadatos.
create or replace function public.handle_auth_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text;
  v_phone text;
  v_birth date;
  v_ref text;
  v_referrer public.profiles;
begin
  if new.email_confirmed_at is null then return new; end if;
  if exists (select 1 from public.profiles where id = new.id) then return new; end if;

  v_name := nullif(trim(coalesce(meta ->> 'full_name', '')), '');
  if v_name is null or length(v_name) < 2 then
    v_name := coalesce(nullif(split_part(new.email, '@', 1), ''), 'Clienta');
    if length(v_name) < 2 then v_name := v_name || '_'; end if;
  end if;
  v_phone := nullif(regexp_replace(coalesce(meta ->> 'phone', ''), '\D', '', 'g'), '');
  begin
    v_birth := nullif(meta ->> 'birthday', '')::date;
  exception when others then
    v_birth := null;
  end;

  insert into public.profiles (id, role, full_name, email, phone, birthday, accepts_promos, terms_accepted_at, promos_consent_at)
  values (
    new.id, 'clienta', left(v_name, 100), lower(new.email), v_phone, v_birth,
    coalesce((meta ->> 'accepts_promos') = 'true', false),
    case when coalesce((meta ->> 'accepted_terms') = 'true', false) then now() end,
    case when coalesce((meta ->> 'accepts_promos') = 'true', false) then now() end
  );

  insert into public.cards (profile_id, visits_required)
  select new.id, visits_per_card from public.studio_settings where id = 1;

  v_ref := upper(nullif(trim(coalesce(meta ->> 'ref', '')), ''));
  if v_ref is not null then
    select * into v_referrer from public.profiles where referral_code = v_ref;
    if found
       and v_referrer.id <> new.id
       and lower(v_referrer.email) <> lower(new.email)
       and (v_referrer.phone is null or v_phone is null or v_referrer.phone <> v_phone) then
      insert into public.referrals (referrer_id, referred_id) values (v_referrer.id, new.id);
    end if;
  end if;
  return new;
end $$;

create trigger on_auth_user_confirmed
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.handle_auth_user();

-- Estado de un usuario de Auth por email (solo la usa el servidor con la clave de servicio).
create or replace function public.auth_user_status(p_email text)
returns table (user_id uuid, confirmed boolean)
language sql security definer set search_path = public as $$
  select id, email_confirmed_at is not null from auth.users where lower(email) = lower(p_email) limit 1;
$$;

-- ---------------------------------------------------------------------
-- Núcleo transaccional (nunca se llama desde la clienta)
-- ---------------------------------------------------------------------

create or replace function public._audit(p_action text, p_profile uuid, p_entity text, p_entity_id uuid, p_details jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor_id, actor_name, action, profile_id, entity, entity_id, details)
  values (auth.uid(), (select full_name from public.profiles where id = auth.uid()), p_action, p_profile, p_entity, p_entity_id, coalesce(p_details, '{}'::jsonb));
end $$;

-- Recalcula contador y estado de una tarjeta abierta y mantiene su premio.
create or replace function public._recalc_card(p_card uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  c public.cards;
  n int;
  st text;
begin
  select * into c from public.cards where id = p_card for update;
  select count(*) into n from public.visits where card_id = p_card and voided_at is null;
  if c.status = 'canjeada' then
    update public.cards set visits_count = least(n, c.visits_required) where id = p_card;
    return;
  end if;
  st := case when n >= c.visits_required - 1 then 'completa' else 'activa' end;
  update public.cards
     set visits_count = least(n, c.visits_required),
         status = st,
         completed_at = case when st = 'completa' then coalesce(completed_at, now()) else null end
   where id = p_card;
  if st = 'completa' then
    insert into public.rewards (profile_id, card_id, name)
    values (c.profile_id, c.id, (select reward_name from public.studio_settings where id = 1))
    on conflict (card_id) do update
      set status = 'disponible', earned_at = now(), redeemed_at = null, redeemed_by = null
      where rewards.status = 'anulado';
  else
    update public.rewards set status = 'anulado' where card_id = p_card and status = 'disponible';
  end if;
end $$;

-- Suma una visita extra por recomendación en la tarjeta abierta de quien recomendó.
create or replace function public._credit_bonus(p_referral public.referrals) returns void
language plpgsql security definer set search_path = public as $$
declare
  card public.cards;
  v_bonus uuid;
begin
  select * into card from public.cards where profile_id = p_referral.referrer_id and status <> 'canjeada' for update;
  if not found then return; end if;
  if card.status = 'activa' then
    insert into public.visits (card_id, profile_id, kind, visited_on, created_by, note)
    values (card.id, p_referral.referrer_id, 'bonus', public.studio_today(), auth.uid(), 'Recomendación')
    returning id into v_bonus;
    perform public._recalc_card(card.id);
    update public.referrals set status = 'visita_sumada', bonus_visit_id = v_bonus, credited_at = coalesce(credited_at, now())
      where id = p_referral.id;
  else
    update public.referrals set status = 'en_espera', credited_at = coalesce(credited_at, now()) where id = p_referral.id;
  end if;
  perform public._audit('recomendacion_acreditada', p_referral.referrer_id, 'referrals', p_referral.id,
    jsonb_build_object('referred_id', p_referral.referred_id, 'bonus_visit_id', v_bonus));
end $$;

-- Acredita la recomendación solo con la primera visita de la amiga (una vez por amiga).
create or replace function public._on_first_visit(p_referred uuid, p_visit uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  r public.referrals;
begin
  select * into r from public.referrals where referred_id = p_referred and status = 'pendiente' for update;
  if not found then return; end if;
  update public.referrals set trigger_visit_id = p_visit where id = r.id returning * into r;
  perform public._credit_bonus(r);
end $$;

-- Tras cerrar una tarjeta, aplica las visitas extra que estaban en espera.
create or replace function public._apply_waiting_bonus(p_referrer uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  r public.referrals;
  card public.cards;
begin
  for r in select * from public.referrals where referrer_id = p_referrer and status = 'en_espera' order by credited_at, created_at loop
    select * into card from public.cards where profile_id = p_referrer and status = 'activa';
    exit when not found;
    perform public._credit_bonus(r);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- API para la administradora
-- ---------------------------------------------------------------------

create or replace function public._require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'NO_AUTORIZADA' using errcode = '42501';
  end if;
end $$;

create or replace function public._card_state(p_profile uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(to_jsonb(c) - 'profile_id', '{}'::jsonb)
    from public.cards c where c.profile_id = p_profile and c.status <> 'canjeada';
$$;

create or replace function public.sumar_visita(p_profile uuid, p_force boolean default false, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  card public.cards;
  v_today date := public.studio_today();
  v_same boolean;
  v_visit public.visits;
begin
  perform public._require_admin();
  perform 1 from public.profiles where id = p_profile and role = 'clienta' for update;
  if not found then raise exception 'CLIENTA_NO_ENCONTRADA'; end if;

  select * into card from public.cards where profile_id = p_profile and status <> 'canjeada' for update;
  if not found then
    insert into public.cards (profile_id, visits_required)
    select p_profile, visits_per_card from public.studio_settings where id = 1
    returning * into card;
  end if;
  if card.status = 'completa' then raise exception 'PREMIO_PENDIENTE'; end if;

  select exists (
    select 1 from public.visits
     where profile_id = p_profile and visited_on = v_today and voided_at is null and kind in ('normal', 'premio')
  ) into v_same;
  if v_same and not p_force then raise exception 'MISMO_DIA'; end if;

  insert into public.visits (card_id, profile_id, kind, visited_on, same_day_override, note, created_by)
  values (card.id, p_profile, 'normal', v_today, v_same, nullif(trim(coalesce(p_note, '')), ''), auth.uid())
  returning * into v_visit;
  perform public._recalc_card(card.id);
  perform public._on_first_visit(p_profile, v_visit.id);
  perform public._audit('visita_sumada', p_profile, 'visits', v_visit.id,
    jsonb_build_object('mismo_dia_confirmado', v_same, 'tarjeta', card.id));
  return jsonb_build_object('visit_id', v_visit.id, 'card', public._card_state(p_profile));
end $$;

create or replace function public.canjear_premio(p_profile uuid, p_force boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  card public.cards;
  v_today date := public.studio_today();
  v_same boolean;
  v_visit public.visits;
  v_new public.cards;
begin
  perform public._require_admin();
  perform 1 from public.profiles where id = p_profile and role = 'clienta' for update;
  if not found then raise exception 'CLIENTA_NO_ENCONTRADA'; end if;

  select * into card from public.cards where profile_id = p_profile and status <> 'canjeada' for update;
  if not found or card.status <> 'completa' then raise exception 'SIN_PREMIO'; end if;

  select exists (
    select 1 from public.visits
     where profile_id = p_profile and visited_on = v_today and voided_at is null and kind in ('normal', 'premio')
  ) into v_same;
  if v_same and not p_force then raise exception 'MISMO_DIA'; end if;

  insert into public.visits (card_id, profile_id, kind, visited_on, same_day_override, note, created_by)
  values (card.id, p_profile, 'premio', v_today, v_same, 'Relleno gratis', auth.uid())
  returning * into v_visit;

  update public.cards
     set visits_count = visits_required, status = 'canjeada', closed_at = now()
   where id = card.id;
  update public.rewards
     set status = 'canjeado', redeemed_at = now(), redeemed_by = auth.uid()
   where card_id = card.id and status = 'disponible';

  insert into public.cards (profile_id, visits_required)
  select p_profile, visits_per_card from public.studio_settings where id = 1
  returning * into v_new;

  perform public._apply_waiting_bonus(p_profile);
  perform public._audit('premio_canjeado', p_profile, 'cards', card.id,
    jsonb_build_object('visita', v_visit.id, 'tarjeta_nueva', v_new.id, 'mismo_dia_confirmado', v_same));
  return jsonb_build_object('visit_id', v_visit.id, 'card', public._card_state(p_profile));
end $$;

create or replace function public.deshacer_visita(p_visit uuid, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v public.visits;
  card public.cards;
  v_open public.cards;
  r public.referrals;
  bonus public.visits;
  bonus_card public.cards;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  perform public._require_admin();
  select * into v from public.visits where id = p_visit;
  if not found then raise exception 'VISITA_NO_ENCONTRADA'; end if;
  perform 1 from public.profiles where id = v.profile_id for update;
  select * into v from public.visits where id = p_visit for update;
  if v.voided_at is not null then raise exception 'YA_ANULADA'; end if;
  select * into card from public.cards where id = v.card_id for update;

  if v.kind = 'bonus' then raise exception 'DESHACER_ORIGEN'; end if;

  if v.kind = 'premio' then
    -- Deshacer un canje: solo si la tarjeta nueva sigue vacía.
    select * into v_open from public.cards where profile_id = v.profile_id and status <> 'canjeada' for update;
    if found then
      if exists (select 1 from public.visits where card_id = v_open.id and voided_at is null) then
        raise exception 'CANJE_NO_REVERSIBLE';
      end if;
      delete from public.cards where id = v_open.id;
    end if;
    update public.visits set voided_at = now(), voided_by = auth.uid(), void_reason = v_reason where id = v.id;
    update public.cards set status = 'completa', closed_at = null where id = card.id;
    update public.rewards set status = 'disponible', redeemed_at = null, redeemed_by = null where card_id = card.id;
    perform public._recalc_card(card.id);
  else
    if card.status = 'canjeada' then raise exception 'TARJETA_CERRADA'; end if;
    -- ¿Esta visita había generado una visita extra por recomendación?
    select * into r from public.referrals where trigger_visit_id = v.id for update;
    if found then
      if r.bonus_visit_id is not null then
        select * into bonus from public.visits where id = r.bonus_visit_id for update;
        select * into bonus_card from public.cards where id = bonus.card_id for update;
        if bonus_card.status = 'canjeada' then raise exception 'RECOMENDACION_CANJEADA'; end if;
        update public.visits set voided_at = now(), voided_by = auth.uid(), void_reason = 'Se deshizo la visita de la amiga' where id = bonus.id;
        perform public._recalc_card(bonus.card_id);
      end if;
      update public.referrals
         set status = 'pendiente', credited_at = null, trigger_visit_id = null, bonus_visit_id = null
       where id = r.id;
    end if;
    update public.visits set voided_at = now(), voided_by = auth.uid(), void_reason = v_reason where id = v.id;
    perform public._recalc_card(card.id);
  end if;

  perform public._audit('visita_deshecha', v.profile_id, 'visits', v.id, jsonb_build_object('tipo', v.kind, 'motivo', v_reason));
  return jsonb_build_object('card', public._card_state(v.profile_id));
end $$;

-- Lista diaria: clientas con X días o más desde su última visita que aceptaron promociones.
-- No reaparecen hasta que pasen otros X días desde el recordatorio o tengan una visita nueva.
-- Las enviadas hoy se devuelven con enviado_hoy = true para mostrar la marca.
create or replace function public.clientas_para_recordar()
returns table (profile_id uuid, full_name text, phone text, last_visit_on date, days_since int, last_reminder_at timestamptz, sent_today boolean)
language plpgsql stable security definer set search_path = public as $$
declare
  s public.studio_settings;
  v_today date := public.studio_today();
begin
  perform public._require_admin();
  select * into s from public.studio_settings where id = 1;
  return query
  with last_v as (
    select v.profile_id as pid, max(v.visited_on) as lv
      from public.visits v where v.voided_at is null and v.kind in ('normal', 'premio') group by v.profile_id
  ), last_r as (
    select distinct on (r.profile_id) r.profile_id as pid, r.sent_at
      from public.reminders r order by r.profile_id, r.sent_at desc
  ), base as (
    select p.id, p.full_name, p.phone, lv.lv, lr.sent_at,
           (lr.sent_at at time zone s.timezone)::date as sent_on
      from public.profiles p
      join last_v lv on lv.pid = p.id
      left join last_r lr on lr.pid = p.id
     where p.role = 'clienta' and p.accepts_promos and p.phone is not null
       and v_today - lv.lv >= s.reminder_days
  )
  select b.id, b.full_name, b.phone, b.lv, (v_today - b.lv)::int, b.sent_at,
         (b.sent_on = v_today)
    from base b
   where b.sent_at is null
      or b.sent_on <= b.lv                          -- el recordatorio fue antes de su última visita
      or v_today - b.sent_on >= s.reminder_days     -- pasaron otros X días
      or b.sent_on = v_today                        -- enviado hoy: se muestra con la marca
   order by (b.sent_on = v_today), b.lv, b.full_name;
end $$;

create or replace function public.marcar_recordatorio_enviado(p_profile uuid, p_message text, p_channel text default 'whatsapp_manual')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_last date;
begin
  perform public._require_admin();
  select max(visited_on) into v_last from public.visits
   where profile_id = p_profile and voided_at is null and kind in ('normal', 'premio');
  insert into public.reminders (profile_id, sent_by, message, channel, last_visit_on)
  values (p_profile, auth.uid(), left(p_message, 1000), p_channel, v_last)
  returning id into v_id;
  perform public._audit('recordatorio_enviado', p_profile, 'reminders', v_id, jsonb_build_object('canal', p_channel));
  return v_id;
end $$;

create or replace function public.resumen_admin() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := public.studio_today();
  v_month date := date_trunc('month', public.studio_today())::date;
  v_active int; v_visits int; v_rewards int; v_remind int; v_new_ref int;
begin
  perform public._require_admin();
  select count(distinct profile_id) into v_active from public.visits
   where voided_at is null and kind in ('normal', 'premio') and visited_on >= v_today - 90;
  select count(*) into v_visits from public.visits
   where voided_at is null and kind in ('normal', 'premio') and visited_on >= v_month;
  select count(*) into v_rewards from public.rewards where status = 'disponible';
  select count(*) into v_remind from public.clientas_para_recordar() where not sent_today;
  select count(*) into v_new_ref from public.referrals where created_at >= v_month::timestamp;
  return jsonb_build_object(
    'clientas_activas', v_active,
    'visitas_mes', v_visits,
    'premios_por_canjear', v_rewards,
    'para_recordar', v_remind,
    'nuevas_por_recomendacion', v_new_ref,
    'total_clientas', (select count(*) from public.profiles where role = 'clienta')
  );
end $$;

create or replace function public.log_audit(p_action text, p_profile uuid default null, p_details jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  perform public._audit(left(p_action, 60), p_profile, null, null, p_details);
end $$;

-- ---------------------------------------------------------------------
-- API para la clienta
-- ---------------------------------------------------------------------

create or replace function public.mis_recomendaciones()
returns table (first_name text, status text, created_at timestamptz, credited_at timestamptz)
language sql stable security definer set search_path = public as $$
  select split_part(p.full_name, ' ', 1),
         case when r.status = 'pendiente' then 'pendiente' else 'visita_sumada' end,
         r.created_at, r.credited_at
    from public.referrals r join public.profiles p on p.id = r.referred_id
   where r.referrer_id = auth.uid()
   order by r.created_at desc;
$$;

-- Vista para el listado de clientas (respeta RLS de quien consulta).
create view public.v_clientas with (security_invoker = true) as
select p.id, p.full_name, p.email, p.phone, p.birthday, p.accepts_promos, p.created_at,
       c.id as card_id, c.visits_count, c.visits_required, c.status as card_status,
       lv.last_visit_on,
       coalesce(tv.total, 0)::int as total_visits,
       (select count(*) from public.rewards r where r.profile_id = p.id and r.status = 'canjeado')::int as rewards_redeemed
  from public.profiles p
  left join public.cards c on c.profile_id = p.id and c.status <> 'canjeada'
  left join lateral (
    select max(v.visited_on) as last_visit_on from public.visits v
     where v.profile_id = p.id and v.voided_at is null and v.kind in ('normal', 'premio')
  ) lv on true
  left join lateral (
    select count(*) as total from public.visits v where v.profile_id = p.id and v.voided_at is null
  ) tv on true
 where p.role = 'clienta';

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------

alter table public.studio_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.cards enable row level security;
alter table public.visits enable row level security;
alter table public.rewards enable row level security;
alter table public.referrals enable row level security;
alter table public.reminders enable row level security;
alter table public.audit_log enable row level security;
alter table public.client_notes enable row level security;

create policy settings_read on public.studio_settings for select to anon, authenticated using (true);
create policy settings_update on public.studio_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

create policy cards_read on public.cards for select to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_admin()));

create policy visits_read on public.visits for select to authenticated
  using ((profile_id = (select auth.uid()) and voided_at is null) or (select public.is_admin()));

create policy rewards_read on public.rewards for select to authenticated
  using ((profile_id = (select auth.uid()) and status <> 'anulado') or (select public.is_admin()));

create policy referrals_read on public.referrals for select to authenticated
  using (referrer_id = (select auth.uid()) or (select public.is_admin()));

create policy reminders_admin on public.reminders for select to authenticated using ((select public.is_admin()));
create policy audit_admin on public.audit_log for select to authenticated using ((select public.is_admin()));

create policy notes_admin_read on public.client_notes for select to authenticated using ((select public.is_admin()));
create policy notes_admin_insert on public.client_notes for insert to authenticated
  with check ((select public.is_admin()));
create policy notes_admin_delete on public.client_notes for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Permisos (defensa en profundidad además de RLS)
-- ---------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.studio_settings to anon, authenticated;
grant update on public.studio_settings to authenticated;
grant select on public.profiles, public.cards, public.visits, public.rewards, public.referrals,
  public.reminders, public.audit_log, public.client_notes, public.v_clientas to authenticated;
grant update (full_name, phone, birthday, accepts_promos) on public.profiles to authenticated;
grant insert, delete on public.client_notes to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.studio_today() to anon, authenticated;
grant execute on function public.sumar_visita(uuid, boolean, text) to authenticated;
grant execute on function public.canjear_premio(uuid, boolean) to authenticated;
grant execute on function public.deshacer_visita(uuid, text) to authenticated;
grant execute on function public.clientas_para_recordar() to authenticated;
grant execute on function public.marcar_recordatorio_enviado(uuid, text, text) to authenticated;
grant execute on function public.resumen_admin() to authenticated;
grant execute on function public.log_audit(text, uuid, jsonb) to authenticated;
grant execute on function public.mis_recomendaciones() to authenticated;
-- Solo el servidor con la clave de servicio:
grant execute on function public.auth_user_status(text) to service_role;
grant all on all tables in schema public to service_role;
