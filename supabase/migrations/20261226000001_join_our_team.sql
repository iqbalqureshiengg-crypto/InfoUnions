-- =============================================================================
-- "Join our team": open roles and job applications
-- -----------------------------------------------------------------------------
--   * job_openings are the roles shown on /careers. With none, the page simply
--     invites people to send their details.
--   * job_applications and the CV files are personal data. Only administrators
--     can read them. CVs are in a private storage bucket.
--   * Deleting a member account also deletes that person's applications.
--
-- RUN THIS BEFORE merging or deploying the website version that uses it. Run it
-- once. The version that is already live keeps working afterwards.
-- =============================================================================

create table public.job_openings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  location text,
  employment_type text,
  description text not null,
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger job_openings_updated_at before update on public.job_openings
  for each row execute function public.set_updated_at();

create table public.job_applications (
  id uuid primary key default gen_random_uuid(),
  opening_id uuid references public.job_openings (id) on delete set null,   -- null = general application
  applying_for text not null,   -- the role or area as it was shown, so it survives a deleted role
  full_name text not null,
  email text not null check (email = lower(email)),
  phone text not null,
  city text,
  linkedin_url text,
  message text not null,
  cv_path text,                 -- inside the private "applications" storage bucket
  status text not null default 'new' check (status in ('new', 'reviewing', 'shortlisted', 'hired', 'declined')),
  review_notes text,
  reviewed_by uuid references public.admin_users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (cv_path is not null or linkedin_url is not null)
);
create index job_applications_status_idx on public.job_applications (status, created_at desc);
create index job_applications_email_idx on public.job_applications (email);

alter table public.job_openings enable row level security;
alter table public.job_applications enable row level security;
revoke all on public.job_openings, public.job_applications from anon, authenticated;
grant all on public.job_openings, public.job_applications to service_role;
grant select on public.job_openings to anon;
grant select, insert, update, delete on public.job_openings to authenticated;
grant select, update, delete on public.job_applications to authenticated;
create policy "job_openings: public read open" on public.job_openings
  for select to anon, authenticated using (is_open);
create policy "job_openings: admins all" on public.job_openings
  for all to authenticated using (public.has_admin_role(array['admin'])) with check (public.has_admin_role(array['admin']));
create policy "job_applications: admins all" on public.job_applications
  for all to authenticated using (public.has_admin_role(array['admin'])) with check (public.has_admin_role(array['admin']));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('applications', 'applications', false, 5242880, array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;
create policy "applications: admins read" on storage.objects
  for select to authenticated using (bucket_id = 'applications' and public.has_admin_role(array['admin']));
create policy "applications: admins delete" on storage.objects
  for delete to authenticated using (bucket_id = 'applications' and public.has_admin_role(array['admin']));

-- Consent given on the application form
alter table public.consent_records drop constraint consent_records_purpose_check;
alter table public.consent_records add constraint consent_records_purpose_check
  check (purpose in ('marketing', 'account', 'enquiry', 'meeting', 'event', 'vendor_listing', 'community', 'contact', 'newsletter', 'job'));

-- -----------------------------------------------------------------------------
-- Account deletion. The website removes the CV files, using the list below.
-- -----------------------------------------------------------------------------
create or replace function public.member_job_files(p_member uuid) returns setof text
language sql stable security definer set search_path = public as $$
  select cv_path from job_applications where cv_path is not null and member_owns_email(p_member, email, created_at);
$$;

-- Runs before the member's address history is cleared, which it needs.
create or replace function public.members_delete_job_applications() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from job_applications where member_owns_email(new.id, email, created_at);
  return new;
end;
$$;
create trigger members_delete_job_applications before update of status on public.members
  for each row when (new.status = 'deleted' and old.status <> 'deleted') execute function public.members_delete_job_applications();

revoke all on function public.member_job_files(uuid), public.members_delete_job_applications() from public, anon, authenticated;
grant execute on function public.member_job_files(uuid), public.members_delete_job_applications() to service_role;

notify pgrst, 'reload schema';

select 'Done. The database is ready, so the new website version can go live now.' as result;
