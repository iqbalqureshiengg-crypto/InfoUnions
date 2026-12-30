-- Free and Premium plans for providers. Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000001', 'cio@corp.test'), ('00000000-0000-4000-8000-000000000002', 'rep@oem.test'),
  ('00000000-0000-4000-8000-000000000003', 'boss@iu.test'), ('00000000-0000-4000-8000-000000000004', 'insider@oem.test');
insert into admin_users (id, email, role) values ('00000000-0000-4000-8000-000000000003', 'boss@iu.test', 'admin');
insert into members (id, email, email_verified_at, full_name, company) values
  ('00000000-0000-4000-8000-000000000001', 'cio@corp.test', now(), 'Member', 'Corp'), ('00000000-0000-4000-8000-000000000004', 'insider@oem.test', now(), 'Insider', 'Else');
insert into vendors (id, name, slug, status) values ('00000000-0000-4000-a000-000000000001', 'Oem', 'oem-t', 'approved'), ('00000000-0000-4000-a000-000000000002', 'Hidden', 'hidden-t', 'pending');
insert into vendor_users (user_id, vendor_id, email, full_name) values ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-a000-000000000001', 'rep@oem.test', 'Rep');
update reward_settings set programme_enabled = true;
\set v '''00000000-0000-4000-a000-000000000001'''
\set cio '''00000000-0000-4000-8000-000000000001'''
\set rep '''00000000-0000-4000-8000-000000000002'''
\set boss '''00000000-0000-4000-8000-000000000003'''

-- views
select vendor_record_view(:v, 'a'), vendor_record_view(:v, 'a'), vendor_record_view(:v, 'b'), vendor_record_view(:v, 'c', :cio);
select vendor_record_view(:v, 'd', :rep), vendor_record_view(:v, 'e', :boss), vendor_record_view(:v, 'f', '00000000-0000-4000-8000-000000000004');
select vendor_record_view('00000000-0000-4000-a000-000000000002', 'a');
insert into vendor_profile_views (vendor_id, day, visitor, member_id) values (:v, (now() at time zone 'Asia/Kolkata')::date - 1, 'z', :cio), (:v, (now() at time zone 'Asia/Kolkata')::date - 30, 'old', null);
select is((vendor_view_stats(:v) ->> 'visitors')::int, 4, 'one per visitor per day; provider staff, our team and old days don''t count');
select is((vendor_view_stats(:v) ->> 'members')::int, 1, 'the same member on two days is one member');
select is(jsonb_array_length(vendor_view_stats(:v) -> 'days'), 30, 'every day is there, also empty ones');
select is((vendor_view_stats(:v) -> 'days' -> 29 ->> 'visitors')::int, 3, 'the last one is today');
select is((select count(*) from vendor_profile_views where vendor_id <> :v), 0::bigint, 'hidden profiles aren''t counted');

-- plan rules
select is(vendor_is_premium(:v), false, 'everyone starts on Free');
create temp table mt as select rewards_request_meeting(:cio, :v, 'Topic here', 'Agenda', 'virtual', null) id;
select is((select contact_shared_at from vendor_meetings), null, 'a Free provider doesn''t get the contact details');
select throws_ok(format('select rewards_schedule_meeting(%L, %L, now() + interval ''1 day'', ''x'')', id, :rep), 'P0001', 'Arranging meetings is part of the Premium plan.', 'and can''t arrange the meeting, not even the first') from mt;
insert into vendor_inquiries (vendor_id, vendor_name_snapshot, buyer_name, buyer_email, buyer_phone, buyer_company, buyer_designation, solution_required, requirement, consent_given, status, forwarded_at)
  values (:v, 'V', 'B', 'b@corp.test', '1', 'C', 'D', 'S', 'forwarded', true, 'forwarded', now()), (:v, 'V', 'B', 'b@corp.test', '1', 'C', 'D', 'S', 'waiting', true, 'new', null);
create temp table opened as select vendor_set_plan(:v, 'premium', null, :boss) r;
select is((select jsonb_array_length(r -> 'meetings') from opened), 1, 'Premium opens the waiting meeting');
select is((select array_agg(requirement) from vendor_inquiries where contact_shared_at is not null), array['forwarded'], 'and passed-on enquiries, but not ones our team hasn''t released');
select lives_ok(format('select rewards_schedule_meeting(%L, %L, now() + interval ''1 day'', ''x'')', id, :rep), 'then the meeting can be arranged') from mt;
select vendor_set_plan(:v, 'premium', (now() at time zone 'Asia/Kolkata')::date, :boss);
select is(vendor_is_premium(:v), true, 'the last day counts');
select vendor_set_plan(:v, 'premium', (now() at time zone 'Asia/Kolkata')::date - 1, :boss);
select is(vendor_is_premium(:v), false, 'Premium ends by itself');

-- company size
update members set company_size = 5000 where id = :cio;
update members set city = 'Pune' where id = :cio;
select is((select company_size from members where id = :cio), 5000, 'other changes keep the company size');
update members set company = 'New Corp' where id = :cio;
select is((select company_size from members where id = :cio), null, 'a new company starts without one');

-- privacy
select rewards_delete_member(:cio, 'h');
select is((vendor_view_stats(:v) ->> 'members')::int, 0, 'deleting an account deletes the profiles they looked at');
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select throws_ok('select * from vendor_profile_views', '42501', null, 'providers can''t read who looked');
select is((select count(*) from vendor_plans), 0::bigint, 'or plans');
select throws_ok(format('select vendor_set_plan(%L, ''premium'', null, null)', :v), '42501', null, 'or upgrade themselves');
reset role;
select * from finish();
rollback;
