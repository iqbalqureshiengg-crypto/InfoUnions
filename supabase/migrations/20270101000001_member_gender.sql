-- =============================================================================
-- Members can say their gender (optional), to plan events such as women leaders' programmes
--
-- Run this once in Supabase → SQL Editor BEFORE the new website version goes live.
-- The version already live keeps working. City already has a column.
-- =============================================================================
alter table public.members add column gender text check (gender in ('female', 'male', 'other'));

-- Removed with everything else when an account is deleted.
create or replace function public.members_forget_gender() returns trigger
language plpgsql set search_path = public as $$
begin
  new.gender := null;
  return new;
end;
$$;
revoke all on function public.members_forget_gender() from public, anon, authenticated;
create trigger members_forget_gender before update of status on public.members
  for each row when (new.status = 'deleted') execute function public.members_forget_gender();

select 'Done. The database is ready, so the new website version can go live now.' as result;
