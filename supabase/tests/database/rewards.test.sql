-- Rules of the rewards programme. Run with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- ---------------------------------------------------------------- fixtures
create function pg_temp.person(p_n int, p_email text) returns uuid language plpgsql as $$
declare i uuid := ('00000000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
begin
  insert into auth.users (id, email) values (i, p_email);
  return i;
end $$;
create function pg_temp.member(p_n int, p_email text, p_full boolean default true) returns uuid language plpgsql as $$
declare i uuid := pg_temp.person(p_n, p_email);
begin
  insert into members (id, email, email_verified_at, full_name, phone, company, designation, leadership_role, industry, city, linkedin_url)
  values (i, p_email, now(), 'Member ' || p_n, '+91 90000 0' || lpad(p_n::text, 4, '0'), case when p_full then 'Co' end, case when p_full then 'CIO' end,
    case when p_full then 'CIO' end, case when p_full then 'Banking' end, 'Mumbai', case when p_full then 'https://linkedin.com/in/m' || p_n end);
  return i;
end $$;
create function pg_temp.bal(p uuid) returns int language sql as $$ select available from member_wallets where member_id = p $$;
create function pg_temp.enquiry(p_n int, p_vendor uuid, p_email text, p_text text default 'We need a solution for our bank') returns uuid language plpgsql as $$
declare i uuid := ('00000000-0000-4000-9000-' || lpad(p_n::text, 12, '0'))::uuid;
begin
  insert into vendor_inquiries (id, vendor_id, vendor_name_snapshot, buyer_name, buyer_email, buyer_phone, buyer_company, buyer_designation, solution_required, requirement, consent_given)
  values (i, p_vendor, 'V', 'B', p_email, '1', 'C', 'D', 'S', p_text || p_n, true);
  return i;
end $$;

create temp table ids as select
  pg_temp.person(1, 'boss@team.test') boss,
  pg_temp.member(10, 'a@acme.test') a,
  pg_temp.member(11, 'b@beta.test') b,
  pg_temp.member(12, 'partial@acme.test', false) partial,
  pg_temp.member(13, 'staffer@vendor1.test') insider,
  pg_temp.person(20, 'sales@vendor1.test') vu1,
  pg_temp.person(21, 'sales@vendor2.test') vu2;
insert into admin_users (id, email, role) select boss, 'boss@team.test', 'admin' from ids;
insert into vendors (id, name, slug, status) values
  ('00000000-0000-4000-a000-000000000001', 'Zeta Shield Networks', 'zeta-t', 'approved'),
  ('00000000-0000-4000-a000-000000000002', 'Quorum Cloudworks', 'quorum-t', 'approved');
insert into vendors (name, slug, status) select 'Searchco ' || chr(64 + g) || chr(64 + g) || chr(64 + g), 'searchco-' || g, 'approved' from generate_series(1, 12) g;
insert into vendor_users (user_id, vendor_id, email, full_name)
  select vu1, '00000000-0000-4000-a000-000000000001'::uuid, 'sales@vendor1.test', 'V1' from ids union all
  select vu2, '00000000-0000-4000-a000-000000000002'::uuid, 'sales@vendor2.test', 'V2' from ids;
\set v1 '''00000000-0000-4000-a000-000000000001'''
\set v2 '''00000000-0000-4000-a000-000000000002'''
-- Arranging meetings needs Premium (see vendor-plans.test.sql).
insert into vendor_plans (vendor_id, plan) values (:v1, 'premium'), (:v2, 'premium');
grant select on ids to authenticated, anon, service_role;

-- ---------------------------------------------------------------- off by default
select is((select programme_enabled or redemptions_open from reward_settings), false, 'programme and redemptions start switched off');
select rewards_sync_member(a) from ids;
select is(pg_temp.bal(a), 0, 'nothing is awarded while the programme is off') from ids;
update reward_settings set programme_enabled = true;

-- ---------------------------------------------------------------- profile
select rewards_sync_member(a), rewards_sync_member(a), rewards_sync_member(partial) from ids;
select is(pg_temp.bal(a), 100, 'complete profile earns 100 once') from ids;
select is(pg_temp.bal(partial), 0, 'incomplete profile earns nothing') from ids;
select is(rewards_profile_percent(partial), 37, 'profile percentage') from ids;

-- ---------------------------------------------------------------- search
create temp table s as select g, rewards_claim_search((select a from ids), 'searchco ' || repeat(chr(64 + g), 3), null) r from generate_series(1, 1) g;
select is((select r ->> 'reason' from s), 'rewarded', 'first search is rewarded');
select is(rewards_claim_search(a, 'Searchco  AAA', null) ->> 'reason', 'repeat', 'same company again is not') from ids;
select is(rewards_claim_search(a, 'searchco a', null) ->> 'reason', 'repeat', 'a partial name of the same company is not') from ids;
select is(rewards_claim_search(a, 'searchco bbb', null) ->> 'reason', 'too_fast', 'rapid searches are not') from ids;
select is(rewards_claim_search(a, 'zz', null) ->> 'reason', 'too_short', 'short terms are not') from ids;
update reward_settings set search_min_seconds = 0;
select is(rewards_claim_search(a, 'nothing-like-this', null) ->> 'reason', 'no_results', 'searches without results are not') from ids;
do $$ begin for g in 2..12 loop perform rewards_claim_search((select a from ids), 'searchco ' || repeat(chr(64 + g), 3), null); end loop; end $$;
select is(pg_temp.bal(a), 150, 'ten rewarded searches a day, 50 points, then no more') from ids;
select is(rewards_claim_search(a, 'searchco lll', null) ->> 'reason', 'daily_limit', 'the eleventh reports the limit') from ids;
update reward_activities set daily_limit = 11 where key = 'company_search';
select is(rewards_claim_search(a, 'searchco lll', null) ->> 'reason', 'rewarded', 'the limit is configurable') from ids;
do $$ begin for g in 1..70 loop perform rewards_claim_search((select b from ids), 'searchco aaa', null); end loop; end $$;
select is((select count(*) from reward_flags f, ids where f.member_id = b and kind = 'automated_search'), 1::bigint, 'automated searching is flagged once');
update reward_flags set status = 'cleared';

-- ---------------------------------------------------------------- enquiries
create temp table e as select pg_temp.enquiry(1, :v1, 'a@acme.test') e1, pg_temp.enquiry(2, :v1, 'a@acme.test') e2, pg_temp.enquiry(3, :v2, 'other@x.test') e3,
  pg_temp.enquiry(4, :v2, 'partial@acme.test') e4, pg_temp.enquiry(5, :v1, 'staffer@vendor1.test') e5, pg_temp.enquiry(6, :v2, 'a@acme.test') e6;
select is(rewards_register_enquiry(e1, a) ->> 'eligible', 'true', 'enquiry can earn') from ids, e;
select is(pg_temp.bal(a), 155, 'submitting an enquiry earns nothing by itself') from ids;
select is(rewards_register_enquiry(e2, a) ->> 'reason', 'duplicate', 'second enquiry to the same vendor cannot') from ids, e;
select is(rewards_register_enquiry(e3, a) ->> 'reason', 'different_email', 'someone else''s contact details cannot') from ids, e;
select is(rewards_register_enquiry(e4, partial) ->> 'reason', 'profile_incomplete', 'an incomplete profile cannot') from ids, e;
select is(rewards_register_enquiry(e5, insider) ->> 'reason', 'vendor_conflict', 'the vendor''s own staff cannot') from ids, e;
select throws_ok(format('select rewards_vendor_decide_enquiry(%L, %L, true, null)', e1, vu1), 'P0001', null, 'vendor can''t decide before InfoUnions releases it') from ids, e;
select throws_ok(format('select rewards_resolve_enquiry(%L, %L, true, %L)', e1, boss, 'looks fine to me'), 'P0001', null, 'staff can''t validate before the vendor') from ids, e;
select rewards_release_enquiry(e1, boss), rewards_release_enquiry(e2, boss) from ids, e;
select throws_ok(format('select rewards_vendor_decide_enquiry(%L, %L, true, null)', e1, vu2), 'P0001', null, 'another vendor can''t decide') from ids, e;
select throws_ok(format('select rewards_vendor_decide_enquiry(%L, %L, false, %L)', e1, vu1, 'no'), 'P0001', null, 'a rejection needs a reason') from ids, e;
select throws_ok(format('select rewards_resolve_enquiry(%L, %L, true, %L)', e1, boss, 'looks fine to me'), 'P0001', null, 'staff can''t overrule while the vendor still has time') from ids, e;
select is(rewards_vendor_decide_enquiry(e1, vu1, true, null) ->> 'points', '500', 'validation pays 500') from ids, e;
select is(pg_temp.bal(a), 655, 'balance includes the enquiry') from ids;
select throws_ok(format('select rewards_vendor_decide_enquiry(%L, %L, true, null)', e1, vu1), 'P0001', null, 'an enquiry is decided once') from ids, e;
select is(rewards_vendor_decide_enquiry(e2, vu1, true, null) ->> 'awarded', 'false', 'a duplicate pays nothing even if marked valid') from ids, e;
-- dispute
select rewards_register_enquiry(e6, a), rewards_release_enquiry(e6, boss) from ids, e;
select rewards_vendor_decide_enquiry(e6, vu2, false, 'We think this is not real') from ids, e;
select throws_ok(format('select rewards_dispute_enquiry(%L, %L, %L)', e6, b, 'this is a genuine requirement'), 'P0001', null, 'only the member can dispute') from ids, e;
select rewards_dispute_enquiry(e6, a, 'This is a genuine requirement with budget') from ids, e;
select is(rewards_resolve_enquiry(e6, boss, true, 'Confirmed with the buyer by phone') ->> 'points', '500', 'staff can uphold a dispute') from ids, e;
-- monthly limit: 5
update reward_settings set enquiry_duplicate_days = 0;
do $$ declare i uuid; begin for g in 31..35 loop
  i := pg_temp.enquiry(g, '00000000-0000-4000-a000-000000000001', 'a@acme.test');
  perform rewards_register_enquiry(i, (select a from ids)); perform rewards_release_enquiry(i, (select boss from ids));
  perform rewards_vendor_decide_enquiry(i, (select vu1 from ids), true, null);
end loop; end $$;
select is((select count(*) from reward_transactions t, ids where member_id = a and activity_key = 'vendor_enquiry'), 5::bigint, 'five rewarded enquiries a month');
select is((select outcome from enquiry_rewards where inquiry_id::text like '%35'), 'monthly_limit', 'the sixth says why');

-- ---------------------------------------------------------------- meetings
create temp table m as select rewards_request_meeting(b, :v1, 'Zero trust', null, 'virtual', null) m1 from ids;
select throws_ok(format('select rewards_request_meeting(%L, %L, %L, null, %L, null)', b, :v1, 'x', 'virtual'), 'P0001', null, 'one open meeting per vendor') from ids;
select throws_ok(format('select rewards_confirm_meeting(%L, %L, %L, true, null)', m1, 'member', b), 'P0001', null, 'an unscheduled meeting can''t be confirmed') from ids, m;
select throws_ok(format('select rewards_schedule_meeting(%L, %L, now() + interval %L, null)', m1, vu2, '1 day'), 'P0001', null, 'another vendor can''t schedule it') from ids, m;
select rewards_schedule_meeting(m1, vu1, now() + interval '1 day', 'link') from ids, m;
select throws_ok(format('select rewards_confirm_meeting(%L, %L, %L, true, null)', m1, 'member', b), 'P0001', null, 'or before it happens') from ids, m;
update vendor_meetings set scheduled_at = now() - interval '1 hour';
select is(rewards_confirm_meeting(m1, 'member', b, true, null), 'confirmed_by_member', 'member confirms') from ids, m;
select is(pg_temp.bal(b), 5, 'one confirmation pays nothing') from ids;
select throws_ok(format('select rewards_confirm_meeting(%L, %L, %L, true, null)', m1, 'vendor', b), 'P0001', null, 'the member can''t answer for the vendor') from ids, m;
select throws_ok(format('select rewards_confirm_meeting(%L, %L, %L, true, null)', m1, 'member', b), 'P0001', null, 'or answer twice') from ids, m;
select is(rewards_confirm_meeting(m1, 'vendor', vu1, true, null), 'verified', 'vendor confirms') from ids, m;
select is(pg_temp.bal(b), 2005, 'both confirmations pay 2,000') from ids;
insert into vendor_meetings (id, member_id, vendor_id, topic, mode, status, scheduled_at)
  select '00000000-0000-4000-b000-000000000002'::uuid, b, :v1::uuid, 't', 'virtual', 'scheduled', now() - interval '2 hours' from ids union all
  select '00000000-0000-4000-b000-000000000003'::uuid, b, :v2::uuid, 't', 'virtual', 'scheduled', now() - interval '2 hours' from ids union all
  select '00000000-0000-4000-b000-000000000004'::uuid, a, :v2::uuid, 't', 'virtual', 'scheduled', now() - interval '2 hours' from ids;
select rewards_confirm_meeting('00000000-0000-4000-b000-000000000002', 'member', b, true, null), rewards_confirm_meeting('00000000-0000-4000-b000-000000000002', 'vendor', vu1, true, null) from ids;
select is((select outcome from vendor_meetings where id::text like '%b000%2'), 'repeat_vendor', 'same vendor again within 30 days pays nothing');
select rewards_confirm_meeting('00000000-0000-4000-b000-000000000003', 'member', b, true, null) from ids;
select is(rewards_confirm_meeting('00000000-0000-4000-b000-000000000003', 'vendor', vu2, false, 'They did not join the call'), 'disputed', 'a mismatch is disputed') from ids;
select is(pg_temp.bal(b), 2005, 'a dispute pays nothing') from ids;
select rewards_resolve_meeting('00000000-0000-4000-b000-000000000003', boss, true, 'Calendar and call log checked') from ids;
select is(pg_temp.bal(b), 4005, 'until staff uphold it') from ids;

-- ---------------------------------------------------------------- events
insert into events (id, title, slug, event_type, format, starts_at, status) values
  ('00000000-0000-4000-c000-000000000001', 'CIO dinner', 'cio-t', 'cio-roundtable', 'physical', now() - interval '1 hour', 'published'),
  ('00000000-0000-4000-c000-000000000002', 'CISO webinar', 'ciso-t', 'ciso-roundtable', 'virtual', now() - interval '1 hour', 'published'),
  ('00000000-0000-4000-c000-000000000003', 'Future', 'future-t', 'ciso-roundtable', 'physical', now() + interval '3 days', 'published');
insert into event_reward_rules (event_id, enabled, audience_level, min_minutes) values
  ('00000000-0000-4000-c000-000000000001', true, 'c_level', null), ('00000000-0000-4000-c000-000000000002', true, 'c1_level', 45);
insert into event_registrations (id, event_id, full_name, email, phone, company, designation) values
  ('00000000-0000-4000-d000-000000000001', '00000000-0000-4000-c000-000000000001', 'B', 'b@beta.test', '1', 'c', 'd'),
  ('00000000-0000-4000-d000-000000000002', '00000000-0000-4000-c000-000000000002', 'B', 'b@beta.test', '1', 'c', 'd'),
  ('00000000-0000-4000-d000-000000000003', '00000000-0000-4000-c000-000000000003', 'B', 'b@beta.test', '1', 'c', 'd'),
  ('00000000-0000-4000-d000-000000000004', '00000000-0000-4000-c000-000000000001', 'Late', 'late@joiner.test', '1', 'c', 'd');
select is(pg_temp.bal(b), 4005, 'registering earns nothing') from ids;
select is(rewards_record_attendance('00000000-0000-4000-d000-000000000001', 'qr', null, null, boss) ->> 'outcome', 'awarded', 'QR check-in pays') from ids;
select is(rewards_record_attendance('00000000-0000-4000-d000-000000000001', 'qr', null, null, boss) ->> 'already', 'true', 'a second scan does not') from ids;
select is(pg_temp.bal(b), 6005, 'C-level in person = 2,000') from ids;
select is(rewards_record_attendance('00000000-0000-4000-d000-000000000002', 'import', null, 44, boss) ->> 'status', 'insufficient', 'too few minutes is not enough') from ids;
select is(rewards_record_attendance('00000000-0000-4000-d000-000000000002', 'import', null, 45, boss) ->> 'outcome', 'awarded', 'the event''s own minimum is') from ids;
select is(pg_temp.bal(b), 6505, 'C-1 virtual = 500') from ids;
select throws_ok(format('select rewards_record_attendance(%L, %L, null, null, %L)', '00000000-0000-4000-d000-000000000003', 'qr', boss), 'P0001', null, 'no check-in days early') from ids;
select is(rewards_record_attendance('00000000-0000-4000-d000-000000000004', 'admin', null, null, boss) ->> 'outcome', 'no_member_account', 'guests can attend without an account') from ids;
create temp table late as select pg_temp.member(14, 'late@joiner.test') id;
select rewards_sync_member(id), rewards_sync_member(id) from late;
select is(pg_temp.bal(id), 2100, 'and are credited once when they join with the same email') from late;

-- ---------------------------------------------------------------- referrals
create temp table r as select pg_temp.member(15, 'friend@new.test', false) f1, pg_temp.member(16, 'clone@new.test') f2;
insert into referrals (referrer_id, referred_id) select a, f1 from ids, r union all select a, f2 from ids, r;
update members set signup_ip_hash = 'same' where id in (select a from ids union select f2 from r);
create temp table before as select pg_temp.bal(a) v from ids;
select rewards_sync_member(f1) from r;
select is(pg_temp.bal(a), (select v from before), 'a referral with an incomplete profile waits') from ids;
update members set company = 'x', designation = 'x', leadership_role = 'x', industry = 'x', linkedin_url = 'x' where id = (select f1 from r);
select rewards_sync_member(f1), rewards_sync_member(f1), rewards_sync_member(f2) from r;
select is(pg_temp.bal(a), (select v + 500 from before), 'a completed one pays 500 once; a look-alike account does not') from ids;
select is((select status from referrals where referred_id = f2), 'flagged', 'the look-alike goes to review') from r;
select throws_ok(format('insert into referrals (referrer_id, referred_id) values (%L, %L)', a, a), '23514', null, 'nobody can refer themselves') from ids;
select throws_ok(format('insert into referrals (referrer_id, referred_id) values (%L, %L)', b, f1), '23505', null, 'or be referred twice') from ids, r;
select is((select count(*) from reward_flags, ids where member_id = a and kind = 'referral' and status = 'open'), 1::bigint, 'and the referrer is flagged, which holds redemptions');
select rewards_review_referral(f.id, boss, false, 'Same person, two accounts') from referrals f, r, ids where f.referred_id = r.f2;
select is((select count(*) from reward_flags, ids where member_id = a and kind = 'referral' and status = 'open'), 0::bigint, 'deciding the referral closes the flag');

-- ---------------------------------------------------------------- quizzes
insert into sponsors (id, name) values ('00000000-0000-4000-e000-000000000001', 'Sponsor');
insert into reward_campaigns (id, sponsor_id, name, category, status, starts_at, ends_at, points_budget) values
  ('00000000-0000-4000-e000-000000000002', '00000000-0000-4000-e000-000000000001', 'C', 'challenge', 'active', now() - interval '1 day', now() + interval '1 day', 600);
insert into gift_items (id, name, stock, points_cost, redeemable, value_inr) values ('00000000-0000-4000-e000-000000000003', 'Headphones', 1, 12000, true, 9000);
insert into quizzes (id, kind, title, status, opens_at, closes_at, campaign_id, gift_item_id) values
  ('00000000-0000-4000-e100-000000000001', 'daily', 'Daily', 'published', now() - interval '1 hour', now() + interval '1 hour', '00000000-0000-4000-e000-000000000002', null),
  ('00000000-0000-4000-e100-000000000002', 'sponsored', 'Spons', 'published', now() - interval '1 hour', now() + interval '1 hour', '00000000-0000-4000-e000-000000000002', '00000000-0000-4000-e000-000000000003');
insert into quiz_questions (id, quiz_id, position, question, options, correct_index) values
  ('00000000-0000-4000-e200-000000000001', '00000000-0000-4000-e100-000000000001', 1, 'q', '{a,b}', 1),
  ('00000000-0000-4000-e200-000000000002', '00000000-0000-4000-e100-000000000001', 2, 'q', '{a,b}', 0),
  ('00000000-0000-4000-e200-000000000003', '00000000-0000-4000-e100-000000000002', 1, 'q', '{a,b}', 0);
\set q1 '''00000000-0000-4000-e100-000000000001'''
\set q2 '''00000000-0000-4000-e100-000000000002'''
select throws_ok(format('select rewards_start_quiz(%L, %L)', :q1, boss), 'P0001', null, 'team accounts can''t play') from ids;
select rewards_start_quiz(:q1, a), rewards_start_quiz(:q1, b), rewards_start_quiz(:q2, b) from ids;
select is(rewards_submit_quiz(:q1, a, '{"00000000-0000-4000-e200-000000000001": 1, "00000000-0000-4000-e200-000000000002": 0}') ->> 'score', '2', 'scored on the server') from ids;
select is(rewards_submit_quiz(:q1, b, '{"00000000-0000-4000-e200-000000000001": 0, "score": 99}') ->> 'score', '0', 'wrong answers score nothing') from ids;
select throws_ok(format('select rewards_submit_quiz(%L, %L, %L)', :q1, b, '{}'), 'P0001', null, 'one attempt each') from ids;
select rewards_submit_quiz(:q2, b, '{"00000000-0000-4000-e200-000000000003": 0}') from ids;
select throws_ok(format('delete from quiz_questions where quiz_id = %L', :q1), 'P0001', null, 'questions freeze once someone starts');
select throws_ok(format('select rewards_select_winners(%L, %L)', :q1, boss), 'P0001', null, 'no winners before closing') from ids;
update quizzes set closes_at = now() - interval '1 minute' where id in (:q1, :q2);
update before set v = pg_temp.bal((select a from ids));
create temp table bb as select pg_temp.bal(b) v from ids;
select is(rewards_select_winners(:q1, boss), 1, 'one winner') from ids;
select is(pg_temp.bal(a), (select v + 500 from before), 'daily winner earns 500') from ids;
select throws_ok(format('select rewards_select_winners(%L, %L)', :q1, boss), 'P0001', null, 'winners are selected once') from ids;
select rewards_select_winners(:q2, boss) from ids;
select is(pg_temp.bal(b), (select v from bb), 'a sponsored quiz never pays points') from ids;
select is((select count(*) from gift_fulfilments where quiz_winner_id is not null), 1::bigint, 'it creates a gift to send');
select is((select stock from gift_items where name = 'Headphones'), 0, 'and takes it from stock');
select is((select funding_source from reward_transactions where activity_key = 'daily_quiz_win'), 'sponsor', 'sponsor funds within budget');
select is(rewards_credit(b, 'daily_quiz_win', 'k1', 't', null, 'd', null, '00000000-0000-4000-e000-000000000002') ->> 'awarded', 'true', 'over budget still pays') from ids;
select is((select funding_source from reward_transactions where idempotency_key = 'k1'), 'infounions', 'but InfoUnions funds it');

-- ---------------------------------------------------------------- redemption
select throws_ok(format('select rewards_request_redemption(%L, %L, 10000, null, null, %L)', b, 'gift_card', '{}'), 'P0001', 'Redemptions aren''t open yet.', 'closed until switched on') from ids;
update reward_settings set redemptions_open = true;
select throws_like(format('select rewards_request_redemption(%L, %L, 10000, null, null, %L)', b, 'gift_card', '{}'), 'You need at least 10,000%', 'below the threshold') from ids;
select throws_ok(format('select rewards_adjust(%L, 5000, %L, %L, %L)', b, 'short', boss, 'k'), 'P0001', null, 'an adjustment needs a reason') from ids;
select throws_ok(format('select rewards_adjust(%L, 5000, %L, %L, %L)', b, 'giving myself points', b, 'k'), 'P0001', null, 'nobody adjusts themselves') from ids;
select rewards_adjust(b, 20000 - pg_temp.bal(b), 'Test top-up to 20,000', boss, 'k') from ids;
select rewards_adjust(b, 20000, 'Test top-up to 20,000', boss, 'k') from ids;
select is(pg_temp.bal(b), 20000, 'a double click adjusts once') from ids;
select throws_ok(format('select rewards_request_redemption(%L, %L, 9500, null, null, %L)', b, 'gift_card', '{}'), 'P0001', null, 'option minimum') from ids;
select throws_ok(format('select rewards_request_redemption(%L, %L, 10001, null, null, %L)', b, 'gift_card', '{}'), 'P0001', null, 'option step') from ids;
select throws_ok(format('select rewards_request_redemption(%L, %L, 20500, null, null, %L)', b, 'gift_card', '{}'), 'P0001', null, 'can''t spend more than the balance') from ids;
select throws_ok(format('select rewards_request_redemption(%L, %L, 10000, null, null, %L)', b, 'bank_transfer', '{}'), 'P0001', null, 'bank details required') from ids;
select throws_ok(format('select rewards_request_redemption(%L, %L, null, %L, null, %L)', b, 'physical_gift', '00000000-0000-4000-e000-000000000003', '{"recipient_name":"b","phone":"1","address":"x"}'), 'P0001', null, 'out of stock') from ids;
create temp table rd as select rewards_request_redemption(b, 'bank_transfer', 10000, null, null, '{"ciphertext":"x","last4":"1234"}') r1 from ids;
select is(pg_temp.bal(b), 10000, 'points are held straight away') from ids;
select throws_like(format('select rewards_update_redemption(%L, %L, %L, null, null, null)', r1, boss, 'approved'), '%placeholder%', 'no approval at a placeholder rate') from ids, rd;
select throws_ok(format('select rewards_update_redemption(%L, %L, %L, null, null, null)', r1, boss, 'completed'), 'P0001', null, 'steps can''t be skipped') from ids, rd;
select throws_ok(format('select rewards_cancel_redemption(%L, %L)', r1, a), 'P0001', null, 'someone else can''t cancel it') from ids, rd;
select rewards_cancel_redemption(r1, b) from ids, rd;
select is(pg_temp.bal(b), 20000, 'cancelling returns the points') from ids;
select is((select count(*) from redemption_payout_details), 0::bigint, 'and deletes the bank details');
select throws_ok(format('select rewards_cancel_redemption(%L, %L)', r1, b), 'P0001', null, 'once') from ids, rd;
update redemption_options set rate_is_final = true, rupees_per_point = 0.5;
create temp table rd2 as select rewards_request_redemption(b, 'gift_card', 10000, null, null, '{"provider":"X"}') r2 from ids;
select rewards_update_redemption(r2, boss, 'approved', null, null, null), rewards_update_redemption(r2, boss, 'processing', null, null, null) from ids, rd2;
select throws_ok(format('select rewards_update_redemption(%L, %L, %L, null, null, null)', r2, boss, 'completed'), 'P0001', null, 'completion needs a reference') from ids, rd2;
select rewards_update_redemption(r2, boss, 'completed', null, 'Amazon', 'ORD-1') from ids, rd2;
select is((select value_inr from redemption_requests r, rd2 where r.id = r2), 5000.00, 'value follows the configured rate');
select is(pg_temp.bal(b), 10000, 'completed redemption keeps the points spent') from ids;

-- ---------------------------------------------------------------- reversal, expiry, integrity
update before set v = pg_temp.bal((select a from ids));
select rewards_reverse(t.id, 'Fraudulent enquiry found', boss) from reward_transactions t, ids, e where idempotency_key = 'enquiry:' || e1;
select is(pg_temp.bal(a), (select v - 500 from before), 'reversal takes the points back') from ids;
select throws_ok(format('select rewards_reverse(%L, %L, %L)', t.id, 'Fraudulent enquiry found', boss), 'P0001', null, 'only once') from reward_transactions t, ids, e where idempotency_key = 'enquiry:' || e1;
select throws_ok('update reward_transactions set points = 999999', null, null, 'ledger rows can''t be edited');
select throws_ok('delete from reward_transactions', null, null, 'or deleted');
select throws_ok('truncate reward_audit_logs', null, null, 'nor can the audit log');
select throws_ok(format('select rewards_expire_points(%L)', boss), 'P0001', null, 'no expiry until a period is set') from ids;
update reward_settings set expiry_months = 12;
create temp table x as select pg_temp.member(17, 'old@points.test') id;
insert into reward_transactions (member_id, kind, activity_key, points, description, idempotency_key, created_at) select id, 'earn', 'referral', 700, 'old', 'old1', now() - interval '14 months' from x;
insert into reward_transactions (member_id, kind, activity_key, points, description, idempotency_key, created_at) select id, 'earn', 'referral', 300, 'new', 'new1', now() - interval '1 month' from x;
insert into reward_transactions (member_id, kind, points, description, idempotency_key, created_at) select id, 'redemption', -200, 'spent', 'spent1', now() - interval '2 months' from x;
select is(rewards_expire_points(boss) ->> 'points', '500', 'old points not yet used expire') from ids;
select is(rewards_expire_points(boss) ->> 'points', '0', 'and only once') from ids;
select is(pg_temp.bal(id), 300, 'newer points stay') from x;
select is((select count(*) from rewards_reconcile()), 0::bigint, 'every wallet matches its ledger');
select ok((select count(*) from member_badges b, ids where b.member_id = a) >= 1, 'badges are awarded');
select is((select count(*) from rewards_leaderboard(now()::date) where name is not null), 0::bigint, 'leaderboard hides names by default');
update members set leaderboard_visibility = 'hidden' where id = (select b from ids);
select is((select count(*) from rewards_leaderboard(now()::date) l, ids where l.member_id = b), 0::bigint, 'and leaves out members who opt out');
select ok(rewards_report(now() - interval '1 day', now() + interval '1 day') ? 'outstanding_points', 'report runs');
select is((select count(*) from rewards_campaign_report()), 1::bigint, 'campaign report runs');

-- ---------------------------------------------------------------- permissions
create function pg_temp.login(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true) $$;
select pg_temp.login(a) from ids;
set local role authenticated;
select is((select count(*) from members), 1::bigint, 'member sees one profile: their own');
select is((select count(distinct member_id) from reward_transactions), 1::bigint, 'and one ledger');
select is((select count(*) from member_wallets), 1::bigint, 'and one wallet');
select throws_ok('update member_wallets set available = 999999', '42501', null, 'can''t write a wallet');
select throws_ok('insert into reward_transactions (member_id, kind, activity_key, points, description, idempotency_key) select a, ''earn'', ''referral'', 500, ''x'', ''hack'' from ids', '42501', null, 'can''t write the ledger');
select throws_ok('select rewards_credit(a, ''referral'', ''hack'', null, null, ''x'') from ids', '42501', null, 'can''t call the credit function');
select throws_ok('select rewards_adjust(a, 5000, ''giving myself points'', b, ''z'') from ids', '42501', null, 'or the adjust function');
select throws_ok('select * from quiz_attempts, redemption_payout_details', '42501', null, 'can''t read bank details');
select is((select count(*) from quiz_questions), 0::bigint, 'can''t read quiz answers');
select is((select count(*) from vendor_users), 0::bigint, 'can''t read vendor logins');
select is((select count(*) from redemption_requests), 0::bigint, 'can''t read redemption requests directly');
select is((select count(*) from vendor_inquiries), 0::bigint, 'can''t read other people''s enquiries');
select is((select count(*) from event_registrations), 0::bigint, 'or registrations');
with u as (update reward_settings set redemption_threshold = 1 returning 1) select is((select count(*) from u), 0::bigint, 'can''t change the rules');
with u as (update reward_activities set points = 99999 returning 1) select is((select count(*) from u), 0::bigint, 'or the points');
reset role;
select pg_temp.login(vu1) from ids;
set local role authenticated;
select is((select count(*) from members) + (select count(*) from enquiry_rewards) + (select count(*) from vendor_meetings), 0::bigint, 'vendor logins read nothing directly');
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is((select count(*) from reward_activities), 12::bigint, 'visitors can read the earning rules');
select throws_ok('select * from members', '42501', null, 'but not members');
select throws_ok('select rewards_sync_member(a) from ids', '42501', null, 'and call nothing');
reset role;
select pg_temp.login(boss) from ids;
set local role authenticated;
select ok((select count(*) from members) > 5, 'administrators see members');
select throws_ok('insert into reward_transactions (member_id, kind, activity_key, points, description, idempotency_key) select a, ''earn'', ''referral'', 500, ''x'', ''hack'' from ids', '42501', null, 'but can''t write the ledger by hand either');
update reward_activities set points = 6 where key = 'company_search';
reset role;
select is((select details -> 'after' ->> 'points' from reward_audit_logs, ids where entity_type = 'reward_activities' and actor_id = boss), '6', 'rule changes are audited');

select * from finish();
rollback;
