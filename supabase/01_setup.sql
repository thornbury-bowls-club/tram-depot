-- =====================================================================
-- The Tram Depot  ·  Thornbury Bowls Club Marketplace
-- Database set-up script for Supabase
--
-- How to run: Supabase dashboard → SQL Editor → New query → paste this
-- whole file → Run. It is safe to run again; it updates what exists.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Extensions (scheduled jobs, outbound web requests for email)
-- ---------------------------------------------------------------------
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- ---------------------------------------------------------------------
-- 1. Settings
-- ---------------------------------------------------------------------
create table if not exists public.app_settings (
  key   text primary key,
  value text not null
);

insert into public.app_settings (key, value) values
  ('site_url',     'https://tram-depot.pages.dev'),
  ('project_url',  'https://voaezublshumlcszutgo.supabase.co'),
  ('sender_email', 'depot@thornburybowls.com.au'),
  ('sender_name',  'The Tram Depot')
on conflict (key) do nothing;

create or replace function public.setting(p_key text)
returns text language sql stable security definer set search_path = '' as $$
  select value from public.app_settings where key = p_key
$$;

-- ---------------------------------------------------------------------
-- 2. Helpers
-- ---------------------------------------------------------------------

-- "Jo Sutherland" -> "Jo S."
create or replace function public.short_name(full_name text)
returns text language plpgsql immutable set search_path = '' as $$
declare parts text[] := regexp_split_to_array(btrim(coalesce(full_name, '')), '\s+');
begin
  if coalesce(array_length(parts, 1), 0) = 0 or parts[1] = '' then return 'Member'; end if;
  if array_length(parts, 1) = 1 then return parts[1]; end if;
  return parts[1] || ' ' || upper(left(parts[array_length(parts, 1)], 1)) || '.';
end $$;

create or replace function public.html_escape(t text)
returns text language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;')
$$;

-- ---------------------------------------------------------------------
-- 3. Members
-- ---------------------------------------------------------------------
create table if not exists public.members (
  id           uuid primary key default gen_random_uuid(),
  email        text not null unique check (email = lower(btrim(email)) and email like '%_@_%.__%'),
  full_name    text not null check (length(btrim(full_name)) between 1 and 100),
  role         text not null default 'member' check (role in ('member', 'moderator')),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Nicknames (added Dec 2026). Shown on posts as e.g. "Monty (Paul M.)".
alter table public.members add column if not exists nickname text;
do $$ begin
  alter table public.members add constraint members_nickname_check
    check (nickname is null or nickname ~ '^[A-Za-zÀ-ÿ0-9'' .-]{2,30}$');
exception when duplicate_object then null; end $$;

create or replace function public.display_label(full_name text, nickname text)
returns text language sql immutable set search_path = '' as $$
  select case when nullif(btrim(coalesce(nickname, '')), '') is null then public.short_name(full_name)
              else btrim(nickname) || ' (' || public.short_name(full_name) || ')' end
$$;

-- The name shown on posts: worked out from name and nickname (switched over once)
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'members' and column_name = 'display_name'
                   and generation_expression like '%display_label%') then
    alter table public.members drop column if exists display_name;
    alter table public.members add column display_name text
      generated always as (public.display_label(full_name, nickname)) stored;
  end if;
end $$;

-- Current signed-in member (null if not signed in, not a member, or removed)
create or replace function public.me()
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.members
  where email = lower(coalesce(auth.jwt() ->> 'email', '')) and active
$$;

create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members
                 where email = lower(coalesce(auth.jwt() ->> 'email', '')) and active)
$$;

create or replace function public.is_moderator()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members
                 where email = lower(coalesce(auth.jwt() ->> 'email', '')) and active and role = 'moderator')
$$;

create or replace function public.members_before_write()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.email := lower(btrim(new.email));
  new.full_name := btrim(new.full_name);
  new.nickname := nullif(regexp_replace(btrim(coalesce(new.nickname, '')), '\s+', ' ', 'g'), '');
  new.updated_at := now();
  if tg_op = 'UPDATE'
     and old.role = 'moderator' and old.active
     and (new.role <> 'moderator' or not new.active)
     and not exists (select 1 from public.members m
                     where m.role = 'moderator' and m.active and m.id <> old.id) then
    raise exception 'The Depot needs at least one active moderator.';
  end if;
  return new;
end $$;

drop trigger if exists members_before_write on public.members;
create trigger members_before_write before insert or update on public.members
  for each row execute function public.members_before_write();

-- When a member's shown name changes (name or nickname), update it on all their posts
create or replace function public.members_after_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.display_name is distinct from old.display_name then
    update public.listings  set seller_name = new.display_name
     where seller_id = new.id and seller_name is distinct from new.display_name;
    update public.questions set asker_name = new.display_name
     where asker_id = new.id and asker_name is distinct from new.display_name;
  end if;
  return new;
end $$;

drop trigger if exists members_after_update on public.members;
create trigger members_after_update after update on public.members
  for each row execute function public.members_after_update();

-- A member sets or clears their own nickname (returns their new shown name)
create or replace function public.set_my_nickname(p_nickname text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  mid uuid := public.me();
  n text := nullif(regexp_replace(btrim(coalesce(p_nickname, '')), '\s+', ' ', 'g'), '');
  shown text;
begin
  if mid is null then
    raise exception 'Sign in again to change your nickname.';
  end if;
  if n is not null and n !~ '^[A-Za-zÀ-ÿ0-9'' .-]{2,30}$' then
    raise exception 'Nicknames can be 2 to 30 characters: letters, numbers, spaces, hyphens, full stops or apostrophes.';
  end if;
  update public.members set nickname = n where id = mid returning display_name into shown;
  return shown;
end $$;

-- ---------------------------------------------------------------------
-- 4. Listings
-- ---------------------------------------------------------------------
create table if not exists public.listings (
  id               uuid primary key default gen_random_uuid(),
  seller_id        uuid not null default public.me() references public.members (id) on delete restrict,
  seller_name      text not null default '',
  section          text not null check (section in ('market', 'bowlers', 'social')),
  category         text not null,
  type             text not null default 'sale' check (type in ('sale', 'wanted')),
  price_type       text check (price_type in ('amount', 'free', 'offers')),
  price            numeric(10, 2),
  title            text not null check (length(btrim(title)) between 1 and 80),
  description      text not null check (length(btrim(description)) between 1 and 1500),
  event_at         timestamptz,
  spots            smallint check (spots between 1 and 12),
  position         text check (position in ('Any', 'Lead', 'Second', 'Third', 'Skip')),
  location         text check (length(location) <= 100),
  status           text not null default 'active' check (status in ('active', 'sold', 'hidden')),
  sold_at          timestamptz,
  expires_at       timestamptz not null default now() + interval '30 days',
  reminder_sent_at timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint listing_category check (
       (section = 'market'  and category in ('bowls', 'food', 'furniture', 'craft', 'services', 'other'))
    or (section = 'bowlers' and category in ('socialbowls', 'tournament'))
    or (section = 'social'  and category = 'social')),
  constraint listing_market_fields check (
    section <> 'market' or (
      event_at is null and price_type is not null
      and ((price_type = 'amount') = (price is not null and price > 0 and price < 100000))
      and (price_type = 'amount' or price is null))),
  constraint listing_event_fields check (
    section = 'market' or (event_at is not null and type = 'sale' and price_type is null and price is null)),
  constraint listing_bowlers_fields check (
    section = 'bowlers' or (spots is null and position is null))
);

create index if not exists listings_browse_idx on public.listings (section, status, expires_at);
create index if not exists listings_seller_idx on public.listings (seller_id);

create or replace function public.listings_before_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  is_mod boolean := public.is_moderator();
  from_api boolean := current_user in ('authenticated', 'anon');
begin
  new.updated_at := now();

  if tg_op = 'INSERT' then
    new.seller_name := coalesce((select display_name from public.members where id = new.seller_id), 'Member');
    new.created_at := now();
    if from_api then
      new.status := 'active';
      new.sold_at := null;
      new.reminder_sent_at := null;
    end if;
  else
    if from_api then
      new.seller_id := old.seller_id;
      new.seller_name := old.seller_name;
      new.created_at := old.created_at;
      new.section := old.section;
      new.reminder_sent_at := case when new.expires_at is distinct from old.expires_at then null else old.reminder_sent_at end;
      if not is_mod and (new.status = 'hidden') <> (old.status = 'hidden') then
        raise exception 'Only a moderator can hide or restore a listing.';
      end if;
    end if;
  end if;

  -- Sold / found bookkeeping
  if new.status = 'sold' and (tg_op = 'INSERT' or old.status <> 'sold') then
    new.sold_at := now();
  elsif new.status <> 'sold' then
    new.sold_at := null;
  end if;

  -- Expiry rules
  if new.section = 'market' then
    if from_api and (tg_op = 'INSERT' or new.expires_at is distinct from old.expires_at) then
      if new.expires_at > now() + interval '366 days' then
        raise exception 'A listing can run for at most 12 months.';
      elsif new.expires_at < now() + interval '1 hour' then
        raise exception 'Choose an expiry date in the future.';
      end if;
    end if;
  else
    -- Event posts come down at the end of the day after the event (Melbourne time)
    new.expires_at := (((new.event_at at time zone 'Australia/Melbourne')::date + 2)::timestamp)
                      at time zone 'Australia/Melbourne';
    if from_api and (tg_op = 'INSERT' or new.event_at is distinct from old.event_at)
       and new.event_at < now() - interval '12 hours' then
      raise exception 'Choose an event date that hasn''t passed.';
    end if;
  end if;

  return new;
end $$;

drop trigger if exists listings_before_write on public.listings;
create trigger listings_before_write before insert or update on public.listings
  for each row execute function public.listings_before_write();

-- ---------------------------------------------------------------------
-- 5. Photos (files live in the private "photos" storage bucket)
-- ---------------------------------------------------------------------
create table if not exists public.photos (
  id         uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  path       text not null,          -- full-size image
  thumb_path text not null,          -- small image for the browse grid
  position   smallint not null check (position between 0 and 3),
  created_at timestamptz not null default now(),
  unique (listing_id, position)
);
create index if not exists photos_listing_idx on public.photos (listing_id);

-- Files of deleted photos are queued here and removed from storage hourly
create table if not exists public.storage_trash (
  path      text primary key,
  queued_at timestamptz not null default now()
);

create or replace function public.photos_after_delete()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.storage_trash (path) values (old.path), (old.thumb_path) on conflict do nothing;
  return old;
end $$;

drop trigger if exists photos_after_delete on public.photos;
create trigger photos_after_delete after delete on public.photos
  for each row execute function public.photos_after_delete();

-- ---------------------------------------------------------------------
-- 6. Questions (public Q&A)
-- ---------------------------------------------------------------------
create table if not exists public.questions (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.listings (id) on delete cascade,
  asker_id    uuid not null default public.me() references public.members (id) on delete restrict,
  asker_name  text not null default '',
  body        text not null check (length(btrim(body)) between 1 and 300),
  answer      text check (length(btrim(answer)) between 1 and 1000),
  answered_at timestamptz,
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists questions_listing_idx on public.questions (listing_id);
alter table public.questions add column if not exists body_edited_at timestamptz;
alter table public.questions add column if not exists answer_edited_at timestamptz;

create or replace function public.questions_before_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  from_api boolean := current_user in ('authenticated', 'anon');
  is_mod boolean := public.is_moderator();
  is_owner boolean;
  is_asker boolean;
begin
  if tg_op = 'INSERT' then
    new.asker_name := coalesce((select display_name from public.members where id = new.asker_id), 'Member');
    new.created_at := now();
    if from_api then
      new.answer := null;
      new.answered_at := null;
      new.hidden := false;
      new.body_edited_at := null;
      new.answer_edited_at := null;
    end if;
    return new;
  end if;

  if from_api then
    select l.seller_id = public.me() into is_owner from public.listings l where l.id = old.listing_id;
    is_asker := old.asker_id = public.me();
    new.listing_id := old.listing_id;
    new.asker_id := old.asker_id;
    new.asker_name := old.asker_name;
    new.created_at := old.created_at;
    new.answered_at := old.answered_at;
    new.body_edited_at := old.body_edited_at;
    new.answer_edited_at := old.answer_edited_at;

    -- The asker may edit their question until it is answered
    if new.body is distinct from old.body then
      if not coalesce(is_asker, false) then
        new.body := old.body;
      elsif old.answer is not null then
        raise exception 'This question has been answered, so it can''t be edited. You can delete it instead.';
      elsif old.hidden then
        raise exception 'A moderator has hidden this question, so it can''t be edited.';
      else
        new.body := btrim(new.body);
        new.body_edited_at := now();
      end if;
    end if;

    -- Only the seller may answer, change or remove the answer
    if not coalesce(is_owner, false) then
      new.answer := old.answer;
    end if;
    if not is_mod then
      new.hidden := old.hidden;
    end if;
  end if;

  if new.answer is distinct from old.answer then
    if new.answer is null then
      new.answered_at := null;
      new.answer_edited_at := null;
    elsif old.answer is null then
      new.answered_at := now();
      new.answer_edited_at := null;
    else
      new.answer_edited_at := now();
    end if;
  end if;
  return new;
end $$;

drop trigger if exists questions_before_write on public.questions;
create trigger questions_before_write before insert or update on public.questions
  for each row execute function public.questions_before_write();

-- ---------------------------------------------------------------------
-- 7. Reports (members flag a listing for the moderators)
-- ---------------------------------------------------------------------
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.listings (id) on delete cascade,
  reporter_id uuid not null default public.me() references public.members (id) on delete restrict,
  reason      text not null default 'No reason given' check (length(reason) <= 300),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists reports_listing_idx on public.reports (listing_id);

-- ---------------------------------------------------------------------
-- 8. Security rules (row level security)
-- ---------------------------------------------------------------------
alter table public.app_settings  enable row level security;
alter table public.members       enable row level security;
alter table public.listings      enable row level security;
alter table public.photos        enable row level security;
alter table public.questions     enable row level security;
alter table public.reports       enable row level security;
alter table public.storage_trash enable row level security;   -- no policies: not reachable from the website

-- Settings: readable by members
drop policy if exists settings_read on public.app_settings;
create policy settings_read on public.app_settings for select to authenticated
  using ((select public.is_member()));

-- Members: you see your own record; moderators see and manage everyone
drop policy if exists members_read on public.members;
create policy members_read on public.members for select to authenticated
  using (email = lower(coalesce((select auth.jwt() ->> 'email'), '')) or (select public.is_moderator()));

drop policy if exists members_insert on public.members;
create policy members_insert on public.members for insert to authenticated
  with check ((select public.is_moderator()));

drop policy if exists members_update on public.members;
create policy members_update on public.members for update to authenticated
  using ((select public.is_moderator())) with check ((select public.is_moderator()));

-- Listings
drop policy if exists listings_read on public.listings;
create policy listings_read on public.listings for select to authenticated
  using (
    (select public.is_member()) and (
         seller_id = (select public.me())
      or (select public.is_moderator())
      or (status = 'active' and expires_at > now())
      or (status = 'sold' and sold_at > now() - interval '3 days')
    ));

drop policy if exists listings_insert on public.listings;
create policy listings_insert on public.listings for insert to authenticated
  with check ((select public.is_member()) and seller_id = (select public.me()));

drop policy if exists listings_update on public.listings;
create policy listings_update on public.listings for update to authenticated
  using (seller_id = (select public.me()) or (select public.is_moderator()))
  with check (seller_id = (select public.me()) or (select public.is_moderator()));

drop policy if exists listings_delete on public.listings;
create policy listings_delete on public.listings for delete to authenticated
  using (seller_id = (select public.me()) or (select public.is_moderator()));

-- Photos: visible when the listing is visible; managed by the listing's owner (or a moderator)
drop policy if exists photos_read on public.photos;
create policy photos_read on public.photos for select to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id));

drop policy if exists photos_insert on public.photos;
create policy photos_insert on public.photos for insert to authenticated
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = (select public.me()))
              and split_part(path, '/', 1) = (select public.me())::text
              and split_part(thumb_path, '/', 1) = (select public.me())::text);

drop policy if exists photos_update on public.photos;
create policy photos_update on public.photos for update to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = (select public.me())));

drop policy if exists photos_delete on public.photos;
create policy photos_delete on public.photos for delete to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id
                 and (l.seller_id = (select public.me()) or (select public.is_moderator()))));

-- Questions
drop policy if exists questions_read on public.questions;
create policy questions_read on public.questions for select to authenticated
  using (
    exists (select 1 from public.listings l where l.id = listing_id)
    and (not hidden
         or (select public.is_moderator())
         or exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = (select public.me()))));

drop policy if exists questions_insert on public.questions;
create policy questions_insert on public.questions for insert to authenticated
  with check (
    asker_id = (select public.me())
    and exists (select 1 from public.listings l
                where l.id = listing_id and l.status = 'active' and l.expires_at > now()
                  and l.seller_id <> (select public.me())));

drop policy if exists questions_update on public.questions;
create policy questions_update on public.questions for update to authenticated
  using ((select public.is_moderator())
         or asker_id = (select public.me())
         or exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = (select public.me())));

drop policy if exists questions_delete on public.questions;
create policy questions_delete on public.questions for delete to authenticated
  using ((select public.is_moderator()) or asker_id = (select public.me()));

-- Reports: any member can report a listing they can see; only moderators read them
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = (select public.me())
              and exists (select 1 from public.listings l where l.id = listing_id));

drop policy if exists reports_moderate on public.reports;
create policy reports_moderate on public.reports for all to authenticated
  using ((select public.is_moderator())) with check ((select public.is_moderator()));

-- ---------------------------------------------------------------------
-- 9. Table access for the website (new tables are not exposed automatically)
-- ---------------------------------------------------------------------
revoke all on public.app_settings, public.members, public.listings, public.photos,
              public.questions, public.reports, public.storage_trash from anon, authenticated;

grant select                         on public.app_settings to authenticated;
grant select, insert, update         on public.members      to authenticated;
grant select, insert, update, delete on public.listings     to authenticated;
grant select, insert, update, delete on public.photos       to authenticated;
grant select, insert, update, delete on public.questions    to authenticated;
grant select, insert, update, delete on public.reports      to authenticated;

-- ---------------------------------------------------------------------
-- 10. Moderator tools: bulk member update from a CSV
--     p_rows = [{"name": "...", "email": "..."}, ...]
--     p_apply = false → preview only; true → make the changes
-- ---------------------------------------------------------------------
create or replace function public.member_import(p_rows jsonb, p_apply boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  result jsonb;
begin
  if not public.is_moderator() then
    raise exception 'Only a moderator can update the member list.';
  end if;

  create temporary table if not exists _incoming (email text primary key, full_name text) on commit drop;
  truncate _incoming;

  insert into _incoming (email, full_name)
  select distinct on (lower(btrim(r ->> 'email')))
         lower(btrim(r ->> 'email')), btrim(r ->> 'name')
  from jsonb_array_elements(p_rows) r
  where lower(btrim(r ->> 'email')) like '%_@_%.__%'
    and length(btrim(coalesce(r ->> 'name', ''))) between 1 and 100;

  select jsonb_build_object(
    'valid_rows',  (select count(*) from _incoming),
    'skipped_rows', jsonb_array_length(p_rows) - (select count(*) from _incoming),
    'new',         (select count(*) from _incoming i where not exists (select 1 from public.members m where m.email = i.email)),
    'restored',    (select count(*) from _incoming i join public.members m using (email) where not m.active),
    'renamed',     (select count(*) from _incoming i join public.members m using (email) where m.full_name <> i.full_name),
    'removed',     (select count(*) from public.members m where m.active and m.role <> 'moderator'
                      and not exists (select 1 from _incoming i where i.email = m.email)),
    'removed_names', coalesce((select jsonb_agg(m.full_name order by m.full_name) from public.members m
                      where m.active and m.role <> 'moderator'
                        and not exists (select 1 from _incoming i where i.email = m.email)), '[]'::jsonb),
    'applied',     p_apply
  ) into result;

  if p_apply then
    if (select count(*) from _incoming) = 0 then
      raise exception 'No valid rows found, so nothing was changed.';
    end if;
    insert into public.members (email, full_name)
    select email, full_name from _incoming
    on conflict (email) do update set full_name = excluded.full_name, active = true;

    update public.members m set active = false
    where m.active and m.role <> 'moderator'
      and not exists (select 1 from _incoming i where i.email = m.email);
  end if;

  return result;
end $$;

-- ---------------------------------------------------------------------
-- 11. Sign-in gate: only active members can be sent a sign-in code.
--     Turn it on in Authentication → Hooks → "Before User Created".
-- ---------------------------------------------------------------------
create or replace function public.hook_before_user_created(event jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.members
             where email = lower(btrim(coalesce(event -> 'user' ->> 'email', ''))) and active) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'message', 'That email isn''t on the member list. Check the spelling, or ask the club to update your details.',
    'http_code', 403));
end $$;

-- ---------------------------------------------------------------------
-- 12. Emails via Brevo (question alerts, expiry reminders)
--     Needs the Brevo API key saved in Vault (see 02_secrets.sql).
-- ---------------------------------------------------------------------
create or replace function public.send_email(p_to text, p_to_name text, p_subject text, p_body_html text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  api_key text;
  html text;
begin
  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'brevo_api_key' limit 1;
  if api_key is null or p_to is null then
    return;   -- email not set up yet: skip quietly
  end if;

  html := '<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#16203a">'
       || '<div style="background:#0f1f47;color:#ffffff;padding:16px 20px;font-size:20px;font-weight:bold;letter-spacing:1px">THE TRAM DEPOT</div>'
       || '<div style="padding:20px;font-size:16px;line-height:1.5">' || p_body_html || '</div>'
       || '<div style="padding:0 20px 20px;font-size:13px;color:#5a6379">Thornbury Bowls Club Marketplace · for members only</div></div>';

  perform net.http_post(
    url     := 'https://api.brevo.com/v3/smtp/email',
    headers := jsonb_build_object('api-key', api_key, 'content-type', 'application/json', 'accept', 'application/json'),
    body    := jsonb_build_object(
                 'sender', jsonb_build_object('email', public.setting('sender_email'), 'name', public.setting('sender_name')),
                 'to', jsonb_build_array(jsonb_build_object('email', p_to, 'name', coalesce(p_to_name, p_to))),
                 'subject', p_subject,
                 'htmlContent', html));
end $$;

create or replace function public.button_html(p_url text, p_label text)
returns text language sql immutable set search_path = '' as $$
  select '<p style="margin:24px 0"><a href="' || public.html_escape(p_url)
      || '" style="background:#ef7d1a;color:#1b1205;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">'
      || public.html_escape(p_label) || '</a></p>'
$$;

-- New question → email the seller
create or replace function public.questions_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  l record;
begin
  select li.id, li.title, m.email, m.full_name
    into l
    from public.listings li join public.members m on m.id = li.seller_id
   where li.id = new.listing_id and m.active;
  if not found then return new; end if;

  perform public.send_email(
    l.email, l.full_name,
    'New question about "' || l.title || '"',
    '<p>' || public.html_escape(new.asker_name) || ' asked about your listing <b>'
      || public.html_escape(l.title) || '</b>:</p>'
      || '<blockquote style="margin:0;padding:12px 16px;background:#eef0f6;border-radius:8px">'
      || public.html_escape(new.body) || '</blockquote>'
      || public.button_html(public.setting('site_url') || '/#listing-' || l.id, 'Answer it')
      || '<p style="font-size:14px;color:#5a6379">Questions and answers are visible to all members.</p>');
  return new;
end $$;

drop trigger if exists questions_after_insert on public.questions;
create trigger questions_after_insert after insert on public.questions
  for each row execute function public.questions_after_insert();

-- New report → email every active moderator
create or replace function public.reports_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  l record;
  reporter text;
  m record;
begin
  select li.id, li.title, li.seller_name into l from public.listings li where li.id = new.listing_id;
  if not found then return new; end if;
  select full_name into reporter from public.members where id = new.reporter_id;

  for m in select email, full_name from public.members where role = 'moderator' and active loop
    perform public.send_email(
      m.email, m.full_name,
      'Listing reported: "' || l.title || '"',
      '<p>' || public.html_escape(coalesce(reporter, 'A member')) || ' reported the listing <b>'
        || public.html_escape(l.title) || '</b> (posted by ' || public.html_escape(l.seller_name) || '):</p>'
        || '<blockquote style="margin:0;padding:12px 16px;background:#eef0f6;border-radius:8px">'
        || public.html_escape(new.reason) || '</blockquote>'
        || public.button_html(public.setting('site_url') || '/#listing-' || l.id, 'Review the listing')
        || '<p style="font-size:14px;color:#5a6379">You can hide it, delete it or dismiss the report from the Moderation page. '
        || 'You are getting this because you are a Tram Depot moderator.</p>');
  end loop;
  return new;
end $$;

drop trigger if exists reports_after_insert on public.reports;
create trigger reports_after_insert after insert on public.reports
  for each row execute function public.reports_after_insert();

-- Daily: remind sellers 3 days before a Marketplace listing expires
create or replace function public.send_expiry_reminders()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n integer := 0;
begin
  for r in
    select li.id, li.title, li.expires_at, m.email, m.full_name
      from public.listings li join public.members m on m.id = li.seller_id
     where li.section = 'market' and li.status = 'active' and m.active
       and li.reminder_sent_at is null
       and li.expires_at between now() + interval '2 days' and now() + interval '3 days'
       and li.expires_at > li.created_at + interval '6 days'
  loop
    perform public.send_email(
      r.email, r.full_name,
      'Your listing "' || r.title || '" ends soon',
      '<p>Your listing <b>' || public.html_escape(r.title) || '</b> comes down on '
        || to_char(r.expires_at at time zone 'Australia/Melbourne', 'FMDay FMDD FMMonth') || '.</p>'
        || '<p>Still available? Extend it from My listings. Sold? Mark it as sold so members know.</p>'
        || public.button_html(public.setting('site_url') || '/#mine', 'Open My listings'));
    update public.listings set reminder_sent_at = now() where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------------------------------------------------------------------
-- 13. Clean-up jobs
-- ---------------------------------------------------------------------

-- Delete listings 30 days after they expire or are marked sold
create or replace function public.daily_cleanup()
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from public.listings
   where expires_at < now() - interval '30 days'
      or (status = 'sold' and sold_at < now() - interval '30 days');
  get diagnostics n = row_count;
  return n;
end $$;

-- Remove deleted photos' files from storage (needs the service key in Vault)
create or replace function public.empty_storage_trash()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  k text;
  base text := public.setting('project_url');
  t record;
  n integer := 0;
begin
  select decrypted_secret into k from vault.decrypted_secrets where name = 'service_key' limit 1;
  if k is null or base is null then return 0; end if;

  for t in select path from public.storage_trash order by queued_at limit 500 loop
    perform net.http_delete(
      url     := base || '/storage/v1/object/photos/' || t.path,
      headers := jsonb_build_object('apikey', k)
                 || case when k like 'eyJ%' then jsonb_build_object('Authorization', 'Bearer ' || k) else '{}'::jsonb end);
    delete from public.storage_trash where path = t.path;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Weekly: use the Brevo API key once, read-only, so it never reaches
-- Brevo's 90-days-unused expiry during quiet periods
create or replace function public.brevo_keepalive()
returns void language plpgsql security definer set search_path = '' as $$
declare api_key text;
begin
  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'brevo_api_key' limit 1;
  if api_key is null then return; end if;
  perform net.http_get(
    url     := 'https://api.brevo.com/v3/smtp/statistics/aggregatedReport?days=1',
    headers := jsonb_build_object('api-key', api_key, 'accept', 'application/json'));
end $$;

-- Schedules (times in UTC; Melbourne is UTC+10/+11)
select cron.schedule('tram-depot-reminders', '0 23 * * *',  'select public.send_expiry_reminders()');  -- ~9–10am
select cron.schedule('tram-depot-cleanup',   '30 17 * * *', 'select public.daily_cleanup()');          -- ~3:30–4:30am
select cron.schedule('tram-depot-trash',     '15 * * * *',  'select public.empty_storage_trash()');    -- hourly
select cron.schedule('tram-depot-brevo-keepalive', '0 22 * * 0', 'select public.brevo_keepalive()');   -- weekly, Monday morning

-- ---------------------------------------------------------------------
-- 13b. Club calendar: a read-only copy of the members' Google calendar
--
-- Every 30 minutes the database downloads the calendar's private iCal
-- address (saved in Vault as calendar_ics_url, see 03_secrets.sql),
-- works out every event in the next 13 months (repeats, moved and
-- deleted repeats, all-day events) and replaces public.club_events.
-- Members read club_events; nobody can change it from the website.
--
-- Event types come from a tag in the event's description:
--   #bowls  #social  #club  #comp   (no tag: shown as Club)
--   #hide   keeps an event off the Depot altogether
-- ---------------------------------------------------------------------
create table if not exists public.club_events (
  id        bigint generated always as identity primary key,
  uid       text not null,
  starts_at timestamptz not null,
  ends_at   timestamptz not null,
  all_day   boolean not null default false,
  title     text not null,
  details   text not null default '',
  location  text not null default '',
  kind      text not null default 'club' check (kind in ('bowls', 'social', 'club', 'comp')),
  unique (uid, starts_at)
);
create index if not exists club_events_starts_idx on public.club_events (starts_at);

alter table public.club_events enable row level security;
drop policy if exists club_events_read on public.club_events;
create policy club_events_read on public.club_events for select to authenticated
  using ((select public.is_member()));
revoke all on public.club_events from anon, authenticated;
grant select on public.club_events to authenticated;

insert into public.app_settings (key, value) values
  ('calendar_tz', 'Australia/Melbourne'),
  ('calendar_request_id', ''),
  ('calendar_synced_at', ''),
  ('calendar_status', 'Not set up yet'),
  ('calendar_name', ''),
  ('calendar_count', '0')
on conflict (key) do nothing;

create or replace function public.set_setting(p_key text, p_value text)
returns void language sql security definer set search_path = '' as $$
  insert into public.app_settings (key, value) values (p_key, coalesce(p_value, ''))
  on conflict (key) do update set value = excluded.value
$$;

-- iCal text value: \n, \, \; and \\ escapes
create or replace function public.ics_unescape(v text)
returns text language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(replace(replace(coalesce(v, ''),
    '\\', chr(1)), '\n', E'\n'), '\N', E'\n'), '\,', ','), '\;', ';'), chr(1), '\')
$$;

-- Google keeps simple formatting as HTML; members see plain text
create or replace function public.html_to_text(v text)
returns text language plpgsql immutable set search_path = '' as $$
declare t text := coalesce(v, '');
begin
  if t !~ '<[a-zA-Z/!]' and t !~ '&[a-z#0-9]+;' then return btrim(t); end if;
  t := regexp_replace(t, '<br\s*/?>', E'\n', 'gi');
  t := regexp_replace(t, '</(p|div|li|h[1-6])>', E'\n', 'gi');
  t := regexp_replace(t, '<li[^>]*>', '• ', 'gi');
  t := regexp_replace(t, '<[^>]*>', '', 'g');
  t := replace(replace(replace(replace(replace(replace(t,
    '&nbsp;', ' '), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&');
  t := regexp_replace(t, E'\n{3,}', E'\n\n', 'g');
  return btrim(t);
end $$;

-- A date or date-time value → the local wall-clock time in the event's time zone.
-- p_params is the property's ;PARAM=… text. Returns null if it can't be read.
create or replace function public.ics_local(p_value text, p_params text, p_tz text, out local_ts timestamp, out is_date boolean)
language plpgsql stable set search_path = '' as $$
declare v text := btrim(coalesce(p_value, '')); tzid text;
begin
  is_date := v ~ '^\d{8}$' or coalesce(p_params, '') ~* 'VALUE=DATE(;|$)';
  if v ~ '^\d{8}$' then local_ts := to_date(v, 'YYYYMMDD')::timestamp; return; end if;
  if v !~ '^\d{8}T\d{6}Z?$' then local_ts := null; return; end if;
  if v like '%Z' then
    local_ts := (to_timestamp(left(v, 15), 'YYYYMMDD"T"HH24MISS')::timestamp at time zone 'UTC') at time zone p_tz;
  else
    tzid := substring(coalesce(p_params, '') from 'TZID="?([^;":]+)');
    local_ts := to_timestamp(v, 'YYYYMMDD"T"HH24MISS')::timestamp;
    if tzid is not null and tzid <> p_tz and exists (select 1 from pg_catalog.pg_timezone_names where name = tzid) then
      local_ts := (local_ts at time zone tzid) at time zone p_tz;
    end if;
  end if;
end $$;

-- The days of a month that match an RRULE's BYDAY / BYMONTHDAY parts
create or replace function public.rrule_month_days(p_month date, p_byday text[], p_bymonthday int[], p_default_day int)
returns setof date language plpgsql immutable set search_path = '' as $$
declare
  last_day date := (date_trunc('month', p_month) + interval '1 month - 1 day')::date;
  first_day date := date_trunc('month', p_month)::date;
  d text; n int; wd int; dd date; k int; m text[];
begin
  if p_bymonthday is not null then
    foreach n in array p_bymonthday loop
      dd := case when n > 0 then first_day + (n - 1) else last_day + (n + 1) end;
      if dd between first_day and last_day then return next dd; end if;
    end loop;
    return;
  end if;
  if p_byday is not null then
    foreach d in array p_byday loop
      m := regexp_match(d, '^([+-]?\d{1,2})?(MO|TU|WE|TH|FR|SA|SU)$');
      if m is null then continue; end if;
      wd := array_position(array['SU','MO','TU','WE','TH','FR','SA'], m[2]) - 1;
      if m[1] is null then
        for dd in select g::date from generate_series(first_day, last_day, interval '1 day') g where extract(dow from g) = wd loop
          return next dd;
        end loop;
      else
        k := m[1]::int;
        if k > 0 then dd := first_day + ((wd - extract(dow from first_day)::int + 7) % 7) + (k - 1) * 7;
        else dd := last_day - ((extract(dow from last_day)::int - wd + 7) % 7) + (k + 1) * 7; end if;
        if dd between first_day and last_day then return next dd; end if;
      end if;
    end loop;
    return;
  end if;
  if p_default_day <= extract(day from last_day) then return next first_day + (p_default_day - 1); end if;
end $$;

-- Every start (local wall-clock time) of a repeating event, from its first
-- start up to p_until_local. Handles FREQ DAILY/WEEKLY/MONTHLY/YEARLY with
-- INTERVAL, COUNT, UNTIL, BYDAY, BYMONTHDAY, BYMONTH and BYSETPOS.
create or replace function public.rrule_starts(p_start timestamp, p_rule text, p_tz text, p_until_local timestamp)
returns setof timestamp language plpgsql stable set search_path = '' as $$
declare
  parts jsonb := '{}'; kv text[]; p text;
  freq text; intv int; cnt int; until_local timestamp; byday text[]; bymd int[]; bymonth int[]; setpos int[];
  wkst int; t time := p_start::time; made int := 0; k int := 0; guard int := 0;
  cands timestamp[]; c timestamp; base date; dd date; m int;
begin
  foreach p in array string_to_array(upper(coalesce(p_rule, '')), ';') loop
    kv := regexp_match(p, '^([A-Z]+)=(.*)$');
    if kv is not null then parts := parts || jsonb_build_object(kv[1], kv[2]); end if;
  end loop;
  freq := parts->>'FREQ';
  intv := greatest(coalesce((parts->>'INTERVAL')::int, 1), 1);
  cnt := (parts->>'COUNT')::int;
  if parts ? 'UNTIL' then
    if parts->>'UNTIL' ~ '^\d{8}$' then until_local := to_date(parts->>'UNTIL', 'YYYYMMDD') + time '23:59:59';
    else until_local := (public.ics_local(parts->>'UNTIL', '', p_tz)).local_ts; end if;
  end if;
  byday := case when parts ? 'BYDAY' then string_to_array(parts->>'BYDAY', ',') end;
  bymd := case when parts ? 'BYMONTHDAY' then string_to_array(parts->>'BYMONTHDAY', ',')::int[] end;
  bymonth := case when parts ? 'BYMONTH' then string_to_array(parts->>'BYMONTH', ',')::int[] end;
  setpos := case when parts ? 'BYSETPOS' then string_to_array(parts->>'BYSETPOS', ',')::int[] end;
  wkst := coalesce(array_position(array['SU','MO','TU','WE','TH','FR','SA'], parts->>'WKST') - 1, 1);

  if freq is null or freq not in ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY') then
    return next p_start; return;   -- unknown rule: show the first one only
  end if;

  loop
    guard := guard + 1; exit when guard > 5000;
    cands := '{}';
    if freq = 'DAILY' then
      c := p_start + make_interval(days => k * intv);
      if (byday is null or exists (select 1 from unnest(byday) b where right(b, 2) = (array['SU','MO','TU','WE','TH','FR','SA'])[extract(dow from c)::int + 1]))
         and (bymonth is null or extract(month from c)::int = any (bymonth)) then cands := array[c]; end if;
      base := c::date;
    elsif freq = 'WEEKLY' then
      base := p_start::date - ((extract(dow from p_start)::int - wkst + 7) % 7) + k * 7 * intv;
      select coalesce(array_agg(x order by x), '{}') into cands from (
        select (base + ((wd - wkst + 7) % 7)) + t as x
        from unnest(coalesce(byday, array[(array['SU','MO','TU','WE','TH','FR','SA'])[extract(dow from p_start)::int + 1]])) b,
             lateral (select array_position(array['SU','MO','TU','WE','TH','FR','SA'], right(b, 2)) - 1 as wd) w
        where w.wd is not null) s
      where bymonth is null or extract(month from s.x)::int = any (bymonth);
    elsif freq = 'MONTHLY' then
      base := (date_trunc('month', p_start) + make_interval(months => k * intv))::date;
      if bymonth is null or extract(month from base)::int = any (bymonth) then
        select coalesce(array_agg(x order by x), '{}') into cands
          from (select distinct d + t as x from public.rrule_month_days(base, byday, bymd, extract(day from p_start)::int) d) s;
      end if;
    else -- YEARLY
      base := (date_trunc('year', p_start) + make_interval(years => k * intv))::date;
      select coalesce(array_agg(x order by x), '{}') into cands from (
        select distinct d + t as x
        from unnest(coalesce(bymonth, array[extract(month from p_start)::int])) mo,
             lateral public.rrule_month_days(make_date(extract(year from base)::int, mo, 1),
               byday, case when bymd is null and byday is null then array[extract(day from p_start)::int] else bymd end,
               extract(day from p_start)::int) d) s;
    end if;

    if setpos is not null and array_length(cands, 1) > 0 then
      select coalesce(array_agg(cands[case when sp > 0 then sp else array_length(cands, 1) + sp + 1 end] order by sp), '{}')
        into cands from unnest(setpos) sp
        where abs(sp) between 1 and array_length(cands, 1);
    end if;

    foreach c in array cands loop
      continue when c < p_start;
      if until_local is not null and c > until_local then return; end if;
      if c > p_until_local then return; end if;
      made := made + 1;
      return next c;
      if cnt is not null and made >= cnt then return; end if;
    end loop;
    if base > p_until_local::date + 1 then return; end if;
    k := k + 1;
  end loop;
end $$;

-- Read a whole iCal file and replace public.club_events with its events
-- from 31 days ago to 13 months ahead. Returns the number of events.
create or replace function public.calendar_apply(p_ics text)
returns int language plpgsql security definer set search_path = '' as $$
declare
  tz text := coalesce(nullif(public.setting('calendar_tz'), ''), 'Australia/Melbourne');
  win_from timestamptz := now() - interval '31 days';
  win_to   timestamptz := now() + interval '13 months';
  txt text; blk text; ln text; m text[]; ev jsonb; nm text; n int;
  st record; en record; dur interval; is_all boolean; s timestamp; e timestamp; ex timestamptz;
  descr text; ekind text; rid timestamptz;
begin
  txt := regexp_replace(replace(coalesce(p_ics, ''), E'\r\n', E'\n'), E'\n[ \t]', '', 'g');
  if txt !~ 'BEGIN:VCALENDAR' then raise exception 'Not a calendar file'; end if;

  create temp table if not exists _cal_ev (uid text, recid timestamptz, recid_date date, props jsonb) on commit drop;
  create temp table if not exists _cal_out (uid text, recid timestamptz, starts_at timestamptz, ends_at timestamptz,
    all_day boolean, title text, details text, location text, kind text, cancelled boolean) on commit drop;
  truncate _cal_ev; truncate _cal_out;

  -- 1. split into events; each property kept as {"NAME": [[params, value], …]}
  for blk in select x[1] from regexp_matches(txt, 'BEGIN:VEVENT\n(.*?)\nEND:VEVENT', 'g') x loop
    ev := '{}';
    foreach ln in array string_to_array(blk, E'\n') loop
      m := regexp_match(ln, '^([A-Za-z0-9-]+)((?:;[^:;]+=(?:"[^"]*"|[^:;]*))*):(.*)$');
      continue when m is null;
      nm := upper(m[1]);
      ev := jsonb_set(ev, array[nm], coalesce(ev->nm, '[]') || jsonb_build_array(jsonb_build_array(coalesce(m[2], ''), m[3])));
    end loop;
    continue when ev->'UID' is null or ev->'DTSTART' is null;
    insert into _cal_ev values (ev->'UID'->0->>1,
      case when ev ? 'RECURRENCE-ID' then
        (select r.local_ts at time zone tz from public.ics_local(ev->'RECURRENCE-ID'->0->>1, ev->'RECURRENCE-ID'->0->>0, tz) r) end,
      null, ev);
  end loop;

  -- 2. every instance of every event
  for ev, blk, rid in select props, uid, recid from _cal_ev order by recid nulls first loop
    select * into st from public.ics_local(ev->'DTSTART'->0->>1, ev->'DTSTART'->0->>0, tz);
    continue when st.local_ts is null;
    is_all := st.is_date;
    if ev ? 'DTEND' then
      select * into en from public.ics_local(ev->'DTEND'->0->>1, ev->'DTEND'->0->>0, tz);
      dur := coalesce(en.local_ts - st.local_ts, interval '0');
    elsif ev ? 'DURATION' then
      begin dur := (ev->'DURATION'->0->>1)::interval; exception when others then dur := interval '0'; end;
    else dur := case when is_all then interval '1 day' else interval '0' end;
    end if;
    if dur < interval '0' then dur := interval '0'; end if;

    descr := public.html_to_text(public.ics_unescape(ev->'DESCRIPTION'->0->>1));
    continue when descr ~* '(^|\s)#hide\M';
    ekind := lower(substring(descr from '(?i)#(bowls|social|club|comp)\M'));
    descr := btrim(regexp_replace(descr, '(?i)(^|\s)#(bowls|social|club|comp)\M', '\1', 'g'));

    for s in
      select x from public.rrule_starts(st.local_ts, ev->'RRULE'->0->>1, tz, (win_to at time zone tz)) x
      where ev ? 'RRULE' and not ev ? 'RECURRENCE-ID'
      union all select st.local_ts where not (ev ? 'RRULE') or ev ? 'RECURRENCE-ID'
      union select r.local_ts from jsonb_array_elements(coalesce(ev->'RDATE', '[]')) rd,
        lateral unnest(string_to_array(rd->>1, ',')) v, lateral public.ics_local(v, rd->>0, tz) r
        where r.local_ts is not null and not ev ? 'RECURRENCE-ID'
    loop
      e := s + dur;
      insert into _cal_out values (blk, rid,
        s at time zone tz, e at time zone tz, is_all,
        coalesce(nullif(btrim(public.ics_unescape(ev->'SUMMARY'->0->>1)), ''), '(No title)'),
        coalesce(descr, ''), btrim(public.ics_unescape(ev->'LOCATION'->0->>1)), coalesce(ekind, 'club'),
        upper(coalesce(ev->'STATUS'->0->>1, '')) = 'CANCELLED');
    end loop;

    -- deleted repeats
    if not ev ? 'RECURRENCE-ID' then
      for ex in select r.local_ts at time zone tz
                from jsonb_array_elements(coalesce(ev->'EXDATE', '[]')) xd,
                     lateral unnest(string_to_array(xd->>1, ',')) v, lateral public.ics_local(v, xd->>0, tz) r
                where r.local_ts is not null loop
        delete from _cal_out where uid = blk and recid is null and (starts_at = ex or (all_day and (starts_at at time zone tz)::date = (ex at time zone tz)::date));
      end loop;
    end if;
  end loop;

  -- 3. a moved or cancelled single repeat replaces the original one
  delete from _cal_out o using _cal_out c
   where o.recid is null and c.recid is not null and o.uid = c.uid
     and (o.starts_at = c.recid or (o.all_day and (o.starts_at at time zone tz)::date = (c.recid at time zone tz)::date));

  delete from public.club_events where true;
  insert into public.club_events (uid, starts_at, ends_at, all_day, title, details, location, kind)
  select distinct on (uid, starts_at) uid, starts_at, ends_at, all_day, left(title, 200), left(details, 2000), left(location, 300), kind
    from _cal_out
   where not cancelled and ends_at >= win_from and starts_at <= win_to
   order by uid, starts_at, recid nulls last;
  get diagnostics n = row_count;

  perform public.set_setting('calendar_name', btrim(public.ics_unescape(substring(txt from E'X-WR-CALNAME:([^\n]*)'))));
  return n;
end $$;

-- Ask for the calendar file (the answer arrives a few seconds later)
create or replace function public.calendar_fetch()
returns void language plpgsql security definer set search_path = '' as $$
declare url text; req bigint;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'calendar_ics_url' limit 1;
  if url is null or url !~ '^https://' then
    perform public.set_setting('calendar_status', 'No calendar address saved yet');
    return;
  end if;
  req := net.http_get(url := url, timeout_milliseconds := 20000);
  perform public.set_setting('calendar_request_id', req::text);
end $$;

-- Pick up the calendar file and update club_events
create or replace function public.calendar_process()
returns text language plpgsql security definer set search_path = '' as $$
declare req bigint := nullif(public.setting('calendar_request_id'), '')::bigint; r record; n int;
begin
  if req is null then return 'nothing to do'; end if;
  select status_code, content, timed_out, error_msg into r from net._http_response where id = req;
  if not found then return 'waiting'; end if;
  perform public.set_setting('calendar_request_id', '');
  if r.status_code = 200 and r.content like 'BEGIN:VCALENDAR%' then
    begin
      n := public.calendar_apply(r.content);
      perform public.set_setting('calendar_synced_at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
      perform public.set_setting('calendar_count', n::text);
      perform public.set_setting('calendar_status', 'ok');
      return 'ok: ' || n || ' events';
    exception when others then
      perform public.set_setting('calendar_status', 'Could not read the calendar: ' || left(sqlerrm, 200));
      return 'error';
    end;
  end if;
  perform public.set_setting('calendar_status', case
    when r.timed_out then 'Google did not answer in time'
    when r.status_code in (401, 403, 404) then 'Google refused the calendar address (HTTP ' || r.status_code || '). It may have been reset: save the new secret address.'
    when r.status_code is null then 'Could not reach Google: ' || coalesce(left(r.error_msg, 150), 'unknown error')
    else 'Google answered HTTP ' || r.status_code end);
  return 'error';
end $$;

-- Moderators: "Update now" button
create or replace function public.calendar_sync_now()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_moderator() then raise exception 'Only moderators can do that'; end if;
  perform public.calendar_fetch();
end $$;

select cron.schedule('tram-depot-calendar-fetch',   '*/30 * * * *', 'select public.calendar_fetch()');
select cron.schedule('tram-depot-calendar-process', '*/2 * * * *',  'select public.calendar_process()');

-- ---------------------------------------------------------------------
-- 14. Function access
-- ---------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.me()            to authenticated;
grant execute on function public.is_member()     to authenticated;
grant execute on function public.is_moderator()  to authenticated;
grant execute on function public.short_name(text) to authenticated;
grant execute on function public.display_label(text, text) to authenticated;
grant execute on function public.set_my_nickname(text) to authenticated;
grant execute on function public.member_import(jsonb, boolean) to authenticated;
grant execute on function public.calendar_sync_now() to authenticated;

grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;

-- ---------------------------------------------------------------------
-- 15. Photo storage: a private bucket, members only
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 1048576, array['image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg', 'image/webp'];

drop policy if exists "tram_depot_photos_read" on storage.objects;
create policy "tram_depot_photos_read" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (select public.is_member()));

drop policy if exists "tram_depot_photos_upload" on storage.objects;
create policy "tram_depot_photos_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select public.me())::text);

drop policy if exists "tram_depot_photos_delete" on storage.objects;
create policy "tram_depot_photos_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos'
         and ((storage.foldername(name))[1] = (select public.me())::text or (select public.is_moderator())));

-- ---------------------------------------------------------------------
-- 16. Database version (the website checks this; bump with each release)
-- ---------------------------------------------------------------------
insert into public.app_settings (key, value) values ('db_version', '2.0')
on conflict (key) do update set value = excluded.value;

-- =====================================================================
-- Done. Next: run 02_first_moderator.sql, then turn on the sign-in hook.
-- =====================================================================
