-- =============================================================================
-- An email to members whose meeting request has had no answer for a week
--
-- Run this once in Supabase → SQL Editor BEFORE the new website version goes live.
-- The version already live keeps working.
-- =============================================================================
alter table public.vendor_meetings add column waiting_email_at timestamptz;

-- Picks requests that are a week old and still have no date, and marks them in the
-- same step, so running it twice never sends twice. A provider who joined Premium
-- during the week gets a full week from then.
-- Other providers are named only to members who said yes to hearing about vendor services.
-- Those who can take a meeting straight away come first.
create or replace function public.rewards_claim_waiting_meetings(p_limit int default 50)
returns table (id uuid, send_to text, full_name text, reference text, topic text, vendor text, category_slug text, suggestions jsonb)
language sql security definer set search_path = public as $$
  with claimed as (
    update vendor_meetings u set waiting_email_at = now()
    where u.id in (
      select m.id from vendor_meetings m join members p on p.id = m.member_id
      where m.status = 'requested' and m.waiting_email_at is null and p.status = 'active'
        and greatest(m.created_at, m.contact_shared_at) < now() - interval '7 days'
      order by m.created_at limit least(p_limit, 200) for update of m skip locked)
    returning u.*)
  select c.id, p.email, p.full_name, c.reference, c.topic, v.name,
    (select k.slug from vendor_category_links l join vendor_categories k on k.id = l.category_id where l.vendor_id = c.vendor_id and k.is_active order by k.sort_order limit 1),
    case when p.marketing_consent then coalesce((
      select jsonb_agg(jsonb_build_object('name', s.name, 'slug', s.slug, 'about', s.short_description) order by s.ready desc, s.shared desc, s.name) from (
        select o.name, o.slug, o.short_description, count(*) shared,
          vendor_is_premium(o.id) and exists (select 1 from vendor_users x where x.vendor_id = o.id and x.is_active) ready
        from vendors o join vendor_category_links l on l.vendor_id = o.id
        where o.status = 'approved' and not o.is_sample and o.id <> c.vendor_id
          and l.category_id in (select category_id from vendor_category_links where vendor_id = c.vendor_id)
          and not rewards_vendor_conflict(c.member_id, o.id)
          and not exists (select 1 from vendor_meetings y where y.member_id = c.member_id and y.vendor_id = o.id and y.status not in ('cancelled'))
        group by o.id order by ready desc, shared desc, o.name limit 3) s), '[]') else '[]' end
  from claimed c join members p on p.id = c.member_id join vendors v on v.id = c.vendor_id;
$$;
revoke all on function public.rewards_claim_waiting_meetings(int) from public, anon, authenticated;
grant execute on function public.rewards_claim_waiting_meetings(int) to service_role;

select 'Done. The database is ready, so the new website version can go live now.' as result;
