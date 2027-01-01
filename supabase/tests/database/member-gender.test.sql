-- Optional gender on a member. Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000a1', 'g@corp.test');
insert into members (id, email, email_verified_at, full_name, city, gender) values ('00000000-0000-4000-8000-0000000000a1', 'g@corp.test', now(), 'G', 'Pune', 'female');
select throws_ok($$ update members set gender = 'x' where email = 'g@corp.test' $$, '23514', null, 'only listed answers');
update members set status = 'suspended' where email = 'g@corp.test';
select is((select gender from members where email = 'g@corp.test'), 'female', 'kept when suspended');
select lives_ok($$ select rewards_delete_member('00000000-0000-4000-8000-0000000000a1', repeat('a', 64), '{}'::text[]) $$, 'account deleted');
select results_eq($$ select gender, city, status from members where id = '00000000-0000-4000-8000-0000000000a1' $$, $$ values (null::text, null::text, 'deleted'::text) $$, 'gender and city removed');
select * from finish();
rollback;
