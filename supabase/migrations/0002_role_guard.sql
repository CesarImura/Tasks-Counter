-- Tasks Counter — role guard
-- Run this in Supabase → SQL Editor AFTER 0001_init.sql.
--
-- WHY THIS EXISTS
-- 0001 lets a person edit their own profile row (so they can fix their name).
-- Left alone, that also lets any designer set their own role to 'admin'.
-- This trigger locks the role and is_active columns to admins only, with one
-- exception: while NO admin exists yet, the first person may claim it. That
-- is the bootstrap — after Cesar claims admin, the door closes behind him.

create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role
     or new.is_active is distinct from old.is_active then

    -- Admins may change anyone.
    if public.current_user_role() = 'admin' then
      return new;
    end if;

    -- Bootstrap: nobody is admin yet, so the first claim is allowed.
    if not exists (select 1 from public.profiles where role = 'admin') then
      return new;
    end if;

    raise exception 'Only an admin can change roles or deactivate accounts';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_privileges on public.profiles;

create trigger profiles_guard_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- An admin must never be able to lock everyone out by demoting the last admin.
create or replace function public.guard_last_admin()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if old.role = 'admin'
     and (new.role is distinct from 'admin' or new.is_active = false)
     and not exists (
       select 1 from public.profiles
       where role = 'admin' and is_active and id <> old.id
     )
  then
    raise exception 'Cannot remove the last admin — promote someone else first';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_last_admin on public.profiles;

create trigger profiles_guard_last_admin
  before update on public.profiles
  for each row execute function public.guard_last_admin();
