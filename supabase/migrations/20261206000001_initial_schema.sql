-- =============================================================================
-- InfoUnions — initial database schema
-- -----------------------------------------------------------------------------
-- Creates every table the MVP needs, plus helper functions, triggers,
-- Row Level Security (RLS) policies and storage buckets.
--
-- Security model in one paragraph:
--   * Visitors (the "anon" role) can only READ published content:
--     published articles/events, approved vendors, active categories, settings.
--   * Visitors can NEVER read leads, registrations, applications, subscribers
--     or vendor private contact details.
--   * Public forms are written by the website's server using the secret
--     service-role key after validation + spam checks. There are no public
--     insert policies, so nobody can write straight to the database.
--   * Signed-in team members get access according to their role in
--     public.admin_users: admin (everything), editor (news & events),
--     sales (marketplace, leads, community).
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Team / admin users (linked 1:1 with Supabase Auth users)
-- -----------------------------------------------------------------------------
create table public.admin_users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'editor' check (role in ('admin', 'editor', 'sales')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger admin_users_updated_at before update on public.admin_users
  for each row execute function public.set_updated_at();

-- Returns the signed-in user's admin role, or null for everyone else.
-- SECURITY DEFINER so it can be used inside RLS policies without recursion.
create or replace function public.current_admin_role()
returns text
language sql stable security definer set search_path = public as $$
  select role from public.admin_users
  where id = auth.uid() and is_active
$$;

create or replace function public.has_admin_role(allowed text[])
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_admin_role() = any (allowed), false)
$$;

-- -----------------------------------------------------------------------------
-- Site settings (editable homepage text, contact info, social links, SEO …)
-- -----------------------------------------------------------------------------
create table public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.admin_users (id) on delete set null
);
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- MEDIA: articles
-- -----------------------------------------------------------------------------
create table public.article_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  content text not null default '',
  featured_image_url text,
  featured_image_alt text,
  category_id uuid references public.article_categories (id) on delete set null,
  author_name text not null default 'InfoUnions Editorial',
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_featured boolean not null default false,
  is_trending boolean not null default false,
  published_at timestamptz,
  reading_minutes int not null default 1,
  seo_title text,
  seo_description text,
  is_sample boolean not null default false,
  created_by uuid references public.admin_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index articles_published_idx on public.articles (status, published_at desc);
create index articles_category_idx on public.articles (category_id);
create trigger articles_updated_at before update on public.articles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- COMMUNITY: events
-- -----------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text,
  description text not null default '',
  event_type text not null check (event_type in (
    'cio-roundtable', 'ciso-roundtable', 'cto-forum', 'cybersecurity-summit',
    'technology-roadshow', 'leadership-awards', 'networking-meetup'
  )),
  format text not null default 'physical' check (format in ('physical', 'virtual', 'hybrid')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  timezone text not null default 'Asia/Kolkata',
  city text,
  venue text,
  venue_address text,
  virtual_link_note text,
  banner_url text,
  agenda jsonb not null default '[]'::jsonb,   -- [{ "time": "", "title": "", "description": "" }]
  speakers jsonb not null default '[]'::jsonb, -- [{ "name": "", "designation": "", "company": "" }]
  contact_email text,
  contact_phone text,
  registration_open boolean not null default true,
  capacity int,
  is_featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_starts_idx on public.events (status, starts_at);
create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();

create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  company text not null,
  designation text not null,
  status text not null default 'registered' check (status in ('registered', 'confirmed', 'waitlisted', 'cancelled', 'attended')),
  confirmation_email_sent boolean not null default false,
  created_at timestamptz not null default now(),
  unique (event_id, email)
);
create index event_registrations_event_idx on public.event_registrations (event_id, created_at desc);

-- -----------------------------------------------------------------------------
-- MARKETPLACE
-- -----------------------------------------------------------------------------
create table public.vendor_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  groups text[] not null default '{}',  -- e.g. {Cybersecurity, Artificial Intelligence}
  description text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  short_description text,
  about text,
  overview text,
  website text,
  headquarters text,
  city text,
  country text default 'India',
  public_email text,   -- optional, shown on the public profile
  public_phone text,   -- optional, shown on the public profile
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  is_sample boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index vendors_status_idx on public.vendors (status, name);
create trigger vendors_updated_at before update on public.vendors
  for each row execute function public.set_updated_at();

-- Private vendor contact details. Never readable by the public.
create table public.vendor_private (
  vendor_id uuid primary key references public.vendors (id) on delete cascade,
  business_email text,     -- where forwarded inquiries are sent
  contact_person text,
  contact_designation text,
  contact_phone text,
  internal_notes text,
  updated_at timestamptz not null default now()
);
create trigger vendor_private_updated_at before update on public.vendor_private
  for each row execute function public.set_updated_at();

create table public.vendor_category_links (
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  category_id uuid not null references public.vendor_categories (id) on delete cascade,
  primary key (vendor_id, category_id)
);
create index vendor_category_links_category_idx on public.vendor_category_links (category_id);

create table public.vendor_solutions (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  name text not null,
  description text,
  category_id uuid references public.vendor_categories (id) on delete set null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index vendor_solutions_vendor_idx on public.vendor_solutions (vendor_id);

create table public.vendor_submissions (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  website text not null,
  business_email text not null,
  contact_person text not null,
  designation text not null,
  phone text not null,
  description text not null,
  category_ids uuid[] not null default '{}',
  solutions_offered text not null,
  headquarters text not null,
  logo_path text,  -- path inside the private "submissions" storage bucket
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_notes text,
  reviewed_by uuid references public.admin_users (id) on delete set null,
  reviewed_at timestamptz,
  vendor_id uuid references public.vendors (id) on delete set null,
  confirmation_email_sent boolean not null default false,
  created_at timestamptz not null default now()
);
create index vendor_submissions_status_idx on public.vendor_submissions (status, created_at desc);

-- -----------------------------------------------------------------------------
-- LEADS: vendor inquiries
-- -----------------------------------------------------------------------------
create sequence public.inquiry_reference_seq start 1001;

create table public.vendor_inquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default
    ('IU-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMM') || '-' || lpad(nextval('public.inquiry_reference_seq')::text, 5, '0')),
  vendor_id uuid references public.vendors (id) on delete set null,
  vendor_name_snapshot text not null,
  category_id uuid references public.vendor_categories (id) on delete set null,
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text not null,
  buyer_company text not null,
  buyer_designation text not null,
  solution_required text not null,
  requirement text not null,
  budget text,
  timeline text,
  consent_given boolean not null check (consent_given),
  consent_at timestamptz not null default now(),
  status text not null default 'new' check (status in (
    'new', 'under_review', 'qualified', 'forwarded', 'in_progress', 'closed', 'rejected'
  )),
  assigned_to uuid references public.admin_users (id) on delete set null,
  forwarded_at timestamptz,
  forwarded_by uuid references public.admin_users (id) on delete set null,
  forwarded_to_email text,
  buyer_confirmation_sent boolean not null default false,
  admin_notification_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index vendor_inquiries_status_idx on public.vendor_inquiries (status, created_at desc);
create index vendor_inquiries_vendor_idx on public.vendor_inquiries (vendor_id);
create trigger vendor_inquiries_updated_at before update on public.vendor_inquiries
  for each row execute function public.set_updated_at();

create table public.inquiry_notes (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.vendor_inquiries (id) on delete cascade,
  author_id uuid references public.admin_users (id) on delete set null,
  author_name text,
  body text not null,
  created_at timestamptz not null default now()
);
create index inquiry_notes_inquiry_idx on public.inquiry_notes (inquiry_id, created_at);

-- Full audit trail of everything that happens to an inquiry.
create table public.inquiry_events (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.vendor_inquiries (id) on delete cascade,
  actor_id uuid references public.admin_users (id) on delete set null,
  actor_name text,
  event_type text not null,  -- created | status_changed | note_added | assigned | forwarded | forward_failed | email_sent | email_failed
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index inquiry_events_inquiry_idx on public.inquiry_events (inquiry_id, created_at);

-- -----------------------------------------------------------------------------
-- COMMUNITY applications, newsletter, contact / partnership messages
-- -----------------------------------------------------------------------------
create table public.community_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  company text not null,
  designation text not null,
  leadership_role text not null,
  linkedin_url text,
  city text,
  interests text[] not null default '{}',
  message text,
  status text not null default 'new' check (status in ('new', 'reviewing', 'approved', 'declined')),
  review_notes text,
  reviewed_by uuid references public.admin_users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index community_applications_status_idx on public.community_applications (status, created_at desc);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'subscribed' check (status in ('subscribed', 'unsubscribed')),
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger newsletter_subscribers_updated_at before update on public.newsletter_subscribers
  for each row execute function public.set_updated_at();

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'general' check (kind in ('general', 'partnership', 'sponsorship', 'media', 'advertising')),
  full_name text not null,
  email text not null,
  phone text,
  company text,
  designation text,
  subject text,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);
create index contact_messages_status_idx on public.contact_messages (status, created_at desc);

-- -----------------------------------------------------------------------------
-- Spam protection: simple database-backed rate limiter
-- -----------------------------------------------------------------------------
create table public.rate_limit_events (
  id bigserial primary key,
  key text not null,
  created_at timestamptz not null default now()
);
create index rate_limit_events_key_idx on public.rate_limit_events (key, created_at desc);

-- Returns true if the action is allowed, and records it. Only callable by the
-- server (service role).
create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  recent int;
begin
  -- opportunistic clean-up of old rows
  delete from public.rate_limit_events where created_at < now() - interval '1 day';

  select count(*) into recent from public.rate_limit_events
  where key = p_key and created_at > now() - make_interval(secs => p_window_seconds);

  if recent >= p_max then
    return false;
  end if;

  insert into public.rate_limit_events (key) values (p_key);
  return true;
end;
$$;
revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int) to service_role;

-- -----------------------------------------------------------------------------
-- Marketplace search (respects RLS; only approved vendors are returned)
-- -----------------------------------------------------------------------------
create or replace function public.search_vendors(
  p_query text default null,
  p_category_slug text default null,
  p_location text default null,
  p_sort text default 'alphabetical',
  p_limit int default 24,
  p_offset int default 0
)
returns table (vendor_id uuid, total_count bigint)
language sql stable security invoker set search_path = public as $$
  with q as (
    select
      nullif(trim(p_query), '') as term,
      nullif(trim(p_category_slug), '') as cat,
      nullif(trim(p_location), '') as loc
  ),
  pattern as (
    select
      case when term is null then null
           else '%' || replace(replace(replace(term, '\', '\\'), '%', '\%'), '_', '\_') || '%' end as pat,
      cat,
      case when loc is null then null
           else '%' || replace(replace(replace(loc, '\', '\\'), '%', '\%'), '_', '\_') || '%' end as locpat
    from q
  ),
  matched as (
    select v.id, v.name, v.created_at
    from public.vendors v, pattern p
    where v.status = 'approved'
      and (
        p.pat is null
        or v.name ilike p.pat
        or v.short_description ilike p.pat
        or v.about ilike p.pat
        or exists (
          select 1 from public.vendor_solutions s
          where s.vendor_id = v.id and (s.name ilike p.pat or s.description ilike p.pat)
        )
        or exists (
          select 1 from public.vendor_category_links l
          join public.vendor_categories c on c.id = l.category_id
          where l.vendor_id = v.id and c.name ilike p.pat
        )
      )
      and (
        p.cat is null
        or exists (
          select 1 from public.vendor_category_links l
          join public.vendor_categories c on c.id = l.category_id
          where l.vendor_id = v.id and c.slug = p.cat
        )
      )
      and (
        p.locpat is null
        or v.headquarters ilike p.locpat
        or v.city ilike p.locpat
        or v.country ilike p.locpat
      )
  )
  select m.id as vendor_id, count(*) over () as total_count
  from matched m
  order by
    case when p_sort = 'recent' then m.created_at end desc nulls last,
    lower(m.name) asc
  limit greatest(least(p_limit, 100), 1)
  offset greatest(p_offset, 0)
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.article_categories enable row level security;
alter table public.articles enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.vendor_categories enable row level security;
alter table public.vendors enable row level security;
alter table public.vendor_private enable row level security;
alter table public.vendor_category_links enable row level security;
alter table public.vendor_solutions enable row level security;
alter table public.vendor_submissions enable row level security;
alter table public.vendor_inquiries enable row level security;
alter table public.inquiry_notes enable row level security;
alter table public.inquiry_events enable row level security;
alter table public.community_applications enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.contact_messages enable row level security;
alter table public.rate_limit_events enable row level security;

-- Admin users: everyone signed in can see their own row; admins manage all.
create policy "admin_users: read own row" on public.admin_users
  for select to authenticated using (id = auth.uid());
create policy "admin_users: team can list team" on public.admin_users
  for select to authenticated using (public.has_admin_role(array['admin', 'editor', 'sales']));
create policy "admin_users: admins manage" on public.admin_users
  for all to authenticated
  using (public.has_admin_role(array['admin']))
  with check (public.has_admin_role(array['admin']));

-- Site settings: public read, admin write.
create policy "site_settings: public read" on public.site_settings
  for select to anon, authenticated using (true);
create policy "site_settings: admins write" on public.site_settings
  for all to authenticated
  using (public.has_admin_role(array['admin']))
  with check (public.has_admin_role(array['admin']));

-- Article categories: public read, editors write.
create policy "article_categories: public read" on public.article_categories
  for select to anon, authenticated using (true);
create policy "article_categories: editors write" on public.article_categories
  for all to authenticated
  using (public.has_admin_role(array['admin', 'editor']))
  with check (public.has_admin_role(array['admin', 'editor']));

-- Articles: public sees published only; editors see and edit everything.
create policy "articles: public read published" on public.articles
  for select to anon, authenticated
  using (status = 'published' and published_at is not null and published_at <= now());
create policy "articles: editors all" on public.articles
  for all to authenticated
  using (public.has_admin_role(array['admin', 'editor']))
  with check (public.has_admin_role(array['admin', 'editor']));

-- Events: public sees published only.
create policy "events: public read published" on public.events
  for select to anon, authenticated using (status = 'published');
create policy "events: editors all" on public.events
  for all to authenticated
  using (public.has_admin_role(array['admin', 'editor']))
  with check (public.has_admin_role(array['admin', 'editor']));

-- Event registrations: team only.
create policy "event_registrations: team all" on public.event_registrations
  for all to authenticated
  using (public.has_admin_role(array['admin', 'editor', 'sales']))
  with check (public.has_admin_role(array['admin', 'editor', 'sales']));

-- Vendor categories: public sees active.
create policy "vendor_categories: public read active" on public.vendor_categories
  for select to anon, authenticated using (is_active);
create policy "vendor_categories: sales all" on public.vendor_categories
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));

-- Vendors: public sees approved only.
create policy "vendors: public read approved" on public.vendors
  for select to anon, authenticated using (status = 'approved');
create policy "vendors: sales all" on public.vendors
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));

create policy "vendor_private: sales all" on public.vendor_private
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));

create policy "vendor_category_links: public read for approved" on public.vendor_category_links
  for select to anon, authenticated
  using (exists (select 1 from public.vendors v where v.id = vendor_id and v.status = 'approved'));
create policy "vendor_category_links: sales all" on public.vendor_category_links
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));

create policy "vendor_solutions: public read for approved" on public.vendor_solutions
  for select to anon, authenticated
  using (exists (select 1 from public.vendors v where v.id = vendor_id and v.status = 'approved'));
create policy "vendor_solutions: sales all" on public.vendor_solutions
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));

create policy "vendor_submissions: sales all" on public.vendor_submissions
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));

-- Leads: admin + sales only. No public access at all.
create policy "vendor_inquiries: sales all" on public.vendor_inquiries
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));
create policy "inquiry_notes: sales all" on public.inquiry_notes
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));
create policy "inquiry_events: sales all" on public.inquiry_events
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));

create policy "community_applications: sales all" on public.community_applications
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));

create policy "newsletter_subscribers: team all" on public.newsletter_subscribers
  for all to authenticated
  using (public.has_admin_role(array['admin', 'editor']))
  with check (public.has_admin_role(array['admin', 'editor']));

create policy "contact_messages: team all" on public.contact_messages
  for all to authenticated
  using (public.has_admin_role(array['admin', 'sales']))
  with check (public.has_admin_role(array['admin', 'sales']));

-- rate_limit_events: no policies => only the service role can touch it.

-- Belt and braces: the anon role gets no write privileges on any table.
revoke insert, update, delete, truncate on all tables in schema public from anon;

-- -----------------------------------------------------------------------------
-- Storage buckets
--   media        public  — article images, event banners, approved vendor logos
--   submissions  private — logos uploaded through "List Your Company"
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/avif']),
  ('submissions', 'submissions', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "media: team upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.has_admin_role(array['admin', 'editor', 'sales']));
create policy "media: team update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.has_admin_role(array['admin', 'editor', 'sales']));
create policy "media: team delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.has_admin_role(array['admin', 'editor', 'sales']));
create policy "submissions: sales read" on storage.objects
  for select to authenticated
  using (bucket_id = 'submissions' and public.has_admin_role(array['admin', 'sales']));
