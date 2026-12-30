-- =============================================================================
-- Free and Premium plans for solution providers (OEMs)
--
-- Run this once in Supabase → SQL Editor BEFORE the new website version goes live.
-- Every provider starts on the Free plan. The version already live keeps working.
--
-- Free:    an activity graph without numbers, how many members looked, and only
--          the industry and size of the company behind a request.
-- Premium: exact numbers, the contact details of people who sent an enquiry or
--          asked for a meeting, and arranging those meetings.
-- Who merely looked at a profile is never shown to a provider on either plan.
-- =============================================================================

-- Kept apart from "vendors", which every visitor can read.
create table public.vendor_plans (
  vendor_id uuid primary key references public.vendors (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  -- Last day of Premium in India time. Empty means until the team changes it.
  premium_until date,
  requested_at timestamptz,
  requested_by text,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

-- One row per visitor per day. "visitor" is a code that changes daily, so a
-- visitor who isn't signed in can't be followed from one day to the next.
create table public.vendor_profile_views (
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  day date not null default (now() at time zone 'Asia/Kolkata')::date,
  visitor text not null,
  member_id uuid references public.members (id) on delete cascade,
  primary key (vendor_id, day, visitor)
);
create index vendor_profile_views_member_idx on public.vendor_profile_views (member_id) where member_id is not null;

-- When the person's contact details went to the provider. Empty = the provider sees only the company's industry and size.
alter table public.vendor_meetings add column contact_shared_at timestamptz;
alter table public.vendor_inquiries add column contact_shared_at timestamptz;
-- Until now both were always shared in full.
update public.vendor_meetings set contact_shared_at = created_at;
update public.vendor_inquiries i set contact_shared_at = coalesce(i.forwarded_at, (select e.released_at from public.enquiry_rewards e where e.inquiry_id = i.id));

-- How many people the member's company has: the lower end of the range they chose.
alter table public.members add column company_size int check (company_size in (1, 100, 500, 1000, 5000, 10000));

alter table public.vendor_plans enable row level security;
alter table public.vendor_profile_views enable row level security;
revoke all on public.vendor_plans, public.vendor_profile_views from anon, authenticated;
grant all on public.vendor_plans, public.vendor_profile_views to service_role;
grant select on public.vendor_plans to authenticated;
create policy "vendor_plans: sales read" on public.vendor_plans for select to authenticated using (public.has_admin_role(array['admin', 'sales']));

create or replace function public.vendor_is_premium(p_vendor uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from vendor_plans where vendor_id = p_vendor and plan = 'premium'
    and (premium_until is null or premium_until >= (now() at time zone 'Asia/Kolkata')::date));
$$;

-- Counts a look at a public profile. The provider's own people and our team don't count.
create or replace function public.vendor_record_view(p_vendor uuid, p_visitor text, p_user uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare m uuid;
begin
  if not exists (select 1 from vendors where id = p_vendor and status = 'approved' and not is_sample) then return; end if;
  if p_user is not null then
    if exists (select 1 from admin_users where id = p_user) or exists (select 1 from vendor_users where user_id = p_user) or rewards_vendor_conflict(p_user, p_vendor) then return; end if;
    select id into m from members where id = p_user and status = 'active' and email_verified_at is not null;
  end if;
  insert into vendor_profile_views (vendor_id, visitor, member_id) values (p_vendor, p_visitor, m) on conflict do nothing;
  if random() < 0.01 then delete from vendor_profile_views where day < current_date - 400; end if;
end;
$$;

-- Totals only: no function returns who looked.
create or replace function public.vendor_view_stats(p_vendor uuid, p_days int default 30) returns jsonb
language sql stable security definer set search_path = public as $$
  with today as (select (now() at time zone 'Asia/Kolkata')::date d),
  v as (select * from vendor_profile_views, today where vendor_id = p_vendor and day > d - p_days)
  select jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', g::date, 'visitors', (select count(*) from v where v.day = g::date)) order by g)
      from today, generate_series(d - p_days + 1, d, interval '1 day') g),
    'visitors', (select count(*) from v),
    'members', (select count(distinct member_id) from v));
$$;

-- Moves a provider to a plan. Going Premium opens the contact details of requests
-- that are still open. Returns their ids so that each person can be told.
create or replace function public.vendor_set_plan(p_vendor uuid, p_plan text, p_until date, p_actor uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare mts uuid[] := '{}'; inqs uuid[] := '{}';
begin
  insert into vendor_plans (vendor_id, plan, premium_until, updated_by) values (p_vendor, p_plan, case when p_plan = 'premium' then p_until end, p_actor)
  on conflict (vendor_id) do update set plan = excluded.plan, premium_until = excluded.premium_until, updated_by = excluded.updated_by, updated_at = now(),
    requested_at = case when excluded.plan = 'premium' then null else vendor_plans.requested_at end,
    requested_by = case when excluded.plan = 'premium' then null else vendor_plans.requested_by end;
  if vendor_is_premium(p_vendor) then
    with u as (update vendor_meetings set contact_shared_at = now() where vendor_id = p_vendor and contact_shared_at is null and status = 'requested' returning id)
      select coalesce(array_agg(id), '{}') into mts from u;
    with u as (update vendor_inquiries i set contact_shared_at = now() where i.vendor_id = p_vendor and i.contact_shared_at is null and i.status in ('new', 'under_review', 'qualified', 'forwarded', 'in_progress')
        and (i.forwarded_at is not null or exists (select 1 from enquiry_rewards e where e.inquiry_id = i.id and e.released_at is not null and e.status <> 'rejected')) returning id)
      select coalesce(array_agg(id), '{}') into inqs from u;
  end if;
  perform rewards_audit(p_actor, 'staff', 'vendor_plan_changed', 'vendor_plans', p_vendor::text, null, null, jsonb_build_object('plan', p_plan, 'until', p_until));
  return jsonb_build_object('meetings', to_jsonb(mts), 'inquiries', to_jsonb(inqs));
end;
$$;

-- As before, and records whether the provider may see who is asking.
create or replace function public.rewards_request_meeting(
  p_member uuid, p_vendor uuid, p_topic text, p_agenda text, p_mode text, p_preferred text
) returns uuid language plpgsql security definer set search_path = public as $$
declare mid uuid;
begin
  if not (select programme_enabled from reward_settings) then raise exception 'Meeting requests aren''t open yet.' using errcode = 'P0001'; end if;
  perform rewards_lock_wallet(p_member);
  if not exists (select 1 from vendors where id = p_vendor and status = 'approved')
    or not exists (select 1 from vendor_users where vendor_id = p_vendor and is_active) then
    raise exception 'This vendor isn''t taking meeting requests yet.' using errcode = 'P0001';
  end if;
  if exists (select 1 from vendor_meetings where member_id = p_member and vendor_id = p_vendor and status in ('requested', 'scheduled', 'confirmed_by_member', 'confirmed_by_vendor')) then
    raise exception 'You already have an open meeting with this vendor.' using errcode = 'P0001';
  end if;
  insert into vendor_meetings (member_id, vendor_id, topic, agenda, mode, preferred_times, contact_shared_at)
  values (p_member, p_vendor, p_topic, p_agenda, p_mode, p_preferred, case when vendor_is_premium(p_vendor) then now() end) returning id into mid;
  perform rewards_audit(p_member, 'member', 'meeting_requested', 'vendor_meetings', mid::text, p_member);
  return mid;
end;
$$;

-- As before, but a provider can arrange a meeting only once they may see who asked for it.
create or replace function public.rewards_schedule_meeting(p_meeting uuid, p_actor uuid, p_at timestamptz, p_details text) returns void
language plpgsql security definer set search_path = public as $$
declare m vendor_meetings;
begin
  select * into m from vendor_meetings where id = p_meeting for update;
  if not found or not exists (select 1 from vendor_users where user_id = p_actor and vendor_id = m.vendor_id and is_active) then
    raise exception 'Meeting not found.' using errcode = 'P0001';
  end if;
  if m.contact_shared_at is null then raise exception 'Arranging meetings is part of the Premium plan.' using errcode = 'P0001'; end if;
  if m.status = 'requested' or (m.status = 'scheduled' and m.scheduled_at > now()) then
    if p_at is null or p_at <= now() then raise exception 'Choose a date and time in the future.' using errcode = 'P0001'; end if;
    update vendor_meetings set status = 'scheduled', scheduled_at = p_at, meeting_details = p_details where id = m.id;
    perform rewards_audit(p_actor, 'vendor', 'meeting_scheduled', 'vendor_meetings', m.id::text, m.member_id, null, jsonb_build_object('at', p_at));
  else
    raise exception 'This meeting can no longer be rescheduled.' using errcode = 'P0001';
  end if;
end;
$$;

-- The size belongs to the company, so it goes when the company changes. Deleting an
-- account also deletes which profiles the person looked at.
create or replace function public.members_company_left() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'deleted' or (old.company is not null and new.company is distinct from old.company) then new.company_size := null; end if;
  if new.status = 'deleted' then delete from vendor_profile_views where member_id = new.id; end if;
  return new;
end;
$$;
create trigger members_company_left before update on public.members
  for each row execute function public.members_company_left();

-- Only the website's server may call any of this.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('vendor_is_premium', 'vendor_record_view', 'vendor_view_stats', 'vendor_set_plan', 'members_company_left', 'rewards_request_meeting', 'rewards_schedule_meeting') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

select 'Done. The database is ready, so the new website version can go live now.' as result;
