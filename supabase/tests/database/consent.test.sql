-- Consent records and account deletion. Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.member(p_n int, p_email text) returns uuid language plpgsql as $$
declare i uuid := ('00000000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
begin
  insert into auth.users (id, email) values (i, p_email);
  insert into members (id, email, email_verified_at, full_name, phone, company, designation, linkedin_url, leaderboard_visibility)
  values (i, p_email, now(), 'Person ' || p_n, '+91 90000 00000', 'Co', 'CIO', 'https://linkedin.com/in/p' || p_n, 'named');
  return i;
end $$;
create temp table ids as select pg_temp.member(1, 'a@acme.test') a, pg_temp.member(2, 'b@beta.test') b, pg_temp.member(3, 'boss@team.test') boss, pg_temp.member(4, 'v@vendor.test') vu, pg_temp.member(5, 'paid@acme.test') paid;
insert into admin_users (id, email, role) select boss, 'boss@team.test', 'admin' from ids;
insert into vendors (id, name, slug, status) values ('00000000-0000-4000-a000-000000000001', 'Zeta', 'zeta-c', 'approved');
insert into vendor_users (user_id, vendor_id, email, full_name) select vu, '00000000-0000-4000-a000-000000000001', 'v@vendor.test', 'V' from ids;
update reward_settings set programme_enabled = true, redemptions_open = true, redemption_threshold = 100;
insert into newsletter_subscribers (email) values ('a@acme.test'), ('b@beta.test'), ('reader@x.test');
grant select on ids to authenticated, anon;

-- ---------------------------------------------------------------- consent
select is(marketing_consent, null, 'nobody is counted as agreed until they answer') from members, ids where id = a;
select consent_set_marketing(a, true, 'sign_up', 'May we contact you?'), consent_set_marketing(b, true, 'sign_up', 'May we contact you?') from ids;
select is(marketing_consent, true, 'yes is stored') from members, ids where id = a;
select is((select notice from consent_records, ids where member_id = a), 'May we contact you?', 'with the words shown');
select throws_ok(format('select consent_set_marketing(%L, true, ''staff'', ''x'', %L)', a, boss), 'P0001', null, 'staff can''t agree for a member') from ids;
select consent_set_marketing(a, false, 'account', 'May we contact you?') from ids;
select is(marketing_consent, false, 'consent can be withdrawn') from members, ids where id = a;
select is((select status from newsletter_subscribers where email = 'a@acme.test'), 'unsubscribed', 'which also stops the newsletter');
select is((select count(*) from consent_records, ids where member_id = a), 2::bigint, 'and the earlier yes stays on record');
select consent_unsubscribe('B@beta.test ', 'Stop'), consent_unsubscribe('reader@x.test', 'Stop'), consent_unsubscribe('unknown@x.test', 'Stop');
select is(marketing_consent, false, 'the unsubscribe page stops contact with a member') from members, ids where id = b;
select is((select count(*) from newsletter_subscribers where status = 'subscribed'), 0::bigint, 'and with readers');
select is((select count(*) from consent_records where email = 'unknown@x.test'), 0::bigint, 'an unknown address leaves no trace');
select throws_ok('update consent_records set granted = true', null, null, 'records can''t be changed');
select throws_ok('delete from consent_records', null, null, 'or removed');

-- ---------------------------------------------------------------- deletion
select throws_ok(format('select rewards_delete_member(%L, ''h'')', boss), 'P0001', null, 'team logins can''t be deleted here') from ids;
select throws_ok(format('select rewards_delete_member(%L, ''h'')', vu), 'P0001', null, 'nor vendor logins') from ids;

select rewards_adjust(a, 1000, 'Welcome gift for testing', boss, 'k1'), rewards_adjust(paid, 1000, 'Welcome gift for testing', boss, 'k2') from ids;
insert into gift_items (id, name, points_cost, redeemable, stock) values ('00000000-0000-4000-b000-000000000001', 'Mug', 200, true, 5);
select rewards_request_redemption(a, 'physical_gift', null, '00000000-0000-4000-b000-000000000001', 'note', '{"recipient_name":"Person 1","phone":"999","address":"1 Road"}') from ids;
create temp table inq as with x as (
  insert into vendor_inquiries (vendor_id, vendor_name_snapshot, buyer_name, buyer_email, buyer_phone, buyer_company, buyer_designation, solution_required, requirement, consent_given)
  select '00000000-0000-4000-a000-000000000001'::uuid, 'Zeta', 'Person ' || n, e, '1', 'C', 'D', 'S', 'My number is 999', true from (values (1, 'A@acme.test'), (2, 'b@beta.test')) t(n, e) returning id, buyer_name)
  select (select id from x where buyer_name = 'Person 1') i1, (select id from x where buyer_name = 'Person 2') i2;
insert into inquiry_notes (inquiry_id, body) select i1, 'Rang Person 1' from inq;
select rewards_register_enquiry(i1, a), rewards_release_enquiry(i1, boss) from ids, inq;
insert into events (id, title, slug, event_type, summary, starts_at, status) values
  ('00000000-0000-4000-c000-000000000001', 'Next', 'next-c', 'cio-roundtable', 's', now() + interval '9 days', 'published'),
  ('00000000-0000-4000-c000-000000000002', 'Past', 'past-c', 'cio-roundtable', 's', now() - interval '9 days', 'published');
insert into event_registrations (event_id, full_name, email, phone, company, designation, status) values
  ('00000000-0000-4000-c000-000000000001', 'Person 1', 'a@acme.test', '1', 'C', 'D', 'registered'),
  ('00000000-0000-4000-c000-000000000002', 'Person 1', 'a@acme.test', '1', 'C', 'D', 'attended'),
  ('00000000-0000-4000-c000-000000000001', 'Person 2', 'b@beta.test', '1', 'C', 'D', 'registered');
insert into contact_messages (full_name, email, message) values ('Person 1', 'a@acme.test', 'hi'), ('Person 2', 'b@beta.test', 'hi');
create temp table before as select count(*) n from reward_transactions, ids where member_id = a;

select rewards_delete_member(a, 'hash-a'), rewards_delete_member(a, 'hash-a') from ids;
select is(row(full_name, status, phone, company, linkedin_url, email_verified_at, deleted_email_hash)::text, '("Deleted member",deleted,,,,,hash-a)', 'the profile is emptied') from members, ids where id = a;
select is((select available from member_wallets, ids where member_id = a), 0, 'no points are left outstanding');
select ok((select count(*) from reward_transactions, ids where member_id = a) > n, 'the ledger keeps its history') from before;
select is((select count(*) from rewards_reconcile()), 0::bigint, 'and still adds up');
select is((select stock from gift_items where name = 'Mug'), 5, 'the reserved gift goes back into stock');
select is((select count(*) from gift_fulfilments, ids where member_id = a and (address is not null or phone is not null or recipient_name is not null)), 0::bigint, 'delivery details are gone');
select is(row(buyer_name, status)::text, '("Deleted member",closed)', 'an open enquiry is closed without the person') from vendor_inquiries, inq where id = i1;
select unalike(requirement, '%999%', 'including the free text') from vendor_inquiries, inq where id = i1;
select is((select count(*) from inquiry_notes, inq where inquiry_id = i1), 0::bigint, 'and the notes about them');
select is((select status from enquiry_rewards, inq where inquiry_id = i1), 'rejected', 'nobody is asked to decide on it');
select is((select string_agg(status, ',' order by status) from event_registrations where full_name = 'Deleted member'), 'attended,cancelled', 'a future place is released, past attendance is counted');
select is((select count(*) from (
  select email from members union all select buyer_email from vendor_inquiries union all select email from event_registrations union all select email from contact_messages
  union all select email from newsletter_subscribers union all select email from consent_records) x where lower(email) = 'a@acme.test'), 0::bigint, 'the address is gone everywhere');
select is((select count(*) from contact_messages where email = 'b@beta.test') + (select count(*) from event_registrations where email = 'b@beta.test') + (select count(*) from vendor_inquiries where buyer_email = 'b@beta.test'), 3::bigint, 'other people''s records are untouched');
select ok((select count(*) from consent_records, ids where member_id = a) >= 3, 'consent history stays, without the address');
select throws_ok(format('select rewards_set_member_status(%L, %L, ''active'', ''reactivate please'')', a, boss), 'P0001', null, 'a deleted account can''t be switched on again') from ids;
select throws_ok(format('select consent_set_marketing(%L, true, ''account'', ''x'')', a), 'P0001', null, 'or agree to anything') from ids;

-- A reward that is already being paid
update redemption_options set rate_is_final = true;
create temp table red as select rewards_request_redemption(paid, 'gift_card', 10000, null, null, '{"provider":"X"}') id from ids where false;
update redemption_options set min_points = 100, points_step = 100;
insert into red select rewards_request_redemption(paid, 'gift_card', 500, null, null, '{"provider":"X"}') from ids;
select rewards_update_redemption(red.id, boss, 'approved', null, null, null) from red, ids;
select throws_ok(format('select rewards_delete_member(%L, ''h'')', paid), 'P0001', null, 'deletion waits while a reward is being paid') from ids;
select rewards_update_redemption(red.id, boss, 'processing', null, null, null) from red, ids;
select rewards_update_redemption(red.id, boss, 'completed', null, 'X', 'ORDER-1') from red, ids;
select lives_ok(format('select rewards_delete_member(%L, ''h'')', paid), 'and works once it is completed') from ids;
select is((select payee_name from redemption_requests, red where redemption_requests.id = red.id), 'Person 5', 'the payment record keeps its payee');

-- ---------------------------------------------------------------- access
select set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true) from ids;
set local role authenticated;
select is((select count(*) from consent_records), 0::bigint, 'members can''t read the consent log directly');
select throws_ok('select consent_unsubscribe(''b@beta.test'', ''x'')', '42501', null, 'or call its functions');
select throws_ok(format('select rewards_delete_member(%L, ''h'')', b), '42501', null, 'or the deletion function') from ids;
reset role;
select set_config('request.jwt.claims', json_build_object('sub', boss, 'role', 'authenticated')::text, true) from ids;
set local role authenticated;
select ok((select count(*) from consent_records) > 0, 'administrators can read it');
reset role;

select * from finish();
rollback;
