-- =============================================================================
-- Consent records and account deletion (Digital Personal Data Protection Act, 2023)
-- -----------------------------------------------------------------------------
--   * consent_records is the evidence: who agreed to what, when, and the exact
--     words they saw. Rows are never edited or removed; deleting an account only
--     takes the email address out of them.
--   * members.marketing_consent is the current answer. null = never asked.
--   * Deleting an account removes the person and keeps the points ledger, which
--     can't be edited, attached to an entry without a name.
--
-- Run this BEFORE deploying the website version that uses it. The version that
-- is already live keeps working afterwards.
-- =============================================================================

alter table public.members
  add column marketing_consent boolean,
  add column marketing_consent_at timestamptz,
  add column deleted_at timestamptz,
  add column deleted_email_hash text;   -- keyed hash; stops a second referral reward for a person who comes back
alter table public.members drop constraint members_status_check;
alter table public.members add constraint members_status_check check (status in ('active', 'suspended', 'deleted'));
-- A deleted account can't be switched back on.
alter table public.members add constraint members_deleted_check check ((status = 'deleted') = (deleted_at is not null));
create index members_deleted_hash_idx on public.members (deleted_email_hash) where deleted_email_hash is not null;

-- Kept only for rewards that were paid out, because payment records need a payee.
alter table public.redemption_requests add column payee_name text;

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  email text check (email = lower(email)),   -- null once the account is deleted
  member_id uuid,                            -- no foreign key: the record outlives the account
  purpose text not null check (purpose in ('marketing', 'account', 'enquiry', 'meeting', 'event', 'vendor_listing', 'community', 'contact', 'newsletter')),
  granted boolean not null,
  source text not null,                      -- where the answer was given, e.g. sign_up
  notice text not null,                      -- the words shown
  reference text,                            -- e.g. the enquiry it belongs to
  recorded_by uuid,                          -- team member, when someone asked us by phone or email
  created_at timestamptz not null default now()
);
create index consent_records_email_idx on public.consent_records (email, created_at desc);
create index consent_records_member_idx on public.consent_records (member_id, created_at desc);

create or replace function public.consent_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.email is null and (to_jsonb(new) - 'email') = (to_jsonb(old) - 'email') then return new; end if;
  raise exception 'consent_records is append-only.';
end;
$$;
create trigger consent_records_immutable before update or delete on public.consent_records
  for each row execute function public.consent_guard();
create trigger consent_records_no_truncate before truncate on public.consent_records
  for each statement execute function public.consent_guard();

alter table public.consent_records enable row level security;
revoke all on public.consent_records from anon, authenticated;
grant all on public.consent_records to service_role;
grant select on public.consent_records to authenticated;
create policy "consent_records: admins read" on public.consent_records for select to authenticated using (public.has_admin_role(array['admin']));

-- -----------------------------------------------------------------------------
-- A member's answer about events, offers and vendor services
-- -----------------------------------------------------------------------------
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
    update newsletter_subscribers set status = 'unsubscribed' where email = m.email and status = 'subscribed';
  end if;
end;
$$;

-- The public unsubscribe page. It can only ever stop contact. Says nothing about whether the address is known.
create or replace function public.consent_unsubscribe(p_email text, p_notice text) returns void
language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email)); mid uuid;
begin
  select id into mid from members where email = e and marketing_consent;
  if mid is not null then perform consent_set_marketing(mid, false, 'unsubscribe_page', p_notice); end if;
  update newsletter_subscribers set status = 'unsubscribed' where email = e and status = 'subscribed';
  if found then
    insert into consent_records (email, purpose, granted, source, notice) values (e, 'newsletter', false, 'unsubscribe_page', p_notice);
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Account deletion. All or nothing. The website removes the login afterwards.
-- -----------------------------------------------------------------------------
create or replace function public.rewards_delete_member(p_member uuid, p_email_hash text) returns void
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
    where lower(i.buyer_email) = m.email or exists (select 1 from enquiry_rewards e where e.inquiry_id = i.id and e.member_id = p_member);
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
    where ev.id = g.event_id and lower(g.email) = m.email and g.status in ('registered', 'confirmed', 'waitlisted') and coalesce(ev.ends_at, ev.starts_at) > now();
  update event_registrations set full_name = blank, email = tomb, phone = 'Removed', company = 'Removed', designation = 'Removed' where lower(email) = m.email;

  delete from community_applications where lower(email) = m.email;
  delete from contact_messages where lower(email) = m.email;
  delete from newsletter_subscribers where lower(email) = m.email;
  delete from reward_search_events where member_id = p_member;
  delete from member_badges where member_id = p_member;
  update reward_flags set status = 'cleared', review_note = why, reviewed_at = now() where member_id = p_member and status = 'open';

  insert into consent_records (email, member_id, purpose, granted, source, notice) values (m.email, p_member, 'account', false, 'account_deleted', why);
  update consent_records set email = null where member_id = p_member or email = m.email;

  update members set full_name = blank, email = tomb, email_verified_at = null, phone = null, company = null, designation = null, leadership_role = null,
    industry = null, city = null, linkedin_url = null, signup_ip_hash = null, leaderboard_visibility = 'hidden', marketing_consent = false,
    status = 'deleted', deleted_at = now(), deleted_email_hash = p_email_hash where id = p_member;
  perform rewards_audit(p_member, 'member', 'account_deleted', 'members', p_member::text, p_member);
end;
$$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'consent\_%' or p.proname = 'rewards_delete_member') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
