-- =============================================================================
-- Keeping members when they change jobs, and letting in people who can't share
-- an official email address
-- -----------------------------------------------------------------------------
--   * An account belongs to a person. members.email is the address they sign in
--     with. Normally that is their official address. Someone the team approved by
--     hand (approved_at is set) uses a personal address there instead.
--   * members.personal_email is a confirmed second address. It opens the account
--     and receives password links, so a former employer's mailbox can't.
--   * member_emails remembers which addresses belonged to whom, and when. Events
--     and enquiries stay with the person, and somebody who is later given the
--     same company address doesn't inherit them.
--   * People without an official address start as 'pending' and earn nothing
--     until the team approves them.
--
-- RUN THIS BEFORE merging or deploying the website version that uses it. Run it
-- once. The version that is already live keeps working afterwards.
-- =============================================================================

alter table public.members
  add column personal_email text unique check (personal_email = lower(personal_email) and personal_email <> email),
  add column approved_at timestamptz,             -- set = let in by the team instead of by an official address
  add column approved_by uuid,
  add column company_confirmed_at timestamptz not null default now(),
  add column company_check_sent_at timestamptz,
  add column deleted_other_hashes text[];         -- like deleted_email_hash, for the person's other addresses
update public.members set company_confirmed_at = created_at;
alter table public.members drop constraint members_status_check;
alter table public.members add constraint members_status_check check (status in ('pending', 'rejected', 'active', 'suspended', 'deleted'));

-- How often members are asked whether they still work at the same company. Empty = never.
alter table public.reward_settings add column company_check_months int default 6 check (company_check_months between 1 and 60);

-- -----------------------------------------------------------------------------
-- Which addresses belonged to whom, and when
-- -----------------------------------------------------------------------------
create table public.member_emails (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  email text not null check (email = lower(email)),
  owned_from timestamptz,      -- set only when another member had this address before
  owned_until timestamptz      -- null = still theirs
);
create index member_emails_email_idx on public.member_emails (email);
create unique index member_emails_current_idx on public.member_emails (member_id, email) where owned_until is null;
insert into public.member_emails (member_id, email) select id, email from public.members where status <> 'deleted';

create or replace function public.members_track_emails() returns trigger
language plpgsql security definer set search_path = public as $$
declare e text;
begin
  if new.status = 'deleted' then delete from member_emails where member_id = new.id; return null; end if;
  if exists (select 1 from members where id <> new.id and (personal_email in (new.email, new.personal_email) or email = new.personal_email)) then
    raise exception 'That email address already belongs to another account.' using errcode = 'P0001';
  end if;
  update member_emails set owned_until = now()
    where member_id = new.id and owned_until is null and email <> new.email and email is distinct from new.personal_email;
  foreach e in array array_remove(array[new.email, new.personal_email], null) loop
    if not exists (select 1 from member_emails where member_id = new.id and email = e and owned_until is null) then
      insert into member_emails (member_id, email, owned_from)
      values (new.id, e, (select max(owned_until) from member_emails where email = e and member_id <> new.id));
    end if;
  end loop;
  return null;
end;
$$;
create trigger members_track_emails after insert or update of email, personal_email, status on public.members
  for each row execute function public.members_track_emails();

create or replace function public.member_owns_email(p_member uuid, p_email text, p_at timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from member_emails where member_id = p_member and email = lower(p_email)
    and (owned_from is null or p_at >= owned_from) and (owned_until is null or p_at < owned_until));
$$;

-- Everything the person did with any of their addresses.
create or replace function public.member_registrations(p_member uuid) returns setof public.event_registrations
language sql stable security definer set search_path = public as $$
  select r.* from event_registrations r where member_owns_email(p_member, r.email, r.created_at);
$$;
create or replace function public.member_inquiries(p_member uuid) returns setof public.vendor_inquiries
language sql stable security definer set search_path = public as $$
  select i.* from vendor_inquiries i where member_owns_email(p_member, i.buyer_email, i.created_at);
$$;

-- -----------------------------------------------------------------------------
-- Changes a member asks for: a personal address, or a new company
-- -----------------------------------------------------------------------------
create table public.member_change_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  -- personal_email and work_email are confirmed with a link sent to the new address.
  -- manual is a new company without an official address, which the team checks.
  kind text not null check (kind in ('personal_email', 'work_email', 'manual')),
  email text check (email = lower(email)),
  company text,
  designation text,
  linkedin_url text,
  note text,
  previous_company text,
  token_hash text unique,        -- only a hash of the link is kept
  expires_at timestamptz,
  status text not null default 'waiting' check (status in ('waiting', 'review', 'done', 'rejected', 'cancelled')),
  decided_by uuid,
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now(),
  check ((kind = 'manual') = (email is null)),
  check (kind = 'personal_email' or (company is not null and designation is not null)),
  check (kind <> 'manual' or linkedin_url is not null)
);
create index member_change_requests_member_idx on public.member_change_requests (member_id, created_at desc);
create unique index member_change_requests_open_idx on public.member_change_requests (member_id, (kind = 'personal_email')) where status in ('waiting', 'review');
create index member_change_requests_review_idx on public.member_change_requests (created_at) where status = 'review';

-- Server only: members reach these through the website.
alter table public.member_emails enable row level security;
alter table public.member_change_requests enable row level security;
revoke all on public.member_emails, public.member_change_requests from anon, authenticated;
grant all on public.member_emails, public.member_change_requests to service_role;

create or replace function public.members_request_change(
  p_member uuid, p_kind text, p_email text default null, p_company text default null, p_designation text default null,
  p_linkedin text default null, p_note text default null, p_token_hash text default null, p_expires timestamptz default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare m members; rid uuid;
begin
  select * into m from members where id = p_member for update;
  if not found or not (m.status = 'active' or (m.status = 'pending' and p_kind = 'work_email')) then
    raise exception 'Your account can''t be changed right now. Please contact us.' using errcode = 'P0001';
  end if;
  if exists (select 1 from admin_users where id = p_member) or exists (select 1 from vendor_users where user_id = p_member) then
    raise exception 'This login is also used for the team or vendor area, so it can''t be changed here. Please contact us.' using errcode = 'P0001';
  end if;
  if p_email in (m.email, m.personal_email) then raise exception 'This address is already on your account.' using errcode = 'P0001'; end if;
  if p_kind = 'manual' and m.personal_email is null and m.approved_at is null then
    raise exception 'Add and confirm a personal email address first, so you can still sign in.' using errcode = 'P0001';
  end if;
  update member_change_requests set status = 'cancelled', token_hash = null, decided_at = now()
    where member_id = p_member and status in ('waiting', 'review') and (kind = 'personal_email') = (p_kind = 'personal_email');
  insert into member_change_requests (member_id, kind, email, company, designation, linkedin_url, note, previous_company, token_hash, expires_at, status)
  values (p_member, p_kind, p_email, p_company, p_designation, p_linkedin, p_note, m.company, p_token_hash, p_expires,
    case when p_kind = 'manual' then 'review' else 'waiting' end)
  returning id into rid;
  return rid;
end;
$$;

-- Applies a confirmed or approved change. Points, badges and history hang on the member's id, so they aren't touched.
-- Returns the address the member signs in with from now on. The website changes the login itself just before this.
create or replace function public.members_apply_change(p_change uuid, p_actor uuid default null, p_note text default null) returns text
language plpgsql security definer set search_path = public as $$
declare c member_change_requests; m members; main text; personal text;
begin
  select * into c from member_change_requests where id = p_change for update;
  select * into m from members where id = c.member_id for update;
  if c.id is null or c.status not in ('waiting', 'review') then raise exception 'This request is no longer open.' using errcode = 'P0001'; end if;
  if m.status <> 'active' and not (m.status = 'pending' and c.kind = 'work_email') then
    raise exception 'This account can''t be changed right now.' using errcode = 'P0001';
  end if;

  main := m.email; personal := m.personal_email;
  if c.kind = 'manual' then
    if p_actor is null or p_actor = m.id then raise exception 'You can''t approve your own request.' using errcode = 'P0001'; end if;
    if personal is not null then main := personal; personal := null;
    elsif m.approved_at is null then raise exception 'This member has no personal email address to sign in with.' using errcode = 'P0001'; end if;
  else
    if c.token_hash is null or c.expires_at is null or c.expires_at < now() then
      raise exception 'This link has expired. Please ask for a new one.' using errcode = 'P0001';
    end if;
    if c.kind = 'work_email' then
      -- Until now their personal address was the main one, so keep it as the second.
      if m.approved_at is not null or m.status = 'pending' then personal := m.email; end if;
      main := c.email;
      if main = personal then personal := null; end if;
    elsif m.approved_at is not null then main := c.email;
    else personal := c.email; end if;
  end if;

  if exists (select 1 from members where id <> m.id and (email in (main, personal) or personal_email in (main, personal))) then
    raise exception 'That email address already belongs to another account.' using errcode = 'P0001';
  end if;
  update members set email = main, personal_email = personal,
    company = coalesce(c.company, company), designation = coalesce(c.designation, designation), linkedin_url = coalesce(c.linkedin_url, linkedin_url),
    status = 'active',
    approved_at = case c.kind when 'work_email' then null when 'manual' then now() else approved_at end,
    approved_by = case c.kind when 'work_email' then null when 'manual' then p_actor else approved_by end,
    company_confirmed_at = case when c.kind = 'personal_email' then company_confirmed_at else now() end,
    company_check_sent_at = case when c.kind = 'personal_email' then company_check_sent_at end
  where id = m.id;
  update member_change_requests set status = 'done', token_hash = null, decided_by = p_actor, decided_at = now(), decision_note = nullif(trim(p_note), '') where id = c.id;

  -- Mail that is still to come follows the person: future events and the newsletter.
  if m.email not in (main, coalesce(personal, '')) then
    update event_registrations g set email = main, company = coalesce(c.company, g.company), designation = coalesce(c.designation, g.designation)
    from events ev where ev.id = g.event_id and coalesce(ev.ends_at, ev.starts_at) > now() and lower(g.email) = m.email
      and g.status in ('registered', 'confirmed', 'waitlisted') and member_owns_email(m.id, main, g.created_at)
      and not exists (select 1 from event_registrations x where x.event_id = g.event_id and lower(x.email) = main);
    update newsletter_subscribers set email = main where email = m.email and not exists (select 1 from newsletter_subscribers where email = main);
  end if;
  perform rewards_audit(coalesce(p_actor, m.id), case when p_actor is null then 'member' else 'staff' end,
    case c.kind when 'personal_email' then 'personal_email_confirmed' when 'manual' then 'company_change_approved' else 'official_email_confirmed' end,
    'members', m.id::text, m.id, nullif(trim(p_note), ''));
  return main;
end;
$$;

create or replace function public.members_reject_change(p_change uuid, p_actor uuid, p_note text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c member_change_requests;
begin
  select * into c from member_change_requests where id = p_change for update;
  if not found or c.status <> 'review' then raise exception 'This request is no longer open.' using errcode = 'P0001'; end if;
  if c.member_id = p_actor then raise exception 'You can''t decide on your own request.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_note, ''))) < 10 then raise exception 'Add a reason of at least 10 characters.' using errcode = 'P0001'; end if;
  update member_change_requests set status = 'rejected', decided_by = p_actor, decided_at = now(), decision_note = trim(p_note) where id = c.id;
  perform rewards_audit(p_actor, 'staff', 'company_change_declined', 'members', c.member_id::text, c.member_id, trim(p_note));
  return c.member_id;
end;
$$;

-- Lets in, or turns down, someone who asked for access without an official address. A "no" can be changed to a "yes" later.
create or replace function public.members_decide_access(p_member uuid, p_actor uuid, p_approve boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare m members;
begin
  select * into m from members where id = p_member for update;
  if not found or not (m.status = 'pending' or (m.status = 'rejected' and p_approve)) then raise exception 'This request has already been decided.' using errcode = 'P0001'; end if;
  if m.email_verified_at is null then raise exception 'They haven''t confirmed their email address yet.' using errcode = 'P0001'; end if;
  if p_actor is null or p_actor = p_member then raise exception 'You can''t decide on your own request.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_note, ''))) < 10 then raise exception 'Add a note of at least 10 characters.' using errcode = 'P0001'; end if;
  update members set status = case when p_approve then 'active' else 'rejected' end,
    approved_at = case when p_approve then now() end, approved_by = case when p_approve then p_actor end, company_confirmed_at = now() where id = p_member;
  perform rewards_audit(p_actor, 'staff', case when p_approve then 'access_approved' else 'access_declined' end, 'members', p_member::text, p_member, trim(p_note));
end;
$$;

-- -----------------------------------------------------------------------------
-- One person, two accounts? The newer account is flagged for the team.
-- An open flag blocks redemption, and a pair that was reviewed isn't raised again.
-- -----------------------------------------------------------------------------
create or replace function public.members_phone_key(p_phone text) returns text language sql immutable as $$
  select case when length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 7 then right(regexp_replace(p_phone, '\D', '', 'g'), 10) end;
$$;
create or replace function public.members_linkedin_key(p_url text) returns text language sql immutable as $$
  select substring(lower(p_url) from 'linkedin\.com/in/([^/?#[:space:]]+)');
$$;

create or replace function public.members_flag_duplicates(p_member uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m members; o record; newer uuid; older uuid; entry jsonb;
begin
  select * into m from members where id = p_member;
  if not found or m.email_verified_at is null or m.status in ('deleted', 'rejected') then return; end if;
  for o in
    select x.id, x.created_at, array_remove(array[
      case when members_phone_key(x.phone) = members_phone_key(m.phone) then 'same_phone' end,
      case when members_linkedin_key(x.linkedin_url) = members_linkedin_key(m.linkedin_url) then 'same_linkedin' end,
      case when exists (select 1 from member_emails a join member_emails b on b.email = a.email where a.member_id = m.id and b.member_id = x.id) then 'same_email_before' end
    ], null) as signs
    from members x where x.id <> m.id and x.email_verified_at is not null and x.status <> 'deleted'
  loop
    continue when cardinality(o.signs) = 0;
    if (o.created_at, o.id) > (m.created_at, m.id) then newer := o.id; older := m.id; else newer := m.id; older := o.id; end if;
    continue when exists (select 1 from reward_flags where member_id = newer and kind = 'duplicate' and details -> 'matches' @> jsonb_build_array(jsonb_build_object('id', older)));
    entry := jsonb_build_array(jsonb_build_object('id', older, 'signs', o.signs));
    insert into reward_flags (member_id, kind, details) values (newer, 'duplicate', jsonb_build_object('matches', entry))
    on conflict (member_id, kind) where status = 'open' do update set details = jsonb_build_object('matches', reward_flags.details -> 'matches' || entry);
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- "Do you still work at …?"
-- -----------------------------------------------------------------------------
-- Picks the members who are due an email and marks them in the same step, so running it twice never sends twice.
create or replace function public.members_claim_company_checks(p_limit int default 50)
returns table (id uuid, full_name text, company text, send_to text)
language sql security definer set search_path = public as $$
  update members u set company_check_sent_at = now()
  where u.id in (
    select m.id from members m, reward_settings s
    where s.company_check_months is not null and m.status = 'active' and m.email_verified_at is not null and m.company is not null
      and m.company_confirmed_at < now() - make_interval(months => s.company_check_months)
      and (m.company_check_sent_at is null or m.company_check_sent_at < now() - make_interval(months => s.company_check_months))
    order by m.company_confirmed_at limit least(p_limit, 200) for update of m skip locked)
  returning u.id, u.full_name, u.company, coalesce(u.personal_email, u.email);
$$;

-- -----------------------------------------------------------------------------
-- Existing functions, changed to follow a person across their addresses
-- -----------------------------------------------------------------------------
create or replace function public.rewards_sync_member(p_member uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m members; att uuid;
begin
  select * into m from members where id = p_member;
  if not found or m.email_verified_at is null then return; end if;
  if rewards_profile_percent(p_member) = 100 then
    perform rewards_credit(p_member, 'profile_completion', 'profile:' || p_member, 'member', p_member, 'Profile completed');
  end if;
  perform rewards_check_referral(p_member);
  -- Events attended with one of their email addresses before the account existed.
  update event_attendance a set member_id = p_member
  from event_registrations r where r.id = a.registration_id and a.member_id is null and member_owns_email(p_member, r.email, r.created_at);
  for att in select id from event_attendance where member_id = p_member and status = 'verified' and transaction_id is null loop
    perform rewards_settle_attendance(att);
  end loop;
end;
$$;

create or replace function public.rewards_record_attendance(
  p_registration uuid, p_method text, p_mode text, p_minutes int, p_actor uuid
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  reg event_registrations; ev events; r event_reward_rules; a event_attendance;
  md text; need int; st text; mem uuid;
begin
  select * into reg from event_registrations where id = p_registration for update;
  if not found then raise exception 'Registration not found.' using errcode = 'P0001'; end if;
  if reg.status = 'cancelled' then raise exception 'This registration was cancelled.' using errcode = 'P0001'; end if;
  select * into ev from events where id = reg.event_id;
  if now() < ev.starts_at - interval '6 hours' then raise exception 'Check-in opens 6 hours before the event starts.' using errcode = 'P0001'; end if;
  select * into r from event_reward_rules where event_id = ev.id;
  select m.id into mem from member_emails e join members m on m.id = e.member_id
    where e.email = lower(reg.email) and m.email_verified_at is not null
      and (e.owned_from is null or reg.created_at >= e.owned_from) and (e.owned_until is null or reg.created_at < e.owned_until) limit 1;
  if mem is not null and mem = p_actor then raise exception 'You can''t confirm your own attendance. Ask a colleague.' using errcode = 'P0001'; end if;

  md := case when ev.format = 'hybrid' then coalesce(p_mode, 'physical') else ev.format end;
  if md = 'virtual' and p_method = 'qr' then raise exception 'QR check-in is for in-person attendance.' using errcode = 'P0001'; end if;

  select * into a from event_attendance where registration_id = reg.id for update;
  if a.status = 'verified' then
    return jsonb_build_object('status', 'verified', 'already', true, 'outcome', a.outcome, 'name', reg.full_name);
  end if;

  if md = 'virtual' then
    need := coalesce(r.min_minutes, (select virtual_min_minutes from reward_settings));
    st := case when p_minutes is null then 'pending' when p_minutes < need then 'insufficient'
               when coalesce(r.requires_approval, false) then 'pending' else 'verified' end;
  else
    st := case when p_method = 'qr' and coalesce(r.requires_approval, false) then 'pending' else 'verified' end;
  end if;

  insert into event_attendance (registration_id, event_id, member_id, mode, method, minutes_attended, status, recorded_by)
  values (reg.id, ev.id, mem, md, p_method, p_minutes, st, p_actor)
  on conflict (registration_id) do update set member_id = excluded.member_id, mode = excluded.mode, method = excluded.method,
    minutes_attended = excluded.minutes_attended, status = excluded.status, recorded_by = excluded.recorded_by, recorded_at = now(), decided_by = null, decided_at = null
  returning * into a;
  perform rewards_audit(p_actor, 'staff', 'attendance_' || st, 'event_attendance', a.id::text, mem, null,
    jsonb_build_object('event', ev.title, 'method', p_method, 'minutes', p_minutes));
  if st = 'verified' then
    update event_registrations set status = 'attended' where id = reg.id;
    a.outcome := rewards_settle_attendance(a.id);
  end if;
  return jsonb_build_object('status', st, 'already', false, 'outcome', a.outcome, 'name', reg.full_name, 'needed_minutes', need);
end;
$$;

create or replace function public.rewards_register_enquiry(p_inquiry uuid, p_member uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare i vendor_inquiries; m members; s reward_settings; why text;
begin
  select * into s from reward_settings;
  if not s.programme_enabled then return jsonb_build_object('eligible', false, 'reason', 'programme_off'); end if;
  perform rewards_lock_wallet(p_member);
  select * into i from vendor_inquiries where id = p_inquiry;
  select * into m from members where id = p_member;
  if i.vendor_id is null or i.id is null then return jsonb_build_object('eligible', false, 'reason', 'not_found'); end if;
  why := case
    when m.status <> 'active' then 'member_inactive'
    when not exists (select 1 from reward_activities where key = 'vendor_enquiry' and enabled) then 'activity_disabled'
    when not member_owns_email(p_member, i.buyer_email, i.created_at) then 'different_email'
    when rewards_profile_percent(p_member) < s.enquiry_min_profile_percent then 'profile_incomplete'
    when rewards_vendor_conflict(p_member, i.vendor_id) then 'vendor_conflict'
    when exists (select 1 from enquiry_rewards where member_id = p_member and vendor_id = i.vendor_id and eligible and status <> 'rejected'
      and created_at > now() - make_interval(days => s.enquiry_duplicate_days)) then 'duplicate'
  end;
  insert into enquiry_rewards (inquiry_id, member_id, vendor_id, eligible, outcome, created_at)
  values (i.id, p_member, i.vendor_id, why is null, why, i.created_at);
  -- The same text sent to several vendors can be a genuine RFP or point collecting: let staff look.
  if (select count(*) from enquiry_rewards e join vendor_inquiries v on v.id = e.inquiry_id
      where e.member_id = p_member and md5(lower(regexp_replace(v.requirement, '\s+', '', 'g'))) = md5(lower(regexp_replace(i.requirement, '\s+', '', 'g')))) >= 3 then
    perform rewards_flag(p_member, 'copied_enquiry', jsonb_build_object('latest', i.reference));
  end if;
  return jsonb_build_object('eligible', why is null, 'reason', why);
end;
$$;

create or replace function public.rewards_vendor_conflict(p_member uuid, p_vendor uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from vendor_users where user_id = p_member and vendor_id = p_vendor)
    -- A personal email address says nothing about the employer, so the company name is compared too.
    or exists (select 1 from members m join vendors v on v.id = p_vendor where m.id = p_member and lower(trim(m.company)) = lower(trim(v.name)))
    or exists (
      select 1 from members m where m.id = p_member and split_part(m.email, '@', 2) in (
        select lower(split_part(business_email, '@', 2)) from vendor_private where vendor_id = p_vendor and business_email is not null
        union select split_part(email, '@', 2) from vendor_users where vendor_id = p_vendor));
$$;

create or replace function public.rewards_set_member_status(p_member uuid, p_actor uuid, p_status text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_actor = p_member then raise exception 'You can''t change your own account.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'Add a reason of at least 10 characters.' using errcode = 'P0001'; end if;
  -- Someone waiting for approval is decided with members_decide_access, never by "reactivating" them.
  update members set status = p_status where id = p_member and status in ('active', 'suspended') and p_status in ('active', 'suspended');
  if not found then raise exception 'This account can''t be changed here.' using errcode = 'P0001'; end if;
  perform rewards_audit(p_actor, 'staff', 'member_' || p_status, 'members', p_member::text, p_member, trim(p_reason));
end;
$$;

create or replace function public.rewards_report(p_from timestamptz, p_to timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
  with t as (select * from reward_transactions where created_at >= p_from and created_at < p_to)
  select jsonb_build_object(
    'issued', (select coalesce(sum(points), 0) from t where kind = 'earn' or (kind = 'adjustment' and points > 0)),
    'reversed', (select coalesce(-sum(points), 0) from t where kind = 'reversal' or (kind = 'adjustment' and points < 0)),
    'expired', (select coalesce(-sum(points), 0) from t where kind = 'expiry'),
    'redeemed_completed', (select coalesce(sum(points), 0) from redemption_requests where status = 'completed' and completed_at >= p_from and completed_at < p_to),
    'redeemed_value', (select coalesce(sum(value_inr), 0) from redemption_requests where status = 'completed' and completed_at >= p_from and completed_at < p_to),
    'active_members', (select count(distinct member_id) from t where kind = 'earn'),
    'total_members', (select count(*) from members where email_verified_at is not null and status in ('active', 'suspended')),
    -- Liability is the position today, not for the chosen dates.
    'outstanding_points', (select coalesce(sum(greatest(available, 0)), 0) from member_wallets),
    'held_points', (select coalesce(sum(points), 0) from redemption_requests where status in ('requested', 'under_review', 'approved', 'processing')),
    'eligible_members', (select count(*) from member_wallets where available >= (select redemption_threshold from reward_settings)),
    'max_rate', (select coalesce(max(rupees_per_point), 0) from redemption_options where enabled),
    'by_activity', (select coalesce(jsonb_agg(x order by x.points desc), '[]') from (
      select a.key, a.label, count(t.id) filter (where t.kind = 'earn') as awards, coalesce(sum(t.points), 0) as points, count(distinct t.member_id) as members
      from reward_activities a left join t on t.activity_key = a.key group by a.key, a.label) x),
    'by_funding', (select coalesce(jsonb_agg(x), '[]') from (
      select t.funding_source as source, s.name as sponsor, sum(t.points) as points from t
      left join reward_campaigns c on c.id = t.campaign_id left join sponsors s on s.id = c.sponsor_id
      where t.kind in ('earn', 'reversal', 'adjustment') group by 1, 2 order by 3 desc) x),
    'by_month', (select coalesce(jsonb_agg(x order by x.month), '[]') from (
      select to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM') as month,
        coalesce(sum(points) filter (where kind = 'earn' or (kind = 'adjustment' and points > 0)), 0) as issued,
        coalesce(-sum(points) filter (where kind in ('redemption', 'redemption_refund')), 0) as redeemed,
        count(distinct member_id) filter (where kind = 'earn') as members
      from t group by 1) x),
    'activity', jsonb_build_object(
      'attendance_verified', (select count(*) from event_attendance where status = 'verified' and recorded_at >= p_from and recorded_at < p_to),
      'searches', (select count(*) from reward_search_events where created_at >= p_from and created_at < p_to),
      'searches_rewarded', (select count(*) from reward_search_events where outcome = 'rewarded' and created_at >= p_from and created_at < p_to),
      'enquiries', (select count(*) from enquiry_rewards where created_at >= p_from and created_at < p_to),
      'enquiries_valid', (select count(*) from enquiry_rewards where status = 'validated' and created_at >= p_from and created_at < p_to),
      'meetings', (select count(*) from vendor_meetings where created_at >= p_from and created_at < p_to),
      'meetings_verified', (select count(*) from vendor_meetings where status = 'verified' and created_at >= p_from and created_at < p_to),
      'quiz_attempts', (select count(*) from quiz_attempts where submitted_at >= p_from and submitted_at < p_to),
      'referrals_verified', (select count(*) from referrals where status = 'verified' and verified_at >= p_from and verified_at < p_to)),
    'redemptions', (select coalesce(jsonb_agg(x), '[]') from (
      select o.label, r.status, count(*) as requests, sum(r.points) as points from redemption_requests r join redemption_options o on o.key = r.option_key
      where r.created_at >= p_from and r.created_at < p_to group by 1, 2 order by 1, 2) x),
    'reconciliation_errors', (select count(*) from rewards_reconcile()));
$$;

create or replace function public.consent_set_marketing(
  p_member uuid, p_granted boolean, p_source text, p_notice text, p_staff uuid default null
) returns void language plpgsql security definer set search_path = public as $$
declare m members;
begin
  select * into m from members where id = p_member and status <> 'deleted' for update;
  if not found or p_granted is null then raise exception 'Member not found.' using errcode = 'P0001'; end if;
  -- The team can stop contact when someone asks, but can't agree on a member's behalf.
  if p_staff is not null and p_granted then raise exception 'Only the member can give permission.' using errcode = 'P0001'; end if;
  update members set marketing_consent = p_granted, marketing_consent_at = now() where id = p_member;
  insert into consent_records (email, member_id, purpose, granted, source, notice, recorded_by)
  values (m.email, m.id, 'marketing', p_granted, p_source, p_notice, p_staff);
  -- Someone who has proved the address is theirs and says stop also leaves the newsletter.
  if not p_granted and m.email_verified_at is not null then
    update newsletter_subscribers set status = 'unsubscribed' where email in (m.email, m.personal_email) and status = 'subscribed';
  end if;
end;
$$;

create or replace function public.consent_unsubscribe(p_email text, p_notice text) returns void
language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email)); mid uuid;
begin
  select id into mid from members where (email = e or personal_email = e) and marketing_consent;
  if mid is not null then perform consent_set_marketing(mid, false, 'unsubscribe_page', p_notice); end if;
  update newsletter_subscribers set status = 'unsubscribed' where email = e and status = 'subscribed';
  if found then
    insert into consent_records (email, purpose, granted, source, notice) values (e, 'newsletter', false, 'unsubscribe_page', p_notice);
  end if;
end;
$$;

-- The version already live calls this with the first two values, which still works.
drop function public.rewards_delete_member(uuid, text);
create or replace function public.rewards_delete_member(p_member uuid, p_email_hash text, p_other_hashes text[] default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  m members; w member_wallets; r record; gone uuid[];
  blank constant text := 'Deleted member';
  tomb text := 'deleted-' || p_member || '@deleted.invalid';
  why constant text := 'The member deleted their account.';
begin
  perform rewards_lock_wallet(p_member);
  select * into m from members where id = p_member for update;
  if m.status = 'deleted' then return; end if;
  if exists (select 1 from admin_users where id = p_member) or exists (select 1 from vendor_users where user_id = p_member) then
    raise exception 'This login is also used for the team or vendor area, so it can''t be deleted here. Please contact us.' using errcode = 'P0001';
  end if;
  if exists (select 1 from redemption_requests where member_id = p_member and status in ('approved', 'processing')) then
    raise exception 'A reward you asked for has been approved and is on its way. You can delete your account once it is completed, or contact us.' using errcode = 'P0001';
  end if;

  -- Points: cancel open requests, then give up the balance so nothing is left outstanding.
  for r in select id from redemption_requests where member_id = p_member and status in ('requested', 'under_review') loop
    perform rewards_cancel_redemption(r.id, p_member);
  end loop;
  for r in update gift_fulfilments set status = 'cancelled' where member_id = p_member and quiz_winner_id is not null and status in ('awaiting_details', 'ready') returning gift_item_id loop
    update gift_items set stock = stock + 1 where id = r.gift_item_id;
  end loop;
  select * into w from member_wallets where member_id = p_member;
  if w.available > 0 then
    insert into reward_transactions (member_id, kind, points, description, idempotency_key, source_type)
    values (p_member, 'adjustment', -w.available, 'Points given up when the account was deleted', 'account-deleted:' || p_member, 'adjustment');
  end if;
  update redemption_requests set member_note = null, payee_name = case when status = 'completed' then m.full_name end where member_id = p_member;
  update gift_fulfilments set recipient_name = null, phone = null, address = null where member_id = p_member;

  -- Enquiries stay as business records without the person. Open ones are closed.
  select coalesce(array_agg(i.id), '{}') into gone from vendor_inquiries i
    where member_owns_email(p_member, i.buyer_email, i.created_at) or exists (select 1 from enquiry_rewards e where e.inquiry_id = i.id and e.member_id = p_member);
  update vendor_inquiries set buyer_name = blank, buyer_email = 'deleted@deleted.invalid', buyer_phone = 'Removed', buyer_designation = 'Removed',
    requirement = 'Removed because the member deleted their account.',
    status = case when status in ('new', 'under_review', 'qualified') then 'closed' else status end where id = any (gone);
  delete from inquiry_notes where inquiry_id = any (gone);
  update inquiry_events set details = details - 'note' where inquiry_id = any (gone) and details ? 'note';
  update enquiry_rewards set dispute_reason = null where member_id = p_member;
  update enquiry_rewards set status = 'rejected', rejection_reason = coalesce(rejection_reason, why), resolved_at = now(), resolution_note = why
    where member_id = p_member and status in ('submitted', 'under_review', 'disputed');

  update vendor_meetings set status = 'cancelled', cancelled_by = 'member', cancel_reason = why
    where member_id = p_member and status not in ('verified', 'cancelled');
  update vendor_meetings set agenda = null, preferred_times = null, member_note = null where member_id = p_member;

  -- Event registrations keep the headcount only.
  update event_registrations g set status = 'cancelled' from events ev
    where ev.id = g.event_id and member_owns_email(p_member, g.email, g.created_at) and g.status in ('registered', 'confirmed', 'waitlisted') and coalesce(ev.ends_at, ev.starts_at) > now();
  update event_registrations set full_name = blank, email = 'deleted-' || id || '@deleted.invalid', phone = 'Removed', company = 'Removed', designation = 'Removed'
    where member_owns_email(p_member, email, created_at);

  delete from community_applications where member_owns_email(p_member, email, created_at);
  delete from contact_messages where member_owns_email(p_member, email, created_at);
  delete from newsletter_subscribers where member_owns_email(p_member, email, created_at);
  delete from member_change_requests where member_id = p_member;
  delete from reward_search_events where member_id = p_member;
  delete from member_badges where member_id = p_member;
  update reward_flags set status = 'cleared', review_note = why, reviewed_at = now() where member_id = p_member and status = 'open';

  insert into consent_records (email, member_id, purpose, granted, source, notice) values (m.email, p_member, 'account', false, 'account_deleted', why);
  update consent_records set email = null where member_id = p_member or (email is not null and member_owns_email(p_member, email, created_at));

  update members set full_name = blank, email = tomb, personal_email = null, approved_at = null, approved_by = null, email_verified_at = null, phone = null, company = null, designation = null, leadership_role = null,
    industry = null, city = null, linkedin_url = null, signup_ip_hash = null, leaderboard_visibility = 'hidden', marketing_consent = false,
    status = 'deleted', deleted_at = now(), deleted_email_hash = p_email_hash, deleted_other_hashes = p_other_hashes where id = p_member;
  perform rewards_audit(p_member, 'member', 'account_deleted', 'members', p_member::text, p_member);
end;
$$;

-- -----------------------------------------------------------------------------
-- Only the website's server may call any of this
-- -----------------------------------------------------------------------------
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'member\_%' or p.proname like 'members\_%' or p.proname = 'rewards_delete_member') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

select 'Done. The database is ready, so the new website version can go live now.' as result;
