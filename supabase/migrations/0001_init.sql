-- Tasks Counter — initial schema
-- Run this in Supabase → SQL Editor → New query → paste → Run.

-- ============================================================
-- 1. ROLES + PROFILES
-- ============================================================

create type user_role as enum ('admin', 'designer', 'viewer');

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  name        text not null default '',
  role        user_role not null default 'designer',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Every new Supabase auth user automatically gets a profile row.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Reads the caller's role. SECURITY DEFINER so it can read profiles
-- without tripping the row-level rules we put on profiles below
-- (a policy that queries its own table would recurse forever).
create or replace function public.current_user_role()
returns user_role
language sql
stable
security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select public.current_user_role() = 'admin';
$$;

-- ============================================================
-- 2. TAXONOMY  (clients / categories / statuses / effort)
-- ============================================================

create table public.clients (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  code        text,
  color       text not null default '#6366f1',
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  archived_at timestamptz,
  created_at  timestamptz not null default now()
);

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  color       text not null default '#64748b',
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  archived_at timestamptz,
  created_at  timestamptz not null default now()
);

create table public.statuses (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  color       text not null default '#64748b',
  is_terminal boolean not null default false,
  sort_order  int not null default 0,
  is_active   boolean not null default true
);

create table public.effort_levels (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  weight      numeric not null default 1,
  sort_order  int not null default 0
);

-- ============================================================
-- 3. THE LOG
-- ============================================================

create table public.entries (
  id          uuid primary key default gen_random_uuid(),

  -- Plain DATE on purpose. As a timestamp this would shift across
  -- the UTC-3 boundary and put late-evening work on the wrong day.
  work_date   date not null,

  user_id     uuid not null references public.profiles(id)      on delete restrict,
  client_id   uuid not null references public.clients(id)       on delete restrict,
  category_id uuid not null references public.categories(id)    on delete restrict,
  status_id   uuid not null references public.statuses(id)      on delete restrict,
  effort_id   uuid          references public.effort_levels(id) on delete set null,

  title       text not null check (length(trim(title)) > 0),
  notes       text,
  links       jsonb not null default '[]'::jsonb,

  created_by  uuid not null references public.profiles(id) on delete restrict,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ON DELETE RESTRICT everywhere is the archive-not-delete rule with teeth:
-- the database physically refuses to erase a client that has history.

create index entries_work_date_idx      on public.entries (work_date desc);
create index entries_user_date_idx      on public.entries (user_id, work_date desc);
create index entries_client_date_idx    on public.entries (client_id, work_date desc);
create index entries_category_date_idx  on public.entries (category_id, work_date desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger entries_touch_updated_at
  before update on public.entries
  for each row execute function public.touch_updated_at();

-- ============================================================
-- 4. ROW-LEVEL SECURITY
-- ============================================================

alter table public.profiles      enable row level security;
alter table public.clients       enable row level security;
alter table public.categories    enable row level security;
alter table public.statuses      enable row level security;
alter table public.effort_levels enable row level security;
alter table public.entries       enable row level security;

-- Profiles: everyone signed in can see the team; you edit yourself, admins edit anyone.
create policy profiles_select on public.profiles
  for select to authenticated using (true);

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy profiles_insert_admin on public.profiles
  for insert to authenticated with check (public.is_admin());

-- Taxonomy: everyone reads, only admins change.
do $$
declare t text;
begin
  foreach t in array array['clients', 'categories', 'statuses', 'effort_levels'] loop
    execute format(
      'create policy %I_select on public.%I for select to authenticated using (true)', t, t);
    execute format(
      'create policy %I_write on public.%I for all to authenticated
         using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

-- Entries: the whole team reads everything (that is what makes the week grid useful).
create policy entries_select on public.entries
  for select to authenticated using (true);

-- Designers and admins write. Viewers (supervisors) cannot.
-- A designer may only file entries under their own name.
create policy entries_insert on public.entries
  for insert to authenticated
  with check (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'designer' and user_id = auth.uid())
  );

create policy entries_update on public.entries
  for update to authenticated
  using (public.is_admin() or user_id = auth.uid())
  with check (public.is_admin() or user_id = auth.uid());

create policy entries_delete on public.entries
  for delete to authenticated
  using (public.is_admin() or user_id = auth.uid());

-- ============================================================
-- 5. FIXED SEED DATA (statuses + effort — same for every team)
-- ============================================================

insert into public.statuses (name, color, is_terminal, sort_order) values
  ('To do',       '#94a3b8', false, 1),
  ('In progress', '#3b82f6', false, 2),
  ('In review',   '#a855f7', false, 3),
  ('Done',        '#22c55e', true,  4),
  ('Blocked',     '#ef4444', false, 5);

insert into public.effort_levels (name, weight, sort_order) values
  ('S', 1, 1),
  ('M', 3, 2),
  ('L', 8, 3);
