-- Tasks Counter — let roles be changed from the Supabase dashboard
-- Run this in Supabase → SQL Editor AFTER 0002_role_guard.sql.
--
-- WHY
-- The guard in 0002 refuses any role change unless the caller is already an
-- admin. In the SQL editor and the Table Editor there is no signed-in user at
-- all, so auth.uid() is null, the check fails, and even you cannot promote
-- someone — you just get "Only an admin can change roles".
--
-- This adds one exemption: no signed-in user means the change is coming from
-- the dashboard, the SQL editor, or a service-role script. Anyone in that
-- position could disable this trigger outright, so refusing them is theatre.
-- The guard still does its real job: stopping a designer using the app from
-- promoting themselves.

create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role
     or new.is_active is distinct from old.is_active then

    -- Dashboard / SQL editor / service role: no end user is making this request.
    if auth.uid() is null then
      return new;
    end if;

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
