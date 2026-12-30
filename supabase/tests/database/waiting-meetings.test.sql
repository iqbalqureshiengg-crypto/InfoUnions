-- The email after a week without an answer. Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
insert into auth.users (id, email) select ('00000000-0000-4000-8000-00000000000' || g)::uuid, 'm' || g || '@corp' || g || '.test' from generate_series(1, 6) g;
insert into members (id, email, email_verified_at, full_name, marketing_consent, marketing_consent_at, status)
  select id, email, now(), 'M', right(id::text, 1) <> '2', now(), case when right(id::text, 1) = '6' then 'suspended' else 'active' end from auth.users where email like 'm_@corp_.test';
insert into vendors (id, name, slug, status, is_sample) values
  ('00000000-0000-4000-a000-000000000001', 'Asked', 'w-asked', 'approved', false), ('00000000-0000-4000-a000-000000000002', 'A free one', 'w-free', 'approved', false),
  ('00000000-0000-4000-a000-000000000003', 'Ready', 'w-ready', 'approved', false), ('00000000-0000-4000-a000-000000000004', 'Hidden', 'w-hidden', 'pending', false),
  ('00000000-0000-4000-a000-000000000005', 'Sample', 'w-sample', 'approved', true), ('00000000-0000-4000-a000-000000000006', 'Other field', 'w-other', 'approved', false);
insert into vendor_category_links (vendor_id, category_id) select v.id, (select id from vendor_categories where is_active order by sort_order, id limit 1) from vendors v where v.slug like 'w-%' and v.slug <> 'w-other';
insert into auth.users (id, email) values ('00000000-0000-4000-8000-000000000009', 'rep@ready.test');
insert into vendor_users (user_id, vendor_id, email, full_name) values ('00000000-0000-4000-8000-000000000009', '00000000-0000-4000-a000-000000000003', 'rep@ready.test', 'R');
insert into vendor_plans (vendor_id, plan) values ('00000000-0000-4000-a000-000000000003', 'premium');
insert into vendor_meetings (member_id, vendor_id, topic, mode, status, created_at, contact_shared_at)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, '00000000-0000-4000-a000-000000000001', 'T' || n, 'virtual', st, now() - made, case when shared is not null then now() - shared end
from (values (1, 'requested', interval '8 days', null::interval), (2, 'requested', '8 days', null), (3, 'requested', '6 days', null),
  (4, 'requested', '8 days', '2 days'), (5, 'scheduled', '8 days', '8 days'), (6, 'requested', '8 days', null)) x(n, st, made, shared);

create temp table got as select * from rewards_claim_waiting_meetings();
select results_eq('select topic from got order by topic', array['T1', 'T2'], 'only after a week, without a date, for active members; Premium restarts the week');
select is((select jsonb_path_query_array(suggestions, '$[*].slug') from got where topic = 'T1'), '["w-ready", "w-free"]'::jsonb, 'same field, live and real; those who can take a meeting come first');
select is((select suggestions from got where topic = 'T2'), '[]'::jsonb, 'nobody is named to a member who said no to vendor services');
select isnt((select category_slug from got where topic = 'T2'), null, 'they still get a link to the category');
select is((select count(*) from rewards_claim_waiting_meetings()), 0::bigint, 'nobody is emailed twice');
set local role authenticated;
select throws_ok('select * from rewards_claim_waiting_meetings()', '42501', null, 'only the server can run it');
reset role;
select * from finish();
rollback;
