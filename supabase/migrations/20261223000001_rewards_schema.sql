-- =============================================================================
-- Rewards programme — tables, security policies and starting configuration
-- -----------------------------------------------------------------------------
-- Purely additive: no existing table, column, policy or function is changed.
--
-- Security model:
--   * Points are only ever written by the rewards_* database functions (next
--     migration), which only the website's server may call.
--   * Members can read their own profile, wallet, ledger and badges. Nothing else.
--   * Vendors read their enquiries and meetings through the server, never directly.
--   * The ledger and the audit log can't be edited or deleted by anyone.
--   * The programme starts switched OFF, and so do redemptions.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Rules (every number the programme uses lives here, nowhere else)
-- -----------------------------------------------------------------------------
create table public.reward_settings (
  id boolean primary key default true check (id),            -- exactly one row
  programme_enabled boolean not null default false,
  redemptions_open boolean not null default false,
  leaderboard_enabled boolean not null default true,
  require_work_email boolean not null default true,
  redemption_threshold int not null default 10000 check (redemption_threshold > 0),
  enquiry_min_profile_percent int not null default 80 check (enquiry_min_profile_percent between 0 and 100),
  enquiry_duplicate_days int not null default 90 check (enquiry_duplicate_days >= 0),
  enquiry_review_days int not null default 7 check (enquiry_review_days > 0),
  meeting_repeat_days int not null default 30 check (meeting_repeat_days >= 0),
  search_repeat_hours int not null default 24 check (search_repeat_hours >= 0),
  search_min_seconds int not null default 8 check (search_min_seconds >= 0),
  virtual_min_minutes int not null default 30 check (virtual_min_minutes >= 0),
  expiry_months int check (expiry_months > 0),               -- null = points don't expire
  referral_requires_profile boolean not null default true,
  profile_fields text[] not null default '{full_name,phone,company,designation,leadership_role,industry,city,linkedin_url}'
    check (cardinality(profile_fields) > 0 and profile_fields <@ '{full_name,phone,company,designation,leadership_role,industry,city,linkedin_url}'::text[]),
  conversion_note text not null default 'Indicative only. The redemption value is subject to final approval and may change.',
  processing_note text not null default 'Processing times will be confirmed before redemptions open.',
  terms_markdown text,                                       -- null = built-in draft terms
  updated_at timestamptz not null default now()
);
create trigger reward_settings_updated_at before update on public.reward_settings
  for each row execute function public.set_updated_at();
insert into public.reward_settings default values;

create table public.reward_activities (
  key text primary key,
  label text not null,
  description text not null default '',
  points int not null check (points > 0),
  enabled boolean not null default true,
  daily_limit int check (daily_limit > 0),     -- rewarded times per member per day (India time)
  monthly_limit int check (monthly_limit > 0), -- rewarded times per member per month (India time)
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
create trigger reward_activities_updated_at before update on public.reward_activities
  for each row execute function public.set_updated_at();
insert into public.reward_activities (key, label, description, points, daily_limit, monthly_limit, sort_order) values
  ('event_physical_c_level',  'C-Level event (in person)',       'Attendance verified at the venue.', 2000, null, null, 10),
  ('event_physical_c1_level', 'C-1 Level event (in person)',     'Attendance verified at the venue.', 1500, null, null, 11),
  ('event_physical_manager',  'Manager-Level event (in person)', 'Attendance verified at the venue.', 1000, null, null, 12),
  ('event_virtual_c_level',   'C-Level event (virtual)',         'Minimum attendance time must be met.', 1000, null, null, 20),
  ('event_virtual_c1_level',  'C-1 Level event (virtual)',       'Minimum attendance time must be met.', 500, null, null, 21),
  ('event_virtual_manager',   'Manager-Level event (virtual)',   'Minimum attendance time must be met.', 250, null, null, 22),
  ('company_search',          'Company search',                  'Each new company or technology you look up in the marketplace.', 5, 10, null, 30),
  ('vendor_enquiry',          'Valid vendor enquiry',            'Credited after the vendor confirms the enquiry is genuine and relevant.', 500, null, 5, 40),
  ('vendor_meeting',          'Completed vendor meeting',        'Credited after you and the vendor both confirm the meeting took place.', 2000, null, null, 50),
  ('daily_quiz_win',          'Daily quiz winner',               'Credited when winners are announced.', 500, null, null, 60),
  ('profile_completion',      'Profile completion',              'Credited once, when every required profile field is filled in.', 100, null, null, 70),
  ('referral',                'Verified referral',               'Credited when the person you invited completes verification.', 500, null, null, 80);

create table public.redemption_options (
  key text primary key check (key in ('bank_transfer', 'gift_card', 'physical_gift')),
  label text not null,
  description text not null default '',
  enabled boolean not null default true,
  rupees_per_point numeric(10, 4) not null default 1 check (rupees_per_point >= 0), -- PLACEHOLDER until final approval
  rate_is_final boolean not null default false,  -- requests can't be approved until this is true
  min_points int not null default 0 check (min_points >= 0),
  points_step int not null default 1 check (points_step > 0),
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
create trigger redemption_options_updated_at before update on public.redemption_options
  for each row execute function public.set_updated_at();
insert into public.redemption_options (key, label, description, min_points, points_step, sort_order) values
  ('bank_transfer', 'Bank transfer', 'Paid to an Indian bank account in your own name.', 10000, 500, 1),
  ('gift_card', 'Gift card', 'A gift card from an available provider.', 10000, 500, 2),
  ('physical_gift', 'Gifts & merchandise', 'Choose an item from the current catalogue.', 0, 1, 3);

-- -----------------------------------------------------------------------------
-- People
-- -----------------------------------------------------------------------------
create table public.members (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  email_verified_at timestamptz,
  full_name text not null,
  phone text,
  company text,
  designation text,
  leadership_role text,
  industry text,
  city text,
  linkedin_url text,
  referral_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  -- named = name, designation and company shown · anonymous = rank and points only · hidden = not listed
  leaderboard_visibility text not null default 'anonymous' check (leaderboard_visibility in ('named', 'anonymous', 'hidden')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  signup_ip_hash text,
  terms_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index members_phone_idx on public.members (phone);
create trigger members_updated_at before update on public.members
  for each row execute function public.set_updated_at();

-- Vendor portal logins. One login belongs to one vendor.
create table public.vendor_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  email text not null check (email = lower(email)),
  full_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index vendor_users_vendor_idx on public.vendor_users (vendor_id);

-- -----------------------------------------------------------------------------
-- Sponsorship (no link to marketplace search, ranking or vendor profiles)
-- -----------------------------------------------------------------------------
create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  website text,
  contact_email text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.reward_campaigns (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid not null references public.sponsors (id) on delete restrict,
  name text not null,
  category text not null check (category in ('challenge', 'rewards', 'event')),
  description text,
  status text not null default 'draft' check (status in ('draft', 'active', 'ended')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  points_budget int check (points_budget >= 0),          -- null = no points funded by this sponsor
  rupee_budget numeric(12, 2) check (rupee_budget >= 0),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index reward_campaigns_sponsor_idx on public.reward_campaigns (sponsor_id);

create table public.gift_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_url text,
  campaign_id uuid references public.reward_campaigns (id) on delete set null, -- set = supplied by a sponsor
  points_cost int check (points_cost > 0),
  value_inr numeric(12, 2) check (value_inr >= 0),
  stock int not null default 0 check (stock >= 0),
  redeemable boolean not null default false,             -- false = quiz prize only
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not redeemable or points_cost is not null)
);
create trigger gift_items_updated_at before update on public.gift_items
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Points ledger and wallet
-- -----------------------------------------------------------------------------
create sequence public.reward_transaction_seq start 1001;
create table public.reward_transactions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default
    ('IP-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMM') || '-' || lpad(nextval('public.reward_transaction_seq')::text, 6, '0')),
  member_id uuid not null references public.members (id) on delete restrict,
  kind text not null check (kind in ('earn', 'adjustment', 'reversal', 'redemption', 'redemption_refund', 'expiry')),
  activity_key text references public.reward_activities (key),
  points int not null,
  description text not null,
  idempotency_key text not null unique,                  -- makes a second credit for the same thing impossible
  source_type text,
  source_id uuid,
  related_transaction_id uuid references public.reward_transactions (id),
  funding_source text not null default 'infounions' check (funding_source in ('infounions', 'sponsor')),
  campaign_id uuid references public.reward_campaigns (id) on delete restrict,
  activity_at timestamptz not null default now(),        -- when the activity happened (limits count on this)
  created_by uuid,                                       -- staff member, for manual entries
  created_at timestamptz not null default now(),
  check (case kind
    when 'earn' then points > 0 and activity_key is not null
    when 'redemption_refund' then points > 0
    when 'adjustment' then points <> 0
    else points < 0 end),
  check ((funding_source = 'sponsor') = (campaign_id is not null))
);
create index reward_transactions_member_idx on public.reward_transactions (member_id, created_at desc);
create index reward_transactions_limit_idx on public.reward_transactions (member_id, activity_key, activity_at) where kind = 'earn';
create index reward_transactions_created_idx on public.reward_transactions (created_at);
create index reward_transactions_related_idx on public.reward_transactions (related_transaction_id);
create index reward_transactions_campaign_idx on public.reward_transactions (campaign_id) where campaign_id is not null;

-- Totals kept in step with the ledger by a trigger. available = earned - deducted - redeemed - reversed - expired
create table public.member_wallets (
  member_id uuid primary key references public.members (id) on delete cascade,
  available int not null default 0,
  earned int not null default 0,
  deducted int not null default 0,
  redeemed int not null default 0,   -- includes points held for open requests
  reversed int not null default 0,
  expired int not null default 0,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Events and attendance
-- -----------------------------------------------------------------------------
create table public.event_reward_rules (
  event_id uuid primary key references public.events (id) on delete cascade,
  enabled boolean not null default false,
  audience_level text not null check (audience_level in ('c_level', 'c1_level', 'manager')),
  points_override int check (points_override > 0),       -- null = use the points in reward_activities
  min_minutes int check (min_minutes >= 0),              -- null = use the programme default
  requires_approval boolean not null default false,
  campaign_id uuid references public.reward_campaigns (id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger event_reward_rules_updated_at before update on public.event_reward_rules
  for each row execute function public.set_updated_at();

create table public.event_attendance (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.event_registrations (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  member_id uuid references public.members (id) on delete set null,
  mode text not null check (mode in ('physical', 'virtual')),
  method text not null check (method in ('qr', 'admin', 'import')),
  minutes_attended int check (minutes_attended >= 0),
  status text not null check (status in ('pending', 'verified', 'insufficient', 'rejected')),
  outcome text,
  transaction_id uuid references public.reward_transactions (id),
  recorded_by uuid,
  recorded_at timestamptz not null default now(),
  decided_by uuid,
  decided_at timestamptz
);
create index event_attendance_event_idx on public.event_attendance (event_id, status);
create index event_attendance_member_idx on public.event_attendance (member_id);

-- -----------------------------------------------------------------------------
-- Marketplace: searches, enquiries, meetings
-- -----------------------------------------------------------------------------
create table public.reward_search_events (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  term text not null,
  company_key text not null,
  outcome text not null,  -- rewarded | repeat | too_fast | no_results | daily_limit | …
  created_at timestamptz not null default now()
);
create index reward_search_events_member_idx on public.reward_search_events (member_id, created_at desc);
create index reward_search_events_repeat_idx on public.reward_search_events (member_id, company_key, created_at desc) where outcome = 'rewarded';

create table public.enquiry_rewards (
  inquiry_id uuid primary key references public.vendor_inquiries (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'validated', 'rejected', 'disputed')),
  eligible boolean not null,
  outcome text,               -- why it isn't eligible, or why no points were added
  released_at timestamptz,    -- when InfoUnions passed it to the vendor
  decided_by uuid,
  decided_at timestamptz,
  rejection_reason text,
  dispute_reason text,
  disputed_at timestamptz,
  resolved_by uuid,           -- staff decision (final)
  resolved_at timestamptz,
  resolution_note text,
  transaction_id uuid references public.reward_transactions (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'rejected' or rejection_reason is not null)
);
create index enquiry_rewards_member_idx on public.enquiry_rewards (member_id, vendor_id, created_at desc);
create index enquiry_rewards_vendor_idx on public.enquiry_rewards (vendor_id, status);
create index enquiry_rewards_status_idx on public.enquiry_rewards (status, released_at);
create trigger enquiry_rewards_updated_at before update on public.enquiry_rewards
  for each row execute function public.set_updated_at();

create sequence public.vendor_meeting_seq start 1001;
create table public.vendor_meetings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('MT-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMM') || '-' || lpad(nextval('public.vendor_meeting_seq')::text, 5, '0')),
  member_id uuid not null references public.members (id) on delete cascade,
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  topic text not null,
  agenda text,
  mode text not null check (mode in ('in_person', 'virtual')),
  preferred_times text,
  scheduled_at timestamptz,
  meeting_details text,
  -- "Completed - Awaiting Confirmation" is a scheduled meeting whose time has passed.
  status text not null default 'requested' check (status in
    ('requested', 'scheduled', 'confirmed_by_member', 'confirmed_by_vendor', 'verified', 'disputed', 'cancelled')),
  member_completed boolean,
  member_responded_at timestamptz,
  member_note text,
  vendor_completed boolean,
  vendor_responded_at timestamptz,
  vendor_note text,
  cancelled_by text check (cancelled_by in ('member', 'vendor', 'staff')),
  cancel_reason text,
  resolved_by uuid,
  resolved_at timestamptz,
  resolution_note text,
  outcome text,
  transaction_id uuid references public.reward_transactions (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index vendor_meetings_member_idx on public.vendor_meetings (member_id, created_at desc);
create index vendor_meetings_vendor_idx on public.vendor_meetings (vendor_id, created_at desc);
create index vendor_meetings_status_idx on public.vendor_meetings (status);
create trigger vendor_meetings_updated_at before update on public.vendor_meetings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Quizzes
-- -----------------------------------------------------------------------------
create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'daily' check (kind in ('daily', 'sponsored')),
  title text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'published', 'announced', 'cancelled')),
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  time_limit_seconds int check (time_limit_seconds between 30 and 7200),
  winner_count int not null default 1 check (winner_count between 1 and 100),
  min_score_percent int not null default 60 check (min_score_percent between 0 and 100),
  tie_breaker text not null default 'fastest' check (tie_breaker in ('fastest', 'earliest', 'random')),
  campaign_id uuid references public.reward_campaigns (id) on delete restrict,
  gift_item_id uuid references public.gift_items (id) on delete restrict,
  prize_details text,
  announced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (closes_at > opens_at),
  check (kind = 'daily' or campaign_id is not null),
  check (kind = 'sponsored' or gift_item_id is null)
);
create index quizzes_window_idx on public.quizzes (status, opens_at, closes_at);
create trigger quizzes_updated_at before update on public.quizzes
  for each row execute function public.set_updated_at();

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  position int not null,
  question text not null,
  options text[] not null check (cardinality(options) between 2 and 6),
  correct_index int not null check (correct_index >= 0),
  explanation text,
  unique (quiz_id, position),
  check (correct_index < cardinality(options))
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete restrict,
  member_id uuid not null references public.members (id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  answers jsonb,
  score int,
  total int,
  duration_ms int,
  timed_out boolean not null default false,
  unique (quiz_id, member_id)
);
create index quiz_attempts_member_idx on public.quiz_attempts (member_id);

create table public.quiz_winners (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete restrict,
  member_id uuid not null references public.members (id) on delete cascade,
  rank int not null,
  transaction_id uuid references public.reward_transactions (id),
  outcome text,
  created_at timestamptz not null default now(),
  unique (quiz_id, member_id),
  unique (quiz_id, rank)
);
create index quiz_winners_member_idx on public.quiz_winners (member_id);

-- -----------------------------------------------------------------------------
-- Referrals, badges
-- -----------------------------------------------------------------------------
create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.members (id) on delete cascade,
  referred_id uuid not null unique references public.members (id) on delete cascade, -- a person can be referred once
  status text not null default 'registered' check (status in ('registered', 'verified', 'flagged', 'rejected')),
  outcome text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_note text,
  verified_at timestamptz,
  transaction_id uuid references public.reward_transactions (id),
  created_at timestamptz not null default now(),
  check (referrer_id <> referred_id)
);
create index referrals_referrer_idx on public.referrals (referrer_id, created_at desc);

create table public.reward_badges (
  key text primary key,
  name text not null,
  description text not null,
  metric text not null check (metric in ('points_earned', 'events_attended', 'searches_rewarded', 'enquiries_validated',
    'meetings_verified', 'quizzes_taken', 'quizzes_won', 'referrals_verified')),
  threshold int not null check (threshold > 0),
  enabled boolean not null default true,
  sort_order int not null default 0
);
insert into public.reward_badges (key, name, description, metric, threshold, sort_order) values
  ('community_explorer', 'Community Explorer', 'Took the first steps in the community.', 'points_earned', 100, 1),
  ('event_enthusiast', 'Event Enthusiast', 'Attended three verified events.', 'events_attended', 3, 2),
  ('marketplace_explorer', 'Marketplace Explorer', 'Explored 50 technology companies and solutions.', 'searches_rewarded', 50, 3),
  ('networking_champion', 'Networking Champion', 'Completed three verified vendor meetings.', 'meetings_verified', 3, 4),
  ('quiz_master', 'Quiz Master', 'Won three quizzes.', 'quizzes_won', 3, 5),
  ('technology_insider', 'Technology Insider', 'Took part in 20 quizzes.', 'quizzes_taken', 20, 6),
  ('community_ambassador', 'Community Ambassador', 'Brought three verified professionals into the community.', 'referrals_verified', 3, 7);

create table public.member_badges (
  member_id uuid not null references public.members (id) on delete cascade,
  badge_key text not null references public.reward_badges (key) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (member_id, badge_key)
);

-- -----------------------------------------------------------------------------
-- Redemption and gifts
-- -----------------------------------------------------------------------------
create sequence public.redemption_request_seq start 1001;
create table public.redemption_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('RD-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMM') || '-' || lpad(nextval('public.redemption_request_seq')::text, 5, '0')),
  member_id uuid not null references public.members (id) on delete restrict,
  option_key text not null references public.redemption_options (key),
  points int not null check (points > 0),
  rupees_per_point numeric(10, 4) not null,   -- rate shown at the time; replaced by the final rate on approval
  rate_was_final boolean not null,
  value_inr numeric(12, 2) not null,
  gift_item_id uuid references public.gift_items (id) on delete restrict,
  status text not null default 'requested' check (status in
    ('requested', 'under_review', 'approved', 'processing', 'completed', 'rejected', 'cancelled')),
  member_note text,
  staff_note text,           -- internal
  rejection_reason text,     -- shown to the member
  gift_card_provider text,
  payout_reference text,     -- bank UTR or gift card order number, never the gift card code
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  check ((option_key = 'physical_gift') = (gift_item_id is not null))
);
create index redemption_requests_status_idx on public.redemption_requests (status, created_at);
create index redemption_requests_member_idx on public.redemption_requests (member_id, created_at desc);
create trigger redemption_requests_updated_at before update on public.redemption_requests
  for each row execute function public.set_updated_at();

-- Encrypted by the website before saving; removed when the request is closed. No policy = server only.
create table public.redemption_payout_details (
  redemption_id uuid primary key references public.redemption_requests (id) on delete cascade,
  ciphertext text not null,
  account_last4 text not null,
  created_at timestamptz not null default now()
);

create table public.gift_fulfilments (
  id uuid primary key default gen_random_uuid(),
  gift_item_id uuid not null references public.gift_items (id) on delete restrict,
  member_id uuid not null references public.members (id) on delete restrict,
  redemption_id uuid unique references public.redemption_requests (id) on delete restrict,
  quiz_winner_id uuid unique references public.quiz_winners (id) on delete restrict,
  status text not null default 'awaiting_details' check (status in ('awaiting_details', 'ready', 'dispatched', 'delivered', 'cancelled')),
  recipient_name text,
  phone text,
  address text,
  courier text,
  tracking_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((redemption_id is null) <> (quiz_winner_id is null))
);
create index gift_fulfilments_status_idx on public.gift_fulfilments (status, created_at);
create trigger gift_fulfilments_updated_at before update on public.gift_fulfilments
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Control: suspicious activity and audit log
-- -----------------------------------------------------------------------------
create table public.reward_flags (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  kind text not null,
  details jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open', 'cleared', 'confirmed')),
  review_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
-- One open flag of each kind per member, so a burst of activity doesn't flood the queue.
create unique index reward_flags_open_idx on public.reward_flags (member_id, kind) where status = 'open';

create table public.reward_audit_logs (
  id bigserial primary key,
  actor_id uuid,
  actor_type text not null check (actor_type in ('staff', 'vendor', 'member', 'system')),
  action text not null,
  entity_type text not null,
  entity_id text,
  member_id uuid,
  reason text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index reward_audit_logs_created_idx on public.reward_audit_logs (created_at desc);
create index reward_audit_logs_member_idx on public.reward_audit_logs (member_id, created_at desc);

-- =============================================================================
-- Row Level Security
-- =============================================================================
do $$
declare
  t text;
  staff_all constant text[] := array['admin', 'editor', 'sales'];
begin
  foreach t in array array[
    'reward_settings', 'reward_activities', 'redemption_options', 'members', 'vendor_users', 'sponsors', 'reward_campaigns',
    'gift_items', 'reward_transactions', 'member_wallets', 'event_reward_rules', 'event_attendance', 'reward_search_events',
    'enquiry_rewards', 'vendor_meetings', 'quizzes', 'quiz_questions', 'quiz_attempts', 'quiz_winners', 'referrals',
    'reward_badges', 'member_badges', 'redemption_requests', 'redemption_payout_details', 'gift_fulfilments',
    'reward_flags', 'reward_audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    -- Start from nothing: signed-in members share the "authenticated" role with staff.
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;

  -- Public rules (shown on the programme page).
  foreach t in array array['reward_settings', 'reward_activities', 'redemption_options', 'reward_badges'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant update on public.%I to authenticated', t);
    execute format('create policy "%s: public read" on public.%I for select to anon, authenticated using (true)', t, t);
    execute format('create policy "%s: admins update" on public.%I for update to authenticated
      using (public.has_admin_role(array[''admin''])) with check (public.has_admin_role(array[''admin'']))', t, t);
  end loop;

  -- Set-up tables staff edit directly.
  foreach t in array array['sponsors', 'reward_campaigns', 'gift_items'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "%s: team read" on public.%I for select to authenticated using (public.has_admin_role(%L))', t, t, staff_all);
    execute format('create policy "%s: admins write" on public.%I for all to authenticated
      using (public.has_admin_role(array[''admin''])) with check (public.has_admin_role(array[''admin'']))', t, t);
  end loop;
  foreach t in array array['event_reward_rules', 'quizzes', 'quiz_questions'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "%s: editors all" on public.%I for all to authenticated
      using (public.has_admin_role(array[''admin'', ''editor''])) with check (public.has_admin_role(array[''admin'', ''editor'']))', t, t);
  end loop;
  execute 'create policy "event_reward_rules: team read" on public.event_reward_rules for select to authenticated
    using (public.has_admin_role(array[''admin'', ''editor'', ''sales'']))';

  -- Read-only for staff: these change only through the rewards_* functions.
  foreach t in array array['quiz_attempts', 'quiz_winners'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "%s: editors read" on public.%I for select to authenticated using (public.has_admin_role(array[''admin'', ''editor'']))', t, t);
  end loop;
  foreach t in array array['enquiry_rewards', 'vendor_meetings', 'vendor_users'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "%s: sales read" on public.%I for select to authenticated using (public.has_admin_role(array[''admin'', ''sales'']))', t, t);
  end loop;
  foreach t in array array['members', 'event_attendance'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "%s: team read" on public.%I for select to authenticated using (public.has_admin_role(%L))', t, t, staff_all);
  end loop;
  foreach t in array array['member_wallets', 'reward_transactions', 'member_badges', 'reward_search_events', 'referrals',
    'redemption_requests', 'gift_fulfilments', 'reward_flags', 'reward_audit_logs'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "%s: admins read" on public.%I for select to authenticated using (public.has_admin_role(array[''admin'']))', t, t);
  end loop;
end;
$$;

-- Members: their own rows only, read-only.
create policy "members: read own" on public.members for select to authenticated using (id = auth.uid());
create policy "member_wallets: read own" on public.member_wallets for select to authenticated using (member_id = auth.uid());
create policy "reward_transactions: read own" on public.reward_transactions for select to authenticated using (member_id = auth.uid());
create policy "member_badges: read own" on public.member_badges for select to authenticated using (member_id = auth.uid());

revoke all on sequence public.reward_transaction_seq, public.vendor_meeting_seq, public.redemption_request_seq, public.reward_audit_logs_id_seq from anon, authenticated;
