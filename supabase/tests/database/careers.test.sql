-- Open roles and job applications. Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000001', 'm@corp.test'), ('00000000-0000-4000-8000-000000000002', 'boss@iu.test'), ('00000000-0000-4000-8000-000000000003', 'sales@iu.test');
insert into admin_users (id, email, role) values
  ('00000000-0000-4000-8000-000000000002', 'boss@iu.test', 'admin'), ('00000000-0000-4000-8000-000000000003', 'sales@iu.test', 'sales');
insert into members (id, email, personal_email, email_verified_at, full_name) values ('00000000-0000-4000-8000-000000000001', 'm@corp.test', 'm@gmail.test', now(), 'Member');
insert into job_openings (title, description, is_open) values ('Open', 'x', true), ('Closed', 'x', false);
insert into job_applications (applying_for, full_name, email, phone, message, cv_path) values
  ('Events', 'Member', 'm@corp.test', '1', 'Hi', 'a.pdf'), ('Events', 'Member', 'm@gmail.test', '1', 'Hi', 'b.pdf'), ('Events', 'Other', 'o@gmail.test', '1', 'Hi', 'c.pdf');

select throws_ok($$insert into job_applications (applying_for, full_name, email, phone, message) values ('Events', 'X', 'x@x.test', '1', 'Hi')$$, '23514', null, 'a CV or LinkedIn link is needed');
select lives_ok($$insert into consent_records (email, purpose, granted, source, notice) values ('o@gmail.test', 'job', true, 'job_form', 'I agree')$$, 'consent for a job application is recorded');

set local role anon;
select results_eq('select title from job_openings', array['Open'], 'visitors see open roles only');
select throws_ok('select * from job_applications', '42501', null, 'visitors can''t read applications');
select throws_ok($$insert into job_openings (title, description) values ('x', 'x')$$, '42501', null, 'or add roles');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select is((select count(*) from job_applications), 0::bigint, 'the sales role can''t read applications');
select throws_ok('select member_job_files(null)', '42501', null, 'or list CV files');
set local request.jwt.claims to '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is((select count(*) from job_applications), 3::bigint, 'administrators can');
reset role;

select set_eq($$select member_job_files('00000000-0000-4000-8000-000000000001')$$, array['a.pdf', 'b.pdf'], 'the CVs of a member, under every address');
select rewards_delete_member('00000000-0000-4000-8000-000000000001', 'h');
select results_eq('select full_name from job_applications', array['Other'], 'deleting the account deletes only their applications');
select * from finish();
rollback;
