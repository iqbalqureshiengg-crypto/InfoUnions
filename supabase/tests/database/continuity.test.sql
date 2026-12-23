-- Changing jobs, personal email, access without an official email. Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.member(p_n int, p_email text, p_status text default 'active') returns uuid language plpgsql as $$
declare i uuid := ('00000000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
begin
  insert into auth.users (id, email) values (i, p_email);
  insert into members (id, email, email_verified_at, full_name, phone, company, designation, status, created_at)
  values (i, p_email, now(), 'Person ' || p_n, '+91 90000 0000' || p_n, 'Acme', 'CIO', p_status, now() - make_interval(days => 100 - p_n));
  return i;
end $$;
create function pg_temp.token(p_member uuid, p_kind text, p_email text, p_company text default null) returns uuid language sql as $$
  select members_request_change(p_member, p_kind, p_email, p_company, case when p_company is not null then 'CISO' end, null, null, md5(random()::text), now() + interval '1 day');
$$;
create temp table ids as select pg_temp.member(1, 'a@acme.test') a, pg_temp.member(2, 'b@beta.test') b, pg_temp.member(3, 'boss@team.test') boss, pg_temp.member(4, 'p@gmail.test', 'pending') p, pg_temp.member(5, 'q@gmail.test', 'pending') q;
insert into admin_users (id, email, role) select boss, 'boss@team.test', 'admin' from ids;
update reward_settings set programme_enabled = true;
insert into events (id, title, slug, event_type, summary, starts_at, status) values
  ('00000000-0000-4000-c000-000000000001', 'Next', 'next-k', 'cio-roundtable', 's', now() + interval '9 days', 'published'),
  ('00000000-0000-4000-c000-000000000002', 'Past', 'past-k', 'cio-roundtable', 's', now() - interval '9 days', 'published');
insert into event_reward_rules (event_id, enabled, audience_level) values ('00000000-0000-4000-c000-000000000002', true, 'c_level');
insert into event_registrations (event_id, full_name, email, phone, company, designation, created_at) values
  ('00000000-0000-4000-c000-000000000001', 'Person 1', 'a@acme.test', '1', 'Acme', 'CIO', now() - interval '20 days'),
  ('00000000-0000-4000-c000-000000000002', 'Person 1', 'a@acme.test', '1', 'Acme', 'CIO', now() - interval '20 days');
insert into newsletter_subscribers (email) values ('a@acme.test');
select rewards_adjust(a, 700, 'Welcome gift for testing', boss, 'k1') from ids;
insert into member_badges (member_id, badge_key) select a, 'community_explorer' from ids on conflict do nothing;

-- ---------------------------------------------------------------- personal email
select throws_ok(format('select members_request_change(%L, ''manual'', null, ''Newco'', ''CISO'', ''https://linkedin.com/in/a'')', a), 'P0001', null, 'no company change without an official address until there is a personal one') from ids;
select throws_ok(format('select pg_temp.token(%L, ''work_email'', ''x@y.test'', ''Y'')', boss), 'P0001', null, 'team logins can''t be moved here') from ids;
create temp table c1 as select pg_temp.token(a, 'personal_email', 'a.home@gmail.test') id from ids;
select is(personal_email, null, 'an unconfirmed address isn''t used') from members, ids where id = a;
select members_apply_change(id) from c1;
select results_eq('select email, personal_email from members, ids where id = a', $$values ('a@acme.test', 'a.home@gmail.test')$$, 'a confirmed address is added beside the official one');
select throws_ok(format('select members_apply_change(%L)', id), 'P0001', null, 'a link works once') from c1;
create temp table c2 as select pg_temp.token(b, 'personal_email', 'a.home@gmail.test') id from ids;
select throws_ok(format('select members_apply_change(%L)', id), 'P0001', null, 'two people can''t share an address') from c2;
update member_change_requests set expires_at = now() - interval '1 minute' where id = (select id from c2);
select throws_ok(format('select members_apply_change(%L)', id), 'P0001', 'This link has expired. Please ask for a new one.', 'old links stop working') from c2;

-- ---------------------------------------------------------------- new company, official address
create temp table c3 as select pg_temp.token(a, 'work_email', 'a@newco.test', 'Newco') id from ids;
select is(members_apply_change(id), 'a@newco.test', 'the new official address becomes the main one') from c3;
select results_eq('select email, personal_email, company, designation from members, ids where id = a', $$values ('a@newco.test', 'a.home@gmail.test', 'Newco', 'CISO')$$, 'company and designation follow');
select is(available, 700, 'points stay') from member_wallets, ids where member_id = a;
select ok(exists (select 1 from member_badges, ids where member_id = a), 'badges stay');
select is((select count(*) from ids, member_registrations(a)), 2::bigint, 'both events are still theirs');
select is((select email from event_registrations where event_id = '00000000-0000-4000-c000-000000000001'), 'a@newco.test', 'the coming event has the new address');
select is((select email from event_registrations where event_id = '00000000-0000-4000-c000-000000000002'), 'a@acme.test', 'the past one is left as it was');
select is((select email from newsletter_subscribers), 'a@newco.test', 'the newsletter follows');
select is((select previous_company from member_change_requests where id = (select id from c3)), 'Acme', 'the earlier company is remembered');

-- The successor at the old company gets the same address. Nothing is inherited.
update auth.users set email = 'a@newco.test' where id = (select a from ids); -- the website does this
create temp table succ as select pg_temp.member(6, 'a@acme.test') s;
select is((select count(*) from succ, member_registrations(s)), 0::bigint, 'the next person with that address sees none of it');
select rewards_record_attendance(id, 'admin', 'physical', null, boss) from event_registrations, ids where event_id = '00000000-0000-4000-c000-000000000002';
select is((select member_id from event_attendance), a, 'attendance under the old address goes to the right person') from ids;
select ok((select transaction_id is not null from event_attendance), 'and earns points');
select members_flag_duplicates(s) from succ;
select is((select count(*) from reward_flags, succ where member_id = s and kind = 'duplicate'), 1::bigint, 'an address used by two people is pointed out');

-- ---------------------------------------------------------------- new company, no official address
create temp table c4 as select members_request_change(a, 'manual', null, 'Secret Bank', 'CISO', 'https://www.linkedin.com/in/a/') id from ids;
select is(company, 'Newco', 'nothing changes before the team has looked') from members, ids where id = a;
select throws_ok(format('select members_apply_change(%L)', id), 'P0001', null, 'members can''t approve themselves') from c4;
select is(members_apply_change(c4.id, boss, 'Checked on LinkedIn'), 'a.home@gmail.test', 'the personal address becomes the main one') from c4, ids;
select results_eq('select company, personal_email, approved_by = boss from members, ids where id = a', $$values ('Secret Bank', null::text, true)$$, 'and it counts as approved by hand');
create temp table c5 as select pg_temp.token(a, 'work_email', 'a@third.test', 'Third') id from ids;
select members_apply_change(id) from c5;
select results_eq('select email, personal_email, approved_at from members, ids where id = a', $$values ('a@third.test', 'a.home@gmail.test', null::timestamptz)$$, 'an official address later replaces the manual approval');

-- ---------------------------------------------------------------- asking for access
select is(rewards_credit(p, 'referral', 'x1', 't', null, 'x') ->> 'reason', 'member_inactive', 'no points while waiting') from ids;
select throws_ok(format('select rewards_set_member_status(%L, %L, ''active'', ''Reactivating them now'')', p, boss), 'P0001', null, 'reactivating isn''t a way round approval') from ids;
select throws_ok(format('select members_decide_access(%L, %L, true, ''ok'')', p, boss), 'P0001', null, 'a note is needed') from ids;
select throws_ok(format('select members_decide_access(%L, %L, true, ''Approving myself'')', p, p), 'P0001', null, 'nobody approves themselves') from ids;
select members_decide_access(p, boss, true, 'Checked on LinkedIn') from ids;
select results_eq('select status, approved_by = boss from members, ids where id = p', $$values ('active', true)$$, 'approved');
select ok((rewards_credit(p, 'referral', 'x2', 't', null, 'x') ->> 'awarded')::boolean, 'and now earning') from ids;
select members_decide_access(q, boss, false, 'Could not find this profile') from ids;
select throws_ok(format('select pg_temp.token(%L, ''work_email'', ''q@corp.test'', ''Corp'')', q), 'P0001', null, 'a person who was turned down can''t let themselves in') from ids;
create temp table r as select pg_temp.member(7, 'r@gmail.test', 'pending') r;
create temp table c6 as select pg_temp.token(r, 'work_email', 'r@corp.test', 'Corp') id from r;
select members_apply_change(id) from c6;
select results_eq('select status, email, personal_email, approved_at from members, r where id = r', $$values ('active', 'r@corp.test', 'r@gmail.test', null::timestamptz)$$, 'an official address lets a waiting person in');

-- ---------------------------------------------------------------- two accounts, one person
delete from reward_flags;
update members set phone = '090000-00002', linkedin_url = 'http://in.linkedin.com/in/Bee?x=1' where id = (select p from ids);
update members set linkedin_url = 'https://www.linkedin.com/in/bee/' where id = (select b from ids);
select members_flag_duplicates(b), members_flag_duplicates(p) from ids;
select results_eq('select f.member_id = p, details #> ''{matches,0,signs}'' from reward_flags f, ids', $$values (true, '["same_phone", "same_linkedin"]'::jsonb)$$, 'the newer account is flagged once, with the reasons');
select rewards_review_flag((select id from reward_flags), boss, 'cleared', 'Two people, one office') from ids;
select members_flag_duplicates(p) from ids;
select is((select count(*) from reward_flags where status = 'open'), 0::bigint, 'a reviewed pair isn''t raised again');
select is(members_phone_key('n/a'), null, 'an empty phone matches nobody');

-- ---------------------------------------------------------------- are you still there?
update members set company_confirmed_at = now() - interval '7 months' where id in (select a from ids union select q from ids);
select results_eq('select company, send_to from members_claim_company_checks()', $$values ('Third', 'a.home@gmail.test')$$, 'due members are picked, using the personal address');
select is((select count(*) from members_claim_company_checks()), 0::bigint, 'and only once');
update reward_settings set company_check_months = null;
update members set company_check_sent_at = null;
select is((select count(*) from members_claim_company_checks()), 0::bigint, 'nobody is asked when it is switched off');

-- ---------------------------------------------------------------- privacy
select consent_set_marketing(a, true, 'sign_up', 'May we?') from ids;
select consent_unsubscribe('a.home@gmail.test', 'Stop');
select is(marketing_consent, false, 'unsubscribing with the personal address works') from members, ids where id = a;
select rewards_delete_member(a, 'h1', array['h2']) from ids;
select is((select count(*) from event_registrations where full_name <> 'Deleted member'), 0::bigint, 'deletion reaches records under every address');
select is((select count(*) from member_emails, ids where member_id = a) + (select count(*) from member_change_requests, ids where member_id = a), 0::bigint, 'and removes the address history');
select results_eq('select personal_email, deleted_other_hashes from members, ids where id = a', $$values (null::text, array['h2'])$$, 'and the personal address');
select is((select count(*) from members, succ where id = s and email = 'a@acme.test'), 1::bigint, 'the next person with the old address is untouched');

set local role authenticated;
select throws_ok('select * from member_change_requests', '42501', null, 'signed-in people can''t read change requests');
select throws_ok('select * from member_emails', '42501', null, 'or address history');
select throws_ok('select members_decide_access(null, null, true, null)', '42501', null, 'or approve anybody');
reset role;
select * from finish();
rollback;
