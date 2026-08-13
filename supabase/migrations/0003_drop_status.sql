-- Tasks Counter — remove status
-- Run this in Supabase → SQL Editor AFTER 0002_role_guard.sql.
--
-- Designers only log work that is finished, so a status column would hold the
-- same value on every row. Storing a constant is worse than storing nothing:
-- it invites filtering and grouping by a field that can never discriminate.
--
-- If you ever want it back, that is a new migration re-adding the table and a
-- nullable entries.status_id — nothing here makes that harder.

alter table public.entries drop column if exists status_id;

drop table if exists public.statuses;
