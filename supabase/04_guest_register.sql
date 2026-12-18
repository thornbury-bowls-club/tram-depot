-- =====================================================================
-- Thornbury Bowls Club · Guest register
-- Adds the guest sign-in register to the existing tram-depot project.
--
-- How to run: Supabase dashboard → SQL Editor → New query → paste this
-- whole file → Run. Safe to run again (it upgrades an earlier version
-- in place and keeps existing sign-ins). Run it after 01_setup.sql,
-- and again whenever 01_setup.sql has been re-run.
--
-- What it does (version 2, Dec 2026, following legal advice)
--   • guest_visits: one row per guest sign-in with the guest's name,
--     email OR home address, the visit date, and the host member's name
--     and member number, plus the member's tick confirming the guest is
--     with them. The date is added here, not by the phone. The time of
--     day is deliberately not stored.
--   • club_members: the club's member list (member number, name,
--     current or not), uploaded by a moderator on the register page.
--     When it has members in it, a sign-in is only accepted if the host
--     member number is on it and current. Never visible to the public.
--   • Anyone with the link can ADD a sign-in. Nobody can read, change
--     or delete sign-ins from the public page.
--   • Tram Depot moderators can read and delete sign-ins and replace the
--     member list (register page, or Table Editor in this dashboard).
--   • Optional: guests who tick "keep me posted" are added to a Brevo
--     contact list automatically (set brevo_guest_list_id below).
--   • Sign-ins older than 13 months are deleted nightly, so records are
--     always kept for at least 12 months. Set guest_keep_months to ''
--     to keep everything (e.g. if police or an inspector ask).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------
create table if not exists public.guest_visits (
  id          bigint generated always as identity primary key,
  visit_date  date not null default (now() at time zone 'Australia/Melbourne')::date,
  guest_name  text not null check (length(btrim(guest_name)) between 2 and 100),
  email       text check (email is null or (length(email) <= 254 and email like '%_@_%.__%')),
  opt_in      boolean not null default false,
  check (not opt_in or email is not null)   -- can only opt in with an email
);

-- Version 2 columns. Left nullable so sign-ins made before Dec 2026 stay valid;
-- the trigger below makes them required for every new sign-in.
alter table public.guest_visits add column if not exists guest_address  text;
alter table public.guest_visits add column if not exists host_name      text;
alter table public.guest_visits add column if not exists host_member_no text;
alter table public.guest_visits add column if not exists host_confirmed boolean not null default false;
alter table public.guest_visits add column if not exists host_list_name text;   -- name on the member list, if checked

do $$ begin
  alter table public.guest_visits add constraint guest_visits_v2_lengths check (
        (guest_address  is null or length(guest_address)  between 5 and 200)
    and (host_name      is null or length(host_name)      between 2 and 100)
    and (host_member_no is null or length(host_member_no) between 1 and 20));
exception when duplicate_object then null; end $$;

-- Earlier versions stored the time of day; this version keeps the date only
alter table public.guest_visits drop column if exists visited_at;
drop index if exists public.guest_visits_date_idx;
create index if not exists guest_visits_date_idx on public.guest_visits (visit_date desc, id desc);

-- The club's member list, for checking host member numbers
create table if not exists public.club_members (
  member_no   text primary key check (member_no ~ '^[A-Z0-9-]{1,20}$'),
  full_name   text not null check (length(btrim(full_name)) between 1 and 100),
  is_current  boolean not null default true,
  updated_at  timestamptz not null default now()
);

-- Flood guard counter: sign-ins per minute, with no names attached; kept for an hour
create table if not exists public.guest_signin_rate (
  minute timestamptz primary key,
  n      integer not null default 0
);
alter table public.guest_signin_rate enable row level security;   -- no policies: not reachable from the website
revoke all on public.guest_signin_rate from anon, authenticated;

comment on table public.guest_visits is
  'Guest register (Liquor Control Reform Act 1998, Sch 1 item (h)). Filled in from the guest sign-in page.';
comment on table public.club_members is
  'Club member list used to check host member numbers on the guest register. Replaced by moderators from a CSV.';

-- Member numbers are compared without spaces and in capitals
create or replace function public.normalise_member_no(p text)
returns text language sql immutable set search_path = '' as $$
  select nullif(upper(regexp_replace(coalesce(p, ''), '[\s#]', '', 'g')), '')
$$;

-- ---------------------------------------------------------------------
-- 2. Tidy, check and protect each new sign-in
--    Messages starting "GUEST:" are shown to the person signing in.
-- ---------------------------------------------------------------------
create or replace function public.guest_visits_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  recent integer;
  m public.club_members%rowtype;
begin
  -- The server decides the date of the visit
  new.visit_date := (now() at time zone 'Australia/Melbourne')::date;

  new.guest_name     := regexp_replace(btrim(new.guest_name), '\s+', ' ', 'g');
  new.email          := nullif(lower(btrim(coalesce(new.email, ''))), '');
  new.guest_address  := nullif(regexp_replace(btrim(coalesce(new.guest_address, '')), '\s+', ' ', 'g'), '');
  new.opt_in         := coalesce(new.opt_in, false) and new.email is not null;
  new.host_name      := nullif(regexp_replace(btrim(coalesce(new.host_name, '')), '\s+', ' ', 'g'), '');
  new.host_member_no := public.normalise_member_no(new.host_member_no);
  new.host_confirmed := coalesce(new.host_confirmed, false);
  new.host_list_name := null;

  -- Simple flood guard: more than 30 sign-ins in a minute is not a real crowd
  insert into public.guest_signin_rate as r (minute, n) values (date_trunc('minute', now()), 1)
  on conflict (minute) do update set n = r.n + 1
  returning n into recent;
  if recent > 30 then
    raise exception 'GUEST: Lots of people are signing in right now. Please try again in a minute.';
  end if;
  delete from public.guest_signin_rate where minute < now() - interval '1 hour';

  -- What the register must record (legal advice, Dec 2026)
  if new.email is null and new.guest_address is null then
    raise exception 'GUEST: Please give your email or your home address.';
  end if;
  if new.host_name is null or length(new.host_name) < 2 or new.host_member_no is null then
    raise exception 'GUEST: Please add your host member''s name and member number.';
  end if;
  if not new.host_confirmed then
    raise exception 'GUEST: Your host member needs to tick the box to confirm you''re their guest.';
  end if;

  -- Check the member number, once a member list has been uploaded
  if exists (select 1 from public.club_members where is_current) then
    select * into m from public.club_members where member_no = new.host_member_no;
    if not found or not m.is_current then
      raise exception 'GUEST: We couldn''t find member number % on the current member list. Please check it, or ask at the bar.', new.host_member_no;
    end if;
    new.host_list_name := m.full_name;
  end if;

  return new;
end $$;

drop trigger if exists guest_visits_before_insert on public.guest_visits;
create trigger guest_visits_before_insert before insert on public.guest_visits
  for each row execute function public.guest_visits_before_insert();

-- ---------------------------------------------------------------------
-- 3. Security rules
-- ---------------------------------------------------------------------
alter table public.guest_visits enable row level security;

drop policy if exists guest_visits_insert on public.guest_visits;
create policy guest_visits_insert on public.guest_visits for insert to anon, authenticated
  with check (true);   -- the column checks and trigger above do the validating

drop policy if exists guest_visits_read on public.guest_visits;
create policy guest_visits_read on public.guest_visits for select to authenticated
  using ((select public.is_moderator()));

drop policy if exists guest_visits_delete on public.guest_visits;
create policy guest_visits_delete on public.guest_visits for delete to authenticated
  using ((select public.is_moderator()));

revoke all on public.guest_visits from anon, authenticated;
grant insert (guest_name, email, guest_address, opt_in, host_name, host_member_no, host_confirmed)
  on public.guest_visits to anon, authenticated;
grant select, delete on public.guest_visits to authenticated;

alter table public.club_members enable row level security;
drop policy if exists club_members_read on public.club_members;
create policy club_members_read on public.club_members for select to authenticated
  using ((select public.is_moderator()));
revoke all on public.club_members from anon, authenticated;
grant select on public.club_members to authenticated;   -- changes go through replace_club_members()

-- Replace the whole member list in one go (moderators only).
-- rows: [{"member_no": "123", "full_name": "Jo Citizen", "is_current": true}, ...]
create or replace function public.replace_club_members(rows jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not public.is_moderator() then
    raise exception 'Only moderators can update the member list.';
  end if;
  if jsonb_typeof(rows) <> 'array' or jsonb_array_length(rows) = 0 then
    raise exception 'The member list is empty.';
  end if;

  drop table if exists pg_temp.incoming;
  create temp table incoming on commit drop as
    select public.normalise_member_no(r ->> 'member_no') as member_no,
           regexp_replace(btrim(coalesce(r ->> 'full_name', '')), '\s+', ' ', 'g') as full_name,
           coalesce((r ->> 'is_current')::boolean, true) as is_current
    from jsonb_array_elements(rows) r;

  if exists (select 1 from incoming where member_no is null or member_no !~ '^[A-Z0-9-]{1,20}$' or full_name = '') then
    raise exception 'Some rows are missing a valid member number or name.';
  end if;
  if exists (select member_no from incoming group by member_no having count(*) > 1) then
    raise exception 'Member number % appears more than once.',
      (select member_no from incoming group by member_no having count(*) > 1 limit 1);
  end if;

  delete from public.club_members;
  insert into public.club_members (member_no, full_name, is_current, updated_at)
    select member_no, left(full_name, 100), is_current, now() from incoming;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.replace_club_members(jsonb) from public, anon;
grant execute on function public.replace_club_members(jsonb) to authenticated;
grant execute on function public.is_moderator() to authenticated;

-- ---------------------------------------------------------------------
-- 4. Settings (blank = switched off)
--    brevo_guest_list_id: the number of a Brevo contact list, e.g. '7'
--      (Brevo → Contacts → Lists → the ID column).
--    guest_keep_months: delete sign-ins older than this many months
--      (default 13, so at least 12 months are kept; '' = never delete).
-- ---------------------------------------------------------------------
insert into public.app_settings (key, value) values
  ('brevo_guest_list_id', ''),
  ('guest_keep_months',   '13')
on conflict (key) do nothing;
-- Upgrade from version 1's default of 12 months
update public.app_settings set value = '13' where key = 'guest_keep_months' and value = '12';

-- ---------------------------------------------------------------------
-- 5. Opted-in guests → Brevo contact list (uses the Brevo key in Vault)
-- ---------------------------------------------------------------------
create or replace function public.guest_visits_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  api_key text;
  list_id text := nullif(btrim(coalesce(public.setting('brevo_guest_list_id'), '')), '');
  first_name text := split_part(new.guest_name, ' ', 1);
  last_name  text := nullif(btrim(substr(new.guest_name, length(split_part(new.guest_name, ' ', 1)) + 1)), '');
begin
  if not new.opt_in or new.email is null or list_id is null or list_id !~ '^\d+$' then
    return null;
  end if;
  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'brevo_api_key' limit 1;
  if api_key is null then
    return null;
  end if;

  perform net.http_post(
    url     := 'https://api.brevo.com/v3/contacts',
    headers := jsonb_build_object('api-key', api_key, 'content-type', 'application/json', 'accept', 'application/json'),
    body    := jsonb_build_object(
                 'email', new.email,
                 'listIds', jsonb_build_array(list_id::int),
                 'updateEnabled', true,
                 'attributes', jsonb_strip_nulls(jsonb_build_object('FIRSTNAME', first_name, 'LASTNAME', last_name))));
  return null;
end $$;

drop trigger if exists guest_visits_after_insert on public.guest_visits;
create trigger guest_visits_after_insert after insert on public.guest_visits
  for each row execute function public.guest_visits_after_insert();

-- ---------------------------------------------------------------------
-- 6. Nightly clean-up of old sign-ins (13 months by default)
-- ---------------------------------------------------------------------
create or replace function public.guest_register_cleanup()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  months text := nullif(btrim(coalesce(public.setting('guest_keep_months'), '')), '');
  n integer := 0;
begin
  if months is null or months !~ '^\d+$' or months::int < 1 then
    return 0;   -- switched off: keep everything
  end if;
  delete from public.guest_visits where visit_date < (current_date - make_interval(months => months::int));
  get diagnostics n = row_count;
  return n;
end $$;

select cron.schedule('guest-register-cleanup', '45 17 * * *', 'select public.guest_register_cleanup()');  -- ~4:45am

-- ---------------------------------------------------------------------
-- 7. Quick check
-- ---------------------------------------------------------------------
select (select count(*) from public.guest_visits)                       as sign_ins,
       (select count(*) from public.club_members where is_current)      as current_members_on_list,
       (select value from public.app_settings where key = 'guest_keep_months') as keep_months;
