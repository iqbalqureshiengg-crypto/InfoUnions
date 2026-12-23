-- =============================================================================
-- Rewards programme — the logic
-- -----------------------------------------------------------------------------
-- Every credit, debit, reversal and status change happens in these functions, so
-- it is all-or-nothing and can't be bypassed. Only the website's server
-- (service role) may call them: see the revoke block at the end.
--
-- Messages raised with errcode P0001 are written for people and shown as they are.
-- =============================================================================

create or replace function public.rewards_audit(
  p_actor uuid, p_actor_type text, p_action text, p_entity_type text, p_entity_id text,
  p_member uuid default null, p_reason text default null, p_details jsonb default '{}'::jsonb
) returns void language sql security definer set search_path = public as $$
  insert into reward_audit_logs (actor_id, actor_type, action, entity_type, entity_id, member_id, reason, details)
  values (p_actor, p_actor_type, p_action, p_entity_type, p_entity_id, p_member, p_reason, coalesce(p_details, '{}'::jsonb));
$$;

-- -----------------------------------------------------------------------------
-- Guard rails: history can't be rewritten
-- -----------------------------------------------------------------------------
create or replace function public.rewards_block_change() returns trigger language plpgsql as $$
begin
  raise exception '% is append-only. Add a reversal or adjustment instead.', tg_table_name;
end;
$$;
create trigger reward_transactions_immutable before update or delete on public.reward_transactions
  for each row execute function public.rewards_block_change();
create trigger reward_transactions_no_truncate before truncate on public.reward_transactions
  for each statement execute function public.rewards_block_change();
create trigger reward_audit_logs_immutable before update or delete on public.reward_audit_logs
  for each row execute function public.rewards_block_change();
create trigger reward_audit_logs_no_truncate before truncate on public.reward_audit_logs
  for each statement execute function public.rewards_block_change();

-- Records every change staff make to the rules, with before and after.
create or replace function public.rewards_audit_config() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  r jsonb := coalesce(n, o);
begin
  if auth.uid() is not null and (tg_op <> 'UPDATE' or (o - 'updated_at') is distinct from (n - 'updated_at')) then
    perform rewards_audit(auth.uid(), 'staff', lower(tg_op), tg_table_name,
      coalesce(r->>'id', r->>'key', r->>'event_id'), null, null,
      jsonb_strip_nulls(jsonb_build_object(
        'before', (select jsonb_object_agg(key, value) from jsonb_each(o) where n is null or value is distinct from n->key),
        'after', (select jsonb_object_agg(key, value) from jsonb_each(n) where o is null or value is distinct from o->key))));
  end if;
  return null;
end;
$$;
do $$
declare t text;
begin
  foreach t in array array['reward_settings', 'reward_activities', 'redemption_options', 'reward_badges', 'event_reward_rules',
    'sponsors', 'reward_campaigns', 'gift_items', 'quizzes', 'quiz_questions'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.rewards_audit_config()', t || '_audit', t);
  end loop;
end;
$$;

-- Once a quiz is running its questions are frozen, so everybody answers the same quiz.
create or replace function public.rewards_guard_questions() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from quiz_attempts where quiz_id = coalesce(new.quiz_id, old.quiz_id)) then
    raise exception 'Members have already started this quiz, so its questions can''t be changed.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger quiz_questions_frozen before insert or update or delete on public.quiz_questions
  for each row execute function public.rewards_guard_questions();

-- -----------------------------------------------------------------------------
-- Wallet
-- -----------------------------------------------------------------------------
create or replace function public.rewards_create_wallet() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into member_wallets (member_id) values (new.id);
  return null;
end;
$$;
create trigger members_create_wallet after insert on public.members
  for each row execute function public.rewards_create_wallet();

create or replace function public.rewards_apply_transaction() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update member_wallets set
    available = available + new.points,
    earned    = earned    + case when new.kind = 'earn' or (new.kind = 'adjustment' and new.points > 0) then new.points else 0 end,
    deducted  = deducted  - case when new.kind = 'adjustment' and new.points < 0 then new.points else 0 end,
    redeemed  = redeemed  - case when new.kind in ('redemption', 'redemption_refund') then new.points else 0 end,
    reversed  = reversed  - case when new.kind = 'reversal' then new.points else 0 end,
    expired   = expired   - case when new.kind = 'expiry' then new.points else 0 end,
    updated_at = now()
  where member_id = new.member_id;
  return null;
end;
$$;
create trigger reward_transactions_apply after insert on public.reward_transactions
  for each row execute function public.rewards_apply_transaction();

-- Locks a member's wallet so two requests at the same moment can't both pass a limit or balance check.
create or replace function public.rewards_lock_wallet(p_member uuid) returns public.member_wallets
language plpgsql security definer set search_path = public as $$
declare w member_wallets;
begin
  select * into w from member_wallets where member_id = p_member for update;
  if not found then raise exception 'Member not found.' using errcode = 'P0001'; end if;
  return w;
end;
$$;

-- Any wallet whose totals differ from its ledger. Should always be empty.
create or replace function public.rewards_reconcile() returns table (member_id uuid, wallet_available int, ledger_available bigint)
language sql stable security definer set search_path = public as $$
  select w.member_id, w.available, coalesce(sum(t.points), 0)
  from member_wallets w left join reward_transactions t on t.member_id = w.member_id
  group by w.member_id, w.available, w.earned, w.deducted, w.redeemed, w.reversed, w.expired
  having w.available <> coalesce(sum(t.points), 0)
      or w.available <> w.earned - w.deducted - w.redeemed - w.reversed - w.expired;
$$;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function public.rewards_profile_percent(p_member uuid) returns int
language sql stable security definer set search_path = public as $$
  select (100 * count(*) filter (where nullif(trim(to_jsonb(m) ->> f), '') is not null) / count(*))::int
  from members m, reward_settings s, unnest(s.profile_fields) f
  where m.id = p_member;
$$;

-- True when the member works for the vendor (portal login, or same company email domain).
create or replace function public.rewards_vendor_conflict(p_member uuid, p_vendor uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from vendor_users where user_id = p_member and vendor_id = p_vendor)
    or exists (
      select 1 from members m where m.id = p_member and split_part(m.email, '@', 2) in (
        select lower(split_part(business_email, '@', 2)) from vendor_private where vendor_id = p_vendor and business_email is not null
        union select split_part(email, '@', 2) from vendor_users where vendor_id = p_vendor));
$$;

create or replace function public.rewards_flag(p_member uuid, p_kind text, p_details jsonb) returns void
language sql security definer set search_path = public as $$
  insert into reward_flags (member_id, kind, details) values (p_member, p_kind, p_details)
  on conflict (member_id, kind) where status = 'open' do nothing;
$$;

create or replace function public.rewards_metric(p_member uuid, p_metric text) returns bigint
language sql stable security definer set search_path = public as $$
  select case p_metric
    when 'points_earned' then (select (earned - reversed)::bigint from member_wallets where member_id = p_member)
    when 'events_attended' then (select count(*) from event_attendance where member_id = p_member and status = 'verified')
    when 'searches_rewarded' then (select count(*) from reward_search_events where member_id = p_member and outcome = 'rewarded')
    when 'enquiries_validated' then (select count(*) from enquiry_rewards where member_id = p_member and status = 'validated')
    when 'meetings_verified' then (select count(*) from vendor_meetings where member_id = p_member and status = 'verified')
    when 'quizzes_taken' then (select count(*) from quiz_attempts where member_id = p_member and submitted_at is not null)
    when 'quizzes_won' then (select count(*) from quiz_winners where member_id = p_member)
    when 'referrals_verified' then (select count(*) from referrals where referrer_id = p_member and status = 'verified')
  end;
$$;

create or replace function public.rewards_evaluate_badges(p_member uuid) returns void
language sql security definer set search_path = public as $$
  insert into member_badges (member_id, badge_key)
  select p_member, b.key from reward_badges b
  where b.enabled
    and not exists (select 1 from member_badges x where x.member_id = p_member and x.badge_key = b.key)
    and rewards_metric(p_member, b.metric) >= b.threshold
  on conflict do nothing;
$$;

-- -----------------------------------------------------------------------------
-- THE credit function. Nothing else inserts "earn" rows.
-- Returns {"awarded": true, "points", "transaction_id"} or {"awarded": false, "reason"}.
-- -----------------------------------------------------------------------------
create or replace function public.rewards_credit(
  p_member uuid, p_activity text, p_key text, p_source_type text, p_source_id uuid, p_description text,
  p_points int default null, p_campaign uuid default null, p_activity_at timestamptz default now(), p_actor uuid default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a reward_activities;
  existing reward_transactions;
  pts int;
  camp uuid;
  tx uuid;
  day_start timestamptz := date_trunc('day', p_activity_at at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  month_start timestamptz := date_trunc('month', p_activity_at at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
begin
  perform rewards_lock_wallet(p_member);

  select * into existing from reward_transactions where idempotency_key = p_key;
  if found then
    return jsonb_build_object('awarded', false, 'reason', 'already_awarded', 'transaction_id', existing.id);
  end if;
  if not (select programme_enabled from reward_settings) then return jsonb_build_object('awarded', false, 'reason', 'programme_off'); end if;
  if not exists (select 1 from members where id = p_member and status = 'active' and email_verified_at is not null) then
    return jsonb_build_object('awarded', false, 'reason', 'member_inactive');
  end if;
  select * into a from reward_activities where key = p_activity;
  if not found or not a.enabled then return jsonb_build_object('awarded', false, 'reason', 'activity_disabled'); end if;

  if a.daily_limit is not null and (
    select count(*) from reward_transactions where member_id = p_member and kind = 'earn' and activity_key = p_activity
      and activity_at >= day_start and activity_at < day_start + interval '1 day') >= a.daily_limit then
    return jsonb_build_object('awarded', false, 'reason', 'daily_limit');
  end if;
  if a.monthly_limit is not null and (
    select count(*) from reward_transactions where member_id = p_member and kind = 'earn' and activity_key = p_activity
      and activity_at >= month_start
      and activity_at < (date_trunc('month', p_activity_at at time zone 'Asia/Kolkata') + interval '1 month') at time zone 'Asia/Kolkata') >= a.monthly_limit then
    return jsonb_build_object('awarded', false, 'reason', 'monthly_limit');
  end if;

  pts := coalesce(p_points, a.points);

  -- A sponsor pays only while its campaign is running and has budget left; otherwise InfoUnions does.
  if p_campaign is not null then
    select c.id into camp from reward_campaigns c
    where c.id = p_campaign and c.status = 'active' and now() between c.starts_at and c.ends_at and c.points_budget is not null
    for update;
    if camp is not null and rewards_campaign_points(camp) + pts > (select points_budget from reward_campaigns where id = camp) then
      camp := null;
    end if;
  end if;

  insert into reward_transactions (member_id, kind, activity_key, points, description, idempotency_key, source_type, source_id,
    funding_source, campaign_id, activity_at, created_by)
  values (p_member, 'earn', p_activity, pts, p_description, p_key, p_source_type, p_source_id,
    case when camp is null then 'infounions' else 'sponsor' end, camp, p_activity_at, p_actor)
  returning id into tx;

  perform rewards_evaluate_badges(p_member);
  return jsonb_build_object('awarded', true, 'points', pts, 'transaction_id', tx);
end;
$$;

-- Points a sponsor has funded so far, net of reversals.
create or replace function public.rewards_campaign_points(p_campaign uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(points), 0) from reward_transactions where campaign_id = p_campaign;
$$;

-- -----------------------------------------------------------------------------
-- Profile, referrals, and catching up after sign-in
-- -----------------------------------------------------------------------------
create or replace function public.rewards_check_referral(p_referred uuid, p_actor uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  r referrals; me members; ref members; res jsonb; flags text[] := '{}';
begin
  select * into r from referrals where referred_id = p_referred and status in ('registered', 'verified') and transaction_id is null for update;
  if not found then return; end if;
  select * into me from members where id = r.referred_id;
  select * into ref from members where id = r.referrer_id;
  if r.status = 'registered' then
    if me.email_verified_at is null or me.status <> 'active' then return; end if;
    if (select referral_requires_profile from reward_settings) and rewards_profile_percent(me.id) < 100 then return; end if;
    -- Signs that both accounts belong to one person go to staff instead of paying out.
    if p_actor is null then
      if me.signup_ip_hash is not null and me.signup_ip_hash = ref.signup_ip_hash then flags := array_append(flags, 'same_network'); end if;
      if regexp_replace(coalesce(me.phone, ''), '\D', '', 'g') <> ''
        and right(regexp_replace(me.phone, '\D', '', 'g'), 10) = right(regexp_replace(coalesce(ref.phone, ''), '\D', '', 'g'), 10) then flags := array_append(flags, 'same_phone'); end if;
      if lower(coalesce(me.linkedin_url, '')) <> '' and lower(rtrim(me.linkedin_url, '/')) = lower(rtrim(coalesce(ref.linkedin_url, ''), '/')) then flags := array_append(flags, 'same_linkedin'); end if;
      if (select count(*) from referrals where referrer_id = r.referrer_id and created_at > now() - interval '1 day') > 10 then flags := array_append(flags, 'many_in_one_day'); end if;
      if cardinality(flags) > 0 then
        update referrals set status = 'flagged', outcome = array_to_string(flags, ',') where id = r.id;
        perform rewards_flag(r.referrer_id, 'referral', jsonb_build_object('referral_id', r.id, 'signs', flags));
        return;
      end if;
    end if;
    update referrals set status = 'verified', verified_at = now() where id = r.id;
  end if;
  res := rewards_credit(r.referrer_id, 'referral', 'referral:' || r.id, 'referral', r.id, 'Verified referral', null, null, r.created_at, p_actor);
  update referrals set transaction_id = (res ->> 'transaction_id')::uuid, outcome = coalesce(res ->> 'reason', 'awarded') where id = r.id;
  perform rewards_evaluate_badges(r.referrer_id);
end;
$$;

create or replace function public.rewards_review_referral(p_referral uuid, p_actor uuid, p_approve boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare r referrals;
begin
  select * into r from referrals where id = p_referral for update;
  if not found or r.status <> 'flagged' then raise exception 'This referral isn''t waiting for review.' using errcode = 'P0001'; end if;
  if p_actor in (r.referrer_id, r.referred_id) then raise exception 'You can''t review a referral you are part of.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_note, ''))) < 10 then raise exception 'Add a reason of at least 10 characters.' using errcode = 'P0001'; end if;
  update referrals set status = case when p_approve then 'registered' else 'rejected' end, reviewed_by = p_actor, reviewed_at = now(), review_note = trim(p_note) where id = r.id;
  perform rewards_audit(p_actor, 'staff', case when p_approve then 'referral_approved' else 'referral_rejected' end, 'referrals', r.id::text, r.referrer_id, trim(p_note));
  -- An open flag blocks redemptions, so close it once every flagged referral has been decided.
  if not exists (select 1 from referrals where referrer_id = r.referrer_id and status = 'flagged') then
    update reward_flags set status = case when p_approve then 'cleared' else 'confirmed' end, review_note = trim(p_note), reviewed_by = p_actor, reviewed_at = now()
      where member_id = r.referrer_id and kind = 'referral' and status = 'open';
  end if;
  if p_approve then perform rewards_check_referral(r.referred_id, p_actor); end if;
end;
$$;

-- Awards anything a member already qualifies for. Safe to run any number of times.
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
  -- Events attended with this email address before the account existed.
  update event_attendance a set member_id = p_member
  from event_registrations r where r.id = a.registration_id and a.member_id is null and lower(r.email) = m.email;
  for att in select id from event_attendance where member_id = p_member and status = 'verified' and transaction_id is null loop
    perform rewards_settle_attendance(att);
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- Event attendance
-- -----------------------------------------------------------------------------
create or replace function public.rewards_settle_attendance(p_attendance uuid) returns text
language plpgsql security definer set search_path = public as $$
declare a event_attendance; r event_reward_rules; ev events; res jsonb; why text;
begin
  select * into a from event_attendance where id = p_attendance for update;
  if a.status <> 'verified' or a.transaction_id is not null then return coalesce(a.outcome, a.status); end if;
  select * into r from event_reward_rules where event_id = a.event_id and enabled;
  if a.member_id is null then why := 'no_member_account';
  elsif r.event_id is null then why := 'event_not_eligible';
  else
    select * into ev from events where id = a.event_id;
    res := rewards_credit(a.member_id, 'event_' || a.mode || '_' || r.audience_level, 'event:' || a.event_id || ':' || a.member_id,
      'event', a.event_id, 'Attended: ' || ev.title, r.points_override, r.campaign_id, ev.starts_at);
    why := coalesce(res ->> 'reason', 'awarded');
  end if;
  update event_attendance set outcome = why, transaction_id = (res ->> 'transaction_id')::uuid where id = a.id;
  if a.member_id is not null then perform rewards_evaluate_badges(a.member_id); end if;
  return why;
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
  select id into mem from members where email = lower(reg.email) and email_verified_at is not null;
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

create or replace function public.rewards_decide_attendance(p_attendance uuid, p_actor uuid, p_approve boolean) returns text
language plpgsql security definer set search_path = public as $$
declare a event_attendance;
begin
  select * into a from event_attendance where id = p_attendance for update;
  if not found or a.status not in ('pending', 'insufficient') then raise exception 'This attendance isn''t waiting for a decision.' using errcode = 'P0001'; end if;
  if a.member_id = p_actor then raise exception 'You can''t approve your own attendance.' using errcode = 'P0001'; end if;
  update event_attendance set status = case when p_approve then 'verified' else 'rejected' end, decided_by = p_actor, decided_at = now() where id = a.id;
  perform rewards_audit(p_actor, 'staff', case when p_approve then 'attendance_approved' else 'attendance_rejected' end, 'event_attendance', a.id::text, a.member_id);
  if not p_approve then return 'rejected'; end if;
  update event_registrations set status = 'attended' where id = a.registration_id;
  return rewards_settle_attendance(a.id);
end;
$$;

-- -----------------------------------------------------------------------------
-- Company search
-- -----------------------------------------------------------------------------
create or replace function public.rewards_claim_search(p_member uuid, p_query text, p_category text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  s reward_settings; trm text; cat text; key text; res text; ev uuid := gen_random_uuid(); credit jsonb; vend uuid;
begin
  select * into s from reward_settings;
  if not s.programme_enabled then return jsonb_build_object('awarded', false, 'reason', 'programme_off'); end if;
  perform rewards_lock_wallet(p_member);
  trm := left(lower(regexp_replace(trim(coalesce(p_query, '')), '\s+', ' ', 'g')), 100);
  select slug into cat from vendor_categories where slug = p_category and is_active;
  if length(trm) < 3 and (trm <> '' or cat is null) then return jsonb_build_object('awarded', false, 'reason', 'too_short'); end if;

  -- "palo", "palo alto" and "Palo Alto Networks" all count as the same company.
  if trm <> '' then
    select id into vend from vendors where status = 'approved'
      and name ilike '%' || replace(replace(replace(trm, '\', '\\'), '%', '\%'), '_', '\_') || '%' order by length(name), name limit 1;
  end if;
  key := case when vend is not null then 'vendor:' || vend when trm <> '' then 'term:' || trm else 'category:' || cat end;

  if not exists (select 1 from search_vendors(nullif(trm, ''), cat, null, 'alphabetical', 1, 0)) then res := 'no_results';
  elsif exists (select 1 from reward_search_events where member_id = p_member and company_key = key and outcome = 'rewarded'
    and created_at > now() - make_interval(hours => s.search_repeat_hours)) then res := 'repeat';
  elsif exists (select 1 from reward_search_events where member_id = p_member and created_at > now() - make_interval(secs => s.search_min_seconds)) then res := 'too_fast';
  else
    credit := rewards_credit(p_member, 'company_search', 'search:' || ev, 'search', ev,
      'Company search: ' || coalesce(nullif(trm, ''), (select name from vendor_categories where slug = cat)));
    res := case when (credit ->> 'awarded')::boolean then 'rewarded' else credit ->> 'reason' end;
  end if;
  insert into reward_search_events (id, member_id, term, company_key, outcome) values (ev, p_member, coalesce(nullif(trm, ''), cat), key, res);
  if res = 'rewarded' then perform rewards_evaluate_badges(p_member); end if;

  -- People don't run this many searches; scripts do.
  if (select count(*) from reward_search_events where member_id = p_member and created_at > now() - interval '1 hour') > 60
    or (select count(*) from reward_search_events where member_id = p_member and outcome = 'too_fast' and created_at > now() - interval '1 hour') > 15 then
    perform rewards_flag(p_member, 'automated_search', jsonb_build_object('last_term', trm));
  end if;
  return jsonb_build_object('awarded', res = 'rewarded', 'reason', res, 'points', credit -> 'points');
end;
$$;

-- -----------------------------------------------------------------------------
-- Vendor enquiries
-- -----------------------------------------------------------------------------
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
    when lower(i.buyer_email) <> m.email then 'different_email'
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

create or replace function public.rewards_release_enquiry(p_inquiry uuid, p_actor uuid) returns void
language plpgsql security definer set search_path = public as $$
declare e enquiry_rewards;
begin
  select * into e from enquiry_rewards where inquiry_id = p_inquiry for update;
  if not found or e.status <> 'submitted' then return; end if;
  update enquiry_rewards set status = 'under_review', released_at = now() where inquiry_id = p_inquiry;
  perform rewards_audit(p_actor, 'staff', 'enquiry_released', 'enquiry_rewards', p_inquiry::text, e.member_id);
end;
$$;

create or replace function public.rewards_award_enquiry(p_inquiry uuid, p_actor uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e enquiry_rewards; i vendor_inquiries; res jsonb;
begin
  select * into e from enquiry_rewards where inquiry_id = p_inquiry;
  select * into i from vendor_inquiries where id = p_inquiry;
  if e.eligible then
    res := rewards_credit(e.member_id, 'vendor_enquiry', 'enquiry:' || p_inquiry, 'enquiry', p_inquiry,
      'Valid vendor enquiry: ' || i.vendor_name_snapshot, null, null, i.created_at, p_actor);
    update enquiry_rewards set outcome = coalesce(res ->> 'reason', 'awarded'), transaction_id = (res ->> 'transaction_id')::uuid where inquiry_id = p_inquiry;
  else
    res := jsonb_build_object('awarded', false, 'reason', e.outcome);
  end if;
  perform rewards_evaluate_badges(e.member_id);
  return res;
end;
$$;

-- The vendor's own decision. p_actor must be an active login of the vendor the enquiry was sent to.
create or replace function public.rewards_vendor_decide_enquiry(p_inquiry uuid, p_actor uuid, p_valid boolean, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e enquiry_rewards;
begin
  select * into e from enquiry_rewards where inquiry_id = p_inquiry for update;
  if not found or not exists (select 1 from vendor_users where user_id = p_actor and vendor_id = e.vendor_id and is_active) then
    raise exception 'Enquiry not found.' using errcode = 'P0001';
  end if;
  if e.status <> 'under_review' then raise exception 'This enquiry has already been decided.' using errcode = 'P0001'; end if;
  if not p_valid and length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'Please give a reason of at least 10 characters.' using errcode = 'P0001'; end if;
  update enquiry_rewards set status = case when p_valid then 'validated' else 'rejected' end, decided_by = p_actor, decided_at = now(),
    rejection_reason = case when p_valid then null else trim(p_reason) end where inquiry_id = p_inquiry;
  perform rewards_audit(p_actor, 'vendor', case when p_valid then 'enquiry_validated' else 'enquiry_rejected' end, 'enquiry_rewards', p_inquiry::text, e.member_id, nullif(trim(coalesce(p_reason, '')), ''));
  if p_valid then return rewards_award_enquiry(p_inquiry, null); end if;
  return jsonb_build_object('awarded', false, 'reason', 'rejected');
end;
$$;

create or replace function public.rewards_dispute_enquiry(p_inquiry uuid, p_member uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare e enquiry_rewards;
begin
  select * into e from enquiry_rewards where inquiry_id = p_inquiry and member_id = p_member for update;
  if not found then raise exception 'Enquiry not found.' using errcode = 'P0001'; end if;
  if e.status <> 'rejected' or e.resolved_at is not null then raise exception 'This enquiry can''t be disputed.' using errcode = 'P0001'; end if;
  if e.decided_at < now() - interval '30 days' then raise exception 'Disputes must be raised within 30 days of the decision.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_reason, ''))) < 20 then raise exception 'Please explain in at least 20 characters.' using errcode = 'P0001'; end if;
  update enquiry_rewards set status = 'disputed', dispute_reason = trim(p_reason), disputed_at = now() where inquiry_id = p_inquiry;
  perform rewards_audit(p_member, 'member', 'enquiry_disputed', 'enquiry_rewards', p_inquiry::text, p_member, trim(p_reason));
end;
$$;

-- Staff step in only for disputes, vendors who don't answer in time, or spam that never reached the vendor.
create or replace function public.rewards_resolve_enquiry(p_inquiry uuid, p_actor uuid, p_valid boolean, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e enquiry_rewards; days int := (select enquiry_review_days from reward_settings);
begin
  select * into e from enquiry_rewards where inquiry_id = p_inquiry for update;
  if not found then raise exception 'Enquiry not found.' using errcode = 'P0001'; end if;
  if e.member_id = p_actor then raise exception 'You can''t decide on your own enquiry.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_note, ''))) < 10 then raise exception 'Add a reason of at least 10 characters.' using errcode = 'P0001'; end if;
  if not (e.status = 'disputed'
    or (e.status = 'under_review' and e.released_at < now() - make_interval(days => days))
    or (e.status = 'submitted' and not p_valid)) then
    raise exception 'The vendor decides first. You can step in on a dispute, or % days after the enquiry reached the vendor.', days using errcode = 'P0001';
  end if;
  update enquiry_rewards set status = case when p_valid then 'validated' else 'rejected' end, resolved_by = p_actor, resolved_at = now(), resolution_note = trim(p_note),
    rejection_reason = case when p_valid then rejection_reason else coalesce(rejection_reason, trim(p_note)) end where inquiry_id = p_inquiry;
  perform rewards_audit(p_actor, 'staff', case when p_valid then 'enquiry_validated' else 'enquiry_rejected' end, 'enquiry_rewards', p_inquiry::text, e.member_id, trim(p_note));
  if p_valid then return rewards_award_enquiry(p_inquiry, p_actor); end if;
  return jsonb_build_object('awarded', false, 'reason', 'rejected');
end;
$$;

-- -----------------------------------------------------------------------------
-- Vendor meetings
-- -----------------------------------------------------------------------------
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
  insert into vendor_meetings (member_id, vendor_id, topic, agenda, mode, preferred_times)
  values (p_member, p_vendor, p_topic, p_agenda, p_mode, p_preferred) returning id into mid;
  perform rewards_audit(p_member, 'member', 'meeting_requested', 'vendor_meetings', mid::text, p_member);
  return mid;
end;
$$;

create or replace function public.rewards_schedule_meeting(p_meeting uuid, p_actor uuid, p_at timestamptz, p_details text) returns void
language plpgsql security definer set search_path = public as $$
declare m vendor_meetings;
begin
  select * into m from vendor_meetings where id = p_meeting for update;
  if not found or not exists (select 1 from vendor_users where user_id = p_actor and vendor_id = m.vendor_id and is_active) then
    raise exception 'Meeting not found.' using errcode = 'P0001';
  end if;
  if m.status = 'requested' or (m.status = 'scheduled' and m.scheduled_at > now()) then
    if p_at is null or p_at <= now() then raise exception 'Choose a date and time in the future.' using errcode = 'P0001'; end if;
    update vendor_meetings set status = 'scheduled', scheduled_at = p_at, meeting_details = p_details where id = m.id;
    perform rewards_audit(p_actor, 'vendor', 'meeting_scheduled', 'vendor_meetings', m.id::text, m.member_id, null, jsonb_build_object('at', p_at));
  else
    raise exception 'This meeting can no longer be rescheduled.' using errcode = 'P0001';
  end if;
end;
$$;

-- p_side is 'member' or 'vendor'; the caller's right to act for that side is checked here.
create or replace function public.rewards_cancel_meeting(p_meeting uuid, p_side text, p_actor uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare m vendor_meetings;
begin
  select * into m from vendor_meetings where id = p_meeting for update;
  perform rewards_check_meeting_side(m, p_side, p_actor);
  if m.status not in ('requested', 'scheduled') then raise exception 'This meeting can no longer be cancelled.' using errcode = 'P0001'; end if;
  update vendor_meetings set status = 'cancelled', cancelled_by = p_side, cancel_reason = nullif(trim(coalesce(p_reason, '')), '') where id = m.id;
  perform rewards_audit(p_actor, p_side, 'meeting_cancelled', 'vendor_meetings', m.id::text, m.member_id, nullif(trim(coalesce(p_reason, '')), ''));
end;
$$;

create or replace function public.rewards_check_meeting_side(m public.vendor_meetings, p_side text, p_actor uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if m.id is null or not coalesce(case p_side
      when 'member' then m.member_id = p_actor
      when 'vendor' then exists (select 1 from vendor_users where user_id = p_actor and vendor_id = m.vendor_id and is_active)
    end, false) then
    raise exception 'Meeting not found.' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.rewards_award_meeting(p_meeting uuid, p_actor uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m vendor_meetings; res jsonb; gap int := (select meeting_repeat_days from reward_settings);
begin
  perform rewards_lock_wallet((select member_id from vendor_meetings where id = p_meeting));
  select * into m from vendor_meetings where id = p_meeting;
  if rewards_vendor_conflict(m.member_id, m.vendor_id) then res := jsonb_build_object('awarded', false, 'reason', 'vendor_conflict');
  elsif exists (select 1 from vendor_meetings o where o.member_id = m.member_id and o.vendor_id = m.vendor_id and o.id <> m.id and o.transaction_id is not null
    and abs(extract(epoch from o.scheduled_at - m.scheduled_at)) < gap * 86400) then res := jsonb_build_object('awarded', false, 'reason', 'repeat_vendor');
  else
    res := rewards_credit(m.member_id, 'vendor_meeting', 'meeting:' || m.id, 'meeting', m.id,
      'Completed vendor meeting: ' || (select name from vendors where id = m.vendor_id), null, null, m.scheduled_at, p_actor);
  end if;
  update vendor_meetings set outcome = coalesce(res ->> 'reason', 'awarded'), transaction_id = (res ->> 'transaction_id')::uuid where id = m.id;
  perform rewards_evaluate_badges(m.member_id);
  return res;
end;
$$;

create or replace function public.rewards_confirm_meeting(p_meeting uuid, p_side text, p_actor uuid, p_completed boolean, p_note text) returns text
language plpgsql security definer set search_path = public as $$
declare m vendor_meetings; st text; note text := nullif(trim(coalesce(p_note, '')), '');
begin
  select * into m from vendor_meetings where id = p_meeting for update;
  perform rewards_check_meeting_side(m, p_side, p_actor);
  if m.status not in ('scheduled', 'confirmed_by_member', 'confirmed_by_vendor', 'disputed') or m.resolved_at is not null then
    raise exception 'This meeting isn''t waiting for confirmation.' using errcode = 'P0001';
  end if;
  if m.scheduled_at > now() then raise exception 'You can confirm once the meeting time has passed.' using errcode = 'P0001'; end if;
  if (p_side = 'member' and m.member_completed is not null) or (p_side = 'vendor' and m.vendor_completed is not null) then
    raise exception 'You have already answered for this meeting.' using errcode = 'P0001';
  end if;
  if not p_completed and length(coalesce(note, '')) < 10 then raise exception 'Please say what happened in at least 10 characters.' using errcode = 'P0001'; end if;
  if p_side = 'member' then
    update vendor_meetings set member_completed = p_completed, member_responded_at = now(), member_note = note where id = m.id returning * into m;
  else
    update vendor_meetings set vendor_completed = p_completed, vendor_responded_at = now(), vendor_note = note where id = m.id returning * into m;
  end if;
  st := case
    when m.member_completed and m.vendor_completed then 'verified'
    when m.member_completed = false and m.vendor_completed = false then 'cancelled'
    when m.member_completed = false or m.vendor_completed = false then 'disputed'
    when m.member_completed then 'confirmed_by_member'
    else 'confirmed_by_vendor' end;
  update vendor_meetings set status = st, cancel_reason = case when st = 'cancelled' then 'Both sides said the meeting did not take place.' else cancel_reason end where id = m.id;
  perform rewards_audit(p_actor, p_side, case when p_completed then 'meeting_confirmed' else 'meeting_denied' end, 'vendor_meetings', m.id::text, m.member_id, note, jsonb_build_object('status', st));
  if st = 'verified' then perform rewards_award_meeting(m.id, null); end if;
  return st;
end;
$$;

create or replace function public.rewards_resolve_meeting(p_meeting uuid, p_actor uuid, p_completed boolean, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m vendor_meetings;
begin
  select * into m from vendor_meetings where id = p_meeting for update;
  if not found or m.status <> 'disputed' then raise exception 'Only disputed meetings need a decision.' using errcode = 'P0001'; end if;
  if m.member_id = p_actor then raise exception 'You can''t decide on your own meeting.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_note, ''))) < 10 then raise exception 'Add a reason of at least 10 characters.' using errcode = 'P0001'; end if;
  update vendor_meetings set status = case when p_completed then 'verified' else 'cancelled' end, cancelled_by = case when p_completed then null else 'staff' end,
    resolved_by = p_actor, resolved_at = now(), resolution_note = trim(p_note) where id = m.id;
  perform rewards_audit(p_actor, 'staff', case when p_completed then 'meeting_verified' else 'meeting_rejected' end, 'vendor_meetings', m.id::text, m.member_id, trim(p_note));
  if p_completed then return rewards_award_meeting(m.id, p_actor); end if;
  return jsonb_build_object('awarded', false, 'reason', 'rejected');
end;
$$;

-- -----------------------------------------------------------------------------
-- Quizzes
-- -----------------------------------------------------------------------------
create or replace function public.rewards_start_quiz(p_quiz uuid, p_member uuid) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare q quizzes; t timestamptz;
begin
  select * into q from quizzes where id = p_quiz;
  if not found or not (select programme_enabled from reward_settings) or q.status <> 'published' or now() not between q.opens_at and q.closes_at then
    raise exception 'This quiz isn''t open.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from members where id = p_member and status = 'active' and email_verified_at is not null) then raise exception 'Your account can''t take part right now.' using errcode = 'P0001'; end if;
  if exists (select 1 from admin_users where id = p_member) then raise exception 'Team accounts can''t enter quizzes.' using errcode = 'P0001'; end if;
  insert into quiz_attempts (quiz_id, member_id, total) values (p_quiz, p_member, (select count(*) from quiz_questions where quiz_id = p_quiz))
  on conflict (quiz_id, member_id) do nothing;
  select started_at into t from quiz_attempts where quiz_id = p_quiz and member_id = p_member;
  return t;
end;
$$;

-- p_answers: {"<question id>": <option index>}
create or replace function public.rewards_submit_quiz(p_quiz uuid, p_member uuid, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a quiz_attempts; q quizzes; sc int; late boolean;
begin
  select * into a from quiz_attempts where quiz_id = p_quiz and member_id = p_member for update;
  if not found then raise exception 'Start the quiz first.' using errcode = 'P0001'; end if;
  if a.submitted_at is not null then raise exception 'You have already submitted this quiz.' using errcode = 'P0001'; end if;
  select * into q from quizzes where id = p_quiz;
  if q.status <> 'published' then raise exception 'This quiz has closed.' using errcode = 'P0001'; end if;
  -- 10 seconds of grace for slow connections.
  late := now() > q.closes_at + interval '10 seconds'
    or (q.time_limit_seconds is not null and now() > a.started_at + make_interval(secs => q.time_limit_seconds + 10));
  select count(*) into sc from quiz_questions where quiz_id = p_quiz and p_answers ->> id::text = correct_index::text;
  update quiz_attempts set submitted_at = now(), answers = p_answers, score = sc, timed_out = late,
    duration_ms = (extract(epoch from now() - started_at) * 1000)::int where id = a.id;
  perform rewards_evaluate_badges(p_member);
  return jsonb_build_object('score', sc, 'total', a.total, 'timed_out', late);
end;
$$;

create or replace function public.rewards_select_winners(p_quiz uuid, p_actor uuid) returns int
language plpgsql security definer set search_path = public as $$
declare q quizzes; w record; n int := 0; wid uuid; res jsonb;
begin
  select * into q from quizzes where id = p_quiz for update;
  if not found or q.status <> 'published' then raise exception 'Winners can only be selected for a published quiz.' using errcode = 'P0001'; end if;
  if now() < q.closes_at then raise exception 'Wait until the quiz has closed.' using errcode = 'P0001'; end if;
  if q.gift_item_id is not null and (select stock from gift_items where id = q.gift_item_id for update) < q.winner_count then
    raise exception 'There isn''t enough prize stock for % winner(s).', q.winner_count using errcode = 'P0001';
  end if;
  for w in
    select a.member_id from quiz_attempts a join members m on m.id = a.member_id
    where a.quiz_id = p_quiz and a.submitted_at is not null and not a.timed_out and a.total > 0
      and m.status = 'active' and a.score * 100 >= q.min_score_percent * a.total
      and not exists (select 1 from admin_users u where u.id = a.member_id)
    order by a.score desc,
      case when q.tie_breaker = 'fastest' then a.duration_ms end,
      case when q.tie_breaker = 'random' then random() end,
      a.submitted_at, a.id
    limit q.winner_count
  loop
    n := n + 1;
    insert into quiz_winners (quiz_id, member_id, rank) values (p_quiz, w.member_id, n) returning id into wid;
    if q.kind = 'daily' then
      res := rewards_credit(w.member_id, 'daily_quiz_win', 'quiz:' || p_quiz || ':' || w.member_id, 'quiz', p_quiz, 'Daily quiz winner: ' || q.title, null, q.campaign_id, q.closes_at, p_actor);
      update quiz_winners set transaction_id = (res ->> 'transaction_id')::uuid, outcome = coalesce(res ->> 'reason', 'awarded') where id = wid;
    else
      -- Sponsored quizzes give the sponsor's gift and never points.
      update quiz_winners set outcome = 'gift' where id = wid;
      if q.gift_item_id is not null then
        update gift_items set stock = stock - 1 where id = q.gift_item_id;
        insert into gift_fulfilments (gift_item_id, member_id, quiz_winner_id) values (q.gift_item_id, w.member_id, wid);
      end if;
    end if;
    perform rewards_evaluate_badges(w.member_id);
  end loop;
  update quizzes set status = 'announced', announced_at = now() where id = p_quiz;
  perform rewards_audit(p_actor, 'staff', 'quiz_winners_selected', 'quizzes', p_quiz::text, null, null, jsonb_build_object('winners', n, 'tie_breaker', q.tie_breaker));
  return n;
end;
$$;

-- -----------------------------------------------------------------------------
-- Redemption
-- -----------------------------------------------------------------------------
create or replace function public.rewards_request_redemption(
  p_member uuid, p_option text, p_points int, p_gift uuid, p_note text, p_details jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  s reward_settings; o redemption_options; w member_wallets; g gift_items; pts int := p_points; rid uuid; ref text;
begin
  w := rewards_lock_wallet(p_member);
  select * into s from reward_settings;
  if not s.programme_enabled or not s.redemptions_open then raise exception 'Redemptions aren''t open yet.' using errcode = 'P0001'; end if;
  if not exists (select 1 from members where id = p_member and status = 'active') then raise exception 'Your account can''t redeem right now.' using errcode = 'P0001'; end if;
  if exists (select 1 from reward_flags where member_id = p_member and status = 'open') then raise exception 'Your account is under review. Please contact us before redeeming.' using errcode = 'P0001'; end if;
  select * into o from redemption_options where key = p_option;
  if not found or not o.enabled then raise exception 'This option isn''t available.' using errcode = 'P0001'; end if;
  if w.available < s.redemption_threshold then raise exception 'You need at least % points to redeem.', to_char(s.redemption_threshold, 'FM99,99,99,999') using errcode = 'P0001'; end if;

  if p_option = 'physical_gift' then
    select * into g from gift_items where id = p_gift for update;
    if not found or not g.is_active or not g.redeemable or g.stock < 1 then raise exception 'That gift is no longer available.' using errcode = 'P0001'; end if;
    if nullif(trim(p_details ->> 'recipient_name'), '') is null or nullif(trim(p_details ->> 'phone'), '') is null or nullif(trim(p_details ->> 'address'), '') is null then
      raise exception 'Delivery details are required.' using errcode = 'P0001';
    end if;
    pts := g.points_cost;
    update gift_items set stock = stock - 1 where id = g.id;
  else
    if pts is null or pts < greatest(o.min_points, 1) then raise exception 'The minimum for this option is % points.', to_char(o.min_points, 'FM99,99,99,990') using errcode = 'P0001'; end if;
    if pts % o.points_step <> 0 then raise exception 'Choose a multiple of % points.', o.points_step using errcode = 'P0001'; end if;
    if p_option = 'bank_transfer' and (p_details ->> 'ciphertext' is null or p_details ->> 'last4' is null) then raise exception 'Bank details are required.' using errcode = 'P0001'; end if;
  end if;
  if w.available < pts then raise exception 'You don''t have enough points for this.' using errcode = 'P0001'; end if;

  insert into redemption_requests (member_id, option_key, points, rupees_per_point, rate_was_final, value_inr, gift_item_id, member_note, gift_card_provider)
  values (p_member, p_option, pts, o.rupees_per_point, o.rate_is_final, round(pts * o.rupees_per_point, 2), g.id, p_note,
    case when p_option = 'gift_card' then nullif(trim(p_details ->> 'provider'), '') end)
  returning id, reference into rid, ref;
  insert into reward_transactions (member_id, kind, points, description, idempotency_key, source_type, source_id)
  values (p_member, 'redemption', -pts, 'Redemption request ' || ref || ': ' || o.label, 'redeem:' || rid, 'redemption', rid);
  if p_option = 'bank_transfer' then
    insert into redemption_payout_details (redemption_id, ciphertext, account_last4) values (rid, p_details ->> 'ciphertext', p_details ->> 'last4');
  elsif p_option = 'physical_gift' then
    insert into gift_fulfilments (gift_item_id, member_id, redemption_id, status, recipient_name, phone, address)
    values (g.id, p_member, rid, 'ready', trim(p_details ->> 'recipient_name'), trim(p_details ->> 'phone'), trim(p_details ->> 'address'));
  end if;
  perform rewards_audit(p_member, 'member', 'redemption_requested', 'redemption_requests', rid::text, p_member, null, jsonb_build_object('points', pts, 'option', p_option));
  return rid;
end;
$$;

-- Gives the points (and any reserved gift) back. Used by reject and cancel.
create or replace function public.rewards_refund_redemption(r public.redemption_requests) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into reward_transactions (member_id, kind, points, description, idempotency_key, source_type, source_id, related_transaction_id)
  values (r.member_id, 'redemption_refund', r.points, 'Points returned: ' || r.reference, 'refund:' || r.id, 'redemption', r.id,
    (select id from reward_transactions where idempotency_key = 'redeem:' || r.id));
  if r.gift_item_id is not null then
    update gift_items set stock = stock + 1 where id = r.gift_item_id;
    update gift_fulfilments set status = 'cancelled' where redemption_id = r.id;
  end if;
  delete from redemption_payout_details where redemption_id = r.id;
end;
$$;

create or replace function public.rewards_cancel_redemption(p_redemption uuid, p_member uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r redemption_requests;
begin
  perform rewards_lock_wallet(p_member);
  select * into r from redemption_requests where id = p_redemption and member_id = p_member for update;
  if not found then raise exception 'Request not found.' using errcode = 'P0001'; end if;
  if r.status not in ('requested', 'under_review') then raise exception 'This request can no longer be cancelled.' using errcode = 'P0001'; end if;
  update redemption_requests set status = 'cancelled' where id = r.id;
  perform rewards_refund_redemption(r);
  perform rewards_audit(p_member, 'member', 'redemption_cancelled', 'redemption_requests', r.id::text, p_member);
end;
$$;

create or replace function public.rewards_update_redemption(
  p_redemption uuid, p_actor uuid, p_status text, p_reason text, p_provider text, p_payout_reference text
) returns void language plpgsql security definer set search_path = public as $$
declare r redemption_requests; o redemption_options; ok boolean;
begin
  perform rewards_lock_wallet((select member_id from redemption_requests where id = p_redemption));
  select * into r from redemption_requests where id = p_redemption for update;
  if r.member_id = p_actor then raise exception 'You can''t process your own redemption.' using errcode = 'P0001'; end if;
  ok := case r.status
    when 'requested' then p_status in ('under_review', 'approved', 'rejected')
    when 'under_review' then p_status in ('approved', 'rejected')
    when 'approved' then p_status in ('processing', 'rejected')
    when 'processing' then p_status in ('completed', 'rejected')
    else false end;
  if not ok then raise exception 'A request that is % can''t be moved to %.', replace(r.status, '_', ' '), replace(p_status, '_', ' ') using errcode = 'P0001'; end if;

  if p_status = 'rejected' then
    if length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'Give the member a reason of at least 10 characters.' using errcode = 'P0001'; end if;
    if exists (select 1 from gift_fulfilments where redemption_id = r.id and status in ('dispatched', 'delivered')) then
      raise exception 'This gift has already been sent.' using errcode = 'P0001';
    end if;
    update redemption_requests set status = 'rejected', rejection_reason = trim(p_reason) where id = r.id;
    perform rewards_refund_redemption(r);
  elsif p_status = 'approved' then
    select * into o from redemption_options where key = r.option_key;
    if not o.rate_is_final then
      raise exception 'The value of a point for this option is still a placeholder. Confirm the final rate in Rules & settings before approving.' using errcode = 'P0001';
    end if;
    if not r.rate_was_final then
      update redemption_requests set rupees_per_point = o.rupees_per_point, value_inr = round(r.points * o.rupees_per_point, 2), rate_was_final = true where id = r.id;
    end if;
    update redemption_requests set status = 'approved', staff_note = coalesce(nullif(trim(coalesce(p_reason, '')), ''), staff_note) where id = r.id;
  elsif p_status = 'completed' then
    if r.option_key <> 'physical_gift' and nullif(trim(coalesce(p_payout_reference, '')), '') is null then
      raise exception 'Enter the payment or order reference.' using errcode = 'P0001';
    end if;
    if r.option_key = 'gift_card' and nullif(trim(coalesce(p_provider, r.gift_card_provider, '')), '') is null then
      raise exception 'Enter the gift card provider.' using errcode = 'P0001';
    end if;
    if r.option_key = 'physical_gift' and not exists (select 1 from gift_fulfilments where redemption_id = r.id and status = 'delivered') then
      raise exception 'Mark the gift as delivered first.' using errcode = 'P0001';
    end if;
    update redemption_requests set status = 'completed', completed_at = now(), payout_reference = nullif(trim(coalesce(p_payout_reference, '')), ''),
      gift_card_provider = coalesce(nullif(trim(coalesce(p_provider, '')), ''), gift_card_provider) where id = r.id;
    delete from redemption_payout_details where redemption_id = r.id;
  else
    update redemption_requests set status = p_status, staff_note = coalesce(nullif(trim(coalesce(p_reason, '')), ''), staff_note) where id = r.id;
  end if;
  perform rewards_audit(p_actor, 'staff', 'redemption_' || p_status, 'redemption_requests', r.id::text, r.member_id, nullif(trim(coalesce(p_reason, '')), ''),
    jsonb_build_object('from', r.status, 'points', r.points));
end;
$$;

create or replace function public.rewards_update_fulfilment(p_fulfilment uuid, p_actor uuid, p_status text, p_courier text, p_tracking text) returns void
language plpgsql security definer set search_path = public as $$
declare f gift_fulfilments;
begin
  select * into f from gift_fulfilments where id = p_fulfilment for update;
  if not found then raise exception 'Not found.' using errcode = 'P0001'; end if;
  if not ((f.status = 'ready' and p_status = 'dispatched') or (f.status = 'dispatched' and p_status = 'delivered')) then
    raise exception 'A gift goes from ready to dispatched to delivered.' using errcode = 'P0001';
  end if;
  if f.redemption_id is not null and not exists (select 1 from redemption_requests where id = f.redemption_id and status in ('approved', 'processing')) then
    raise exception 'Approve the redemption request before sending the gift.' using errcode = 'P0001';
  end if;
  update gift_fulfilments set status = p_status, courier = coalesce(nullif(trim(p_courier), ''), courier), tracking_number = coalesce(nullif(trim(p_tracking), ''), tracking_number) where id = f.id;
  perform rewards_audit(p_actor, 'staff', 'gift_' || p_status, 'gift_fulfilments', f.id::text, f.member_id);
end;
$$;

-- -----------------------------------------------------------------------------
-- Manual corrections and expiry
-- -----------------------------------------------------------------------------
create or replace function public.rewards_adjust(p_member uuid, p_points int, p_reason text, p_actor uuid, p_key text) returns uuid
language plpgsql security definer set search_path = public as $$
declare w member_wallets; tx uuid;
begin
  w := rewards_lock_wallet(p_member);
  if p_actor = p_member then raise exception 'You can''t adjust your own points.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'Add a reason of at least 10 characters.' using errcode = 'P0001'; end if;
  if coalesce(p_points, 0) = 0 or abs(p_points) > 1000000 then raise exception 'Enter a number of points other than zero.' using errcode = 'P0001'; end if;
  if w.available + p_points < 0 then raise exception 'The member only has % points available.', w.available using errcode = 'P0001'; end if;
  select id into tx from reward_transactions where idempotency_key = 'adjust:' || p_key;
  if found then return tx; end if;
  insert into reward_transactions (member_id, kind, points, description, idempotency_key, source_type, created_by)
  values (p_member, 'adjustment', p_points, 'Manual adjustment: ' || trim(p_reason), 'adjust:' || p_key, 'adjustment', p_actor) returning id into tx;
  perform rewards_audit(p_actor, 'staff', 'points_adjusted', 'reward_transactions', tx::text, p_member, trim(p_reason), jsonb_build_object('points', p_points));
  perform rewards_evaluate_badges(p_member);
  return tx;
end;
$$;

create or replace function public.rewards_reverse(p_transaction uuid, p_reason text, p_actor uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare t reward_transactions; tx uuid;
begin
  select * into t from reward_transactions where id = p_transaction;
  if not found or t.points < 0 or t.kind not in ('earn', 'adjustment') then raise exception 'Only credited points can be reversed.' using errcode = 'P0001'; end if;
  perform rewards_lock_wallet(t.member_id);
  if p_actor = t.member_id then raise exception 'You can''t change your own points.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'Add a reason of at least 10 characters.' using errcode = 'P0001'; end if;
  if exists (select 1 from reward_transactions where idempotency_key = 'reversal:' || t.id) then raise exception 'This has already been reversed.' using errcode = 'P0001'; end if;
  -- May leave a negative balance if the points were already spent: that is owed back from future points.
  insert into reward_transactions (member_id, kind, activity_key, points, description, idempotency_key, source_type, source_id, related_transaction_id, funding_source, campaign_id, created_by)
  values (t.member_id, 'reversal', t.activity_key, -t.points, 'Reversed ' || t.reference || ': ' || t.description, 'reversal:' || t.id, t.source_type, t.source_id, t.id, t.funding_source, t.campaign_id, p_actor)
  returning id into tx;
  perform rewards_audit(p_actor, 'staff', 'points_reversed', 'reward_transactions', t.id::text, t.member_id, trim(p_reason), jsonb_build_object('points', -t.points, 'reference', t.reference));
  return tx;
end;
$$;

-- Oldest points are used first. Expires whatever was credited before the cut-off and not used since.
create or replace function public.rewards_expire_points(p_actor uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare months int := (select expiry_months from reward_settings); cutoff timestamptz; m record; w member_wallets; amt bigint; n int := 0; total bigint := 0;
begin
  if months is null then raise exception 'Set an expiry period first.' using errcode = 'P0001'; end if;
  cutoff := date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata' - make_interval(months => months);
  for m in select distinct member_id from reward_transactions where created_at < cutoff and points > 0 order by member_id loop
    w := rewards_lock_wallet(m.member_id);
    select coalesce(sum(t.points) filter (where t.kind in ('earn', 'adjustment') and t.points > 0 and t.created_at < cutoff), 0)
         + coalesce(sum(t.points) filter (where t.kind = 'reversal' and o.created_at < cutoff), 0)                 -- reversals follow the credit they undo
         + coalesce(sum(t.points) filter (where t.kind in ('redemption', 'redemption_refund', 'expiry') or (t.kind = 'adjustment' and t.points < 0)), 0)
      into amt
    from reward_transactions t left join reward_transactions o on o.id = t.related_transaction_id where t.member_id = m.member_id;
    amt := least(amt, w.available);
    if amt > 0 then
      insert into reward_transactions (member_id, kind, points, description, idempotency_key, source_type, created_by)
      values (m.member_id, 'expiry', -amt, 'Points expired after ' || months || ' months', 'expiry:' || m.member_id || ':' || to_char(cutoff, 'YYYYMMDD'), 'expiry', p_actor)
      on conflict (idempotency_key) do nothing;
      if found then n := n + 1; total := total + amt; end if;
    end if;
  end loop;
  perform rewards_audit(p_actor, 'staff', 'points_expired', 'reward_transactions', null, null, null, jsonb_build_object('members', n, 'points', total));
  return jsonb_build_object('members', n, 'points', total);
end;
$$;

create or replace function public.rewards_set_member_status(p_member uuid, p_actor uuid, p_status text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_actor = p_member then raise exception 'You can''t change your own account.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_reason, ''))) < 10 then raise exception 'Add a reason of at least 10 characters.' using errcode = 'P0001'; end if;
  update members set status = p_status where id = p_member;
  perform rewards_audit(p_actor, 'staff', 'member_' || p_status, 'members', p_member::text, p_member, trim(p_reason));
end;
$$;

create or replace function public.rewards_review_flag(p_flag uuid, p_actor uuid, p_status text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare f reward_flags;
begin
  select * into f from reward_flags where id = p_flag for update;
  if not found or f.status <> 'open' then raise exception 'This has already been reviewed.' using errcode = 'P0001'; end if;
  if f.member_id = p_actor then raise exception 'You can''t review your own account.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_note, ''))) < 10 then raise exception 'Add a note of at least 10 characters.' using errcode = 'P0001'; end if;
  update reward_flags set status = p_status, review_note = trim(p_note), reviewed_by = p_actor, reviewed_at = now() where id = f.id;
  perform rewards_audit(p_actor, 'staff', 'flag_' || p_status, 'reward_flags', f.id::text, f.member_id, trim(p_note), jsonb_build_object('kind', f.kind));
end;
$$;

-- -----------------------------------------------------------------------------
-- Reading: pending points, leaderboard, reports
-- -----------------------------------------------------------------------------
create or replace function public.rewards_pending(p_member uuid) returns table (kind text, source_id uuid, description text, points int, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select 'enquiry', e.inquiry_id, 'Vendor enquiry: ' || i.vendor_name_snapshot, a.points, e.created_at
  from enquiry_rewards e join vendor_inquiries i on i.id = e.inquiry_id join reward_activities a on a.key = 'vendor_enquiry' and a.enabled
  where e.member_id = p_member and e.eligible and e.status in ('submitted', 'under_review', 'disputed')
  union all
  select 'meeting', m.id, 'Vendor meeting: ' || v.name, a.points, m.scheduled_at
  from vendor_meetings m join vendors v on v.id = m.vendor_id join reward_activities a on a.key = 'vendor_meeting' and a.enabled
  where m.member_id = p_member and m.scheduled_at < now() and m.status in ('scheduled', 'confirmed_by_member', 'confirmed_by_vendor', 'disputed')
  union all
  select 'event', t.event_id, 'Event attendance: ' || ev.title, coalesce(r.points_override, a.points), t.recorded_at
  from event_attendance t join events ev on ev.id = t.event_id join event_reward_rules r on r.event_id = t.event_id and r.enabled
  join reward_activities a on a.key = 'event_' || t.mode || '_' || r.audience_level and a.enabled
  where t.member_id = p_member and t.status = 'pending'
  order by 5 desc;
$$;

-- Points earned in a month, net of reversals. Names appear only for members who chose to show them.
create or replace function public.rewards_leaderboard(p_month date, p_limit int default 25)
returns table (rank bigint, member_id uuid, name text, designation text, company text, points bigint)
language sql stable security definer set search_path = public as $$
  with bounds as (
    select date_trunc('month', p_month::timestamp) at time zone 'Asia/Kolkata' as a, (date_trunc('month', p_month::timestamp) + interval '1 month') at time zone 'Asia/Kolkata' as b
  ), totals as (
    select t.member_id, sum(t.points) as pts from reward_transactions t left join reward_transactions o on o.id = t.related_transaction_id, bounds
    where (t.kind = 'earn' and t.created_at >= a and t.created_at < b) or (t.kind = 'reversal' and o.kind = 'earn' and o.created_at >= a and o.created_at < b)
    group by t.member_id
  )
  select rank() over (order by x.pts desc), m.id,
    case when m.leaderboard_visibility = 'named' then m.full_name end,
    case when m.leaderboard_visibility = 'named' then m.designation end,
    case when m.leaderboard_visibility = 'named' then m.company end, x.pts
  from totals x join members m on m.id = x.member_id
  where x.pts > 0 and m.status = 'active' and m.leaderboard_visibility <> 'hidden'
    and not exists (select 1 from admin_users u where u.id = m.id)
  order by x.pts desc, m.created_at limit least(p_limit, 100);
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
    'total_members', (select count(*) from members where email_verified_at is not null),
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

create or replace function public.rewards_campaign_report()
returns table (campaign_id uuid, sponsor text, campaign text, category text, status text, starts_at timestamptz, ends_at timestamptz,
  points_budget int, points_funded bigint, rupee_budget numeric, quizzes bigint, participants bigint, winners bigint, gifts_delivered bigint, gift_value numeric)
language sql stable security definer set search_path = public as $$
  select c.id, s.name, c.name, c.category, c.status, c.starts_at, c.ends_at, c.points_budget, rewards_campaign_points(c.id), c.rupee_budget,
    (select count(*) from quizzes q where q.campaign_id = c.id),
    (select count(distinct member_id) from (
       select a.member_id from quiz_attempts a join quizzes q on q.id = a.quiz_id where q.campaign_id = c.id and a.submitted_at is not null
       union select t.member_id from event_attendance t join event_reward_rules r on r.event_id = t.event_id where r.campaign_id = c.id and t.status = 'verified') p),
    (select count(*) from quiz_winners w join quizzes q on q.id = w.quiz_id where q.campaign_id = c.id),
    (select count(*) from gift_fulfilments f join gift_items g on g.id = f.gift_item_id where g.campaign_id = c.id and f.status = 'delivered'),
    (select coalesce(sum(g.value_inr), 0) from gift_fulfilments f join gift_items g on g.id = f.gift_item_id where g.campaign_id = c.id and f.status <> 'cancelled')
  from reward_campaigns c join sponsors s on s.id = c.sponsor_id order by c.starts_at desc;
$$;

-- -----------------------------------------------------------------------------
-- Only the website's server may call any of this.
-- (Supabase lets everyone run new functions by default, so it is taken away here.)
-- -----------------------------------------------------------------------------
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'rewards\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
