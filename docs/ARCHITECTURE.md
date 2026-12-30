# Architecture

## Folder structure

```
src/
  app/
    (site)/            Public website pages (home, news, events, marketplace, community, about, contact, partner, legal)
    (auth)/            Sign-in, registration and password pages for members and vendors
    (portal)/          Member account (/account) and vendor portal (/vendor-portal)
    admin/             Admin dashboard: login + (dash)/ protected pages + actions/ (server-side admin operations)
    actions/           Server Actions for public forms (inquiry, registration, vendor application, community, newsletter, contact)
    api/admin/         CSV exports (inquiries, registrations, newsletter) — admin only
    sitemap.ts robots.ts icon.svg
  components/
    brand/             Official logo components (from /public/brand originals)
    ui/                Buttons, layout, badges, images, pagination, empty states
    layout/            Header, footer, social icons, legal page shell
    forms/             FormKit (shared form system) + every public form
    home/scene/        The moving homepage (see "Moving homepage" below)
    news/ events/ marketplace/ admin/   Feature components
  lib/
    data/              Public data loading (falls back to sample content when the DB isn't connected)
    admin/             Admin helpers (auth wrapper, uploads, lead queries)
    email/             Resend sender + branded email templates
    rewards/           Rewards programme: names, configuration, terms, encryption, database calls (see REWARDS.md)
    supabase/          Database clients (public / signed-in user / server-only service role) + generated types
    auth.ts            Admin authentication & role checks
    security.ts        Spam protection (honeypot, timing, rate limit)
    validation.ts      All form validation rules (zod)
    brand.ts           Name, tagline and web address in one place
    constants.ts       Navigation, event types, inquiry statuses, roles & permissions
    reference-data.ts  Default categories & settings     sample-data.ts  Labelled demo content
  proxy.ts             Keeps sessions fresh; blocks /admin, /account and /vendor-portal for signed-out visitors
supabase/migrations/   Database schema, security policies, storage buckets, reference data
supabase/seed.sql      Optional sample content (generated)
scripts/               create-admin, generate-seed
```

## Key decisions (plain language)

- **Server-rendered pages with caching.** Public pages are built on the server and cached for 5 minutes, and refreshed instantly whenever someone edits content in the admin dashboard. Fast for visitors, good for Google.
- **Classic caching mode.** Next.js 16 offers a newer "Cache Components" mode; we use the stable mode (`cacheComponents: false`) because it is simpler to maintain. Switching later is a contained change.
- **All writes go through the server.** Visitors' browsers never talk to the database directly for writing. Forms post to Server Actions which validate, spam-check, rate-limit, then save.
- **Content is editable.** Articles, events, vendors, categories, homepage text, About mission/vision, contact details, social links and SEO are all managed in the admin dashboard.

## Moving homepage

- The homepage is ordinary HTML that Google and screen readers can read. `components/home/scene/` draws the moving picture behind it with three.js, which is only downloaded on the homepage, after the page has appeared.
- `HomeScene.tsx` is the page, `stage.ts` links scrolling to the picture, `particles.ts` draws the points of light, `wall.ts` the marketplace wall and `person.ts` the person. Pictures are in `/public/scene`. The person is computer-generated from public-domain (CC0) MakeHuman data. No real person, event or customer is shown.
- In the InfoPoints part the points of light land on the real `MemberCardVisual`, found by its `data-member-card` attribute. If that card's layout changes, update `card()` in `particles.ts` to match.
- Events, articles, categories, points and the main text all come from the database. The headline and texts are edited in Admin → Settings.
- Without 3D support the page shows a still picture. Visitors who ask their device for less motion get a calmer version, and everyone can pause it.
- three.js stays on 0.137, the first version without CVE-2022-0177. Much newer versions (0.152 onwards) calculate light and colour differently, so upgrading further means adjusting the look by eye.
- `overrides` in package.json moves `postal-mime` (used by `resend` only to read incoming email, which this site does not do) to a patched version. Remove it once `resend` itself asks for 4.2.1 or newer.

## Security model

| Layer | Protection |
|---|---|
| Database (Row Level Security) | Visitors can only read published articles/events, approved vendors, active categories and settings. Leads, registrations, applications, subscribers, messages and vendor private emails are readable only by signed-in team members with the right role. Visitors have no insert/update/delete rights at all. |
| Server | Every admin page, action and export re-checks the user's role (`src/lib/auth.ts`). Public forms are validated with zod. |
| Rewards | Points are calculated only in database functions that the browser and signed-in members can't call. The points ledger and activity log can't be edited. Bank details are encrypted, and each view is logged. |
| Membership | Changing an address needs the password and a link sent to the new address. Password links go to the personal address when there is one, so a former employer's mailbox can't open the account. See MEMBERSHIP.md. |
| Consent | Every form saves the exact wording agreed to in `consent_records`, which can't be edited. See PRIVACY.md. |
| Secrets | The Supabase secret key is only used in server-only files (`import "server-only"` makes accidental use in the browser a build error). |
| Spam | Hidden honeypot field, minimum fill time, per-visitor rate limits stored in the database (IP addresses are hashed). |
| Files | Uploads limited to PNG/JPG/WebP(/AVIF) by type and file signature, size-capped; SVG uploads refused. Vendor-application logos go to a private bucket until approved. |
| Content | Markdown is rendered without raw HTML, so pasted scripts never run. CSV exports are protected against spreadsheet formula injection. |
| Headers | HSTS, X-Frame-Options DENY, nosniff, strict referrer policy; admin pages are `no-store` and `noindex`. |

## Vendor inquiry workflow

1. Buyer clicks **Send Business Inquiry** on a vendor profile → form (validated, consent required, work email required).
2. Saved to `vendor_inquiries` with a unique reference like `IU-2612-01001`, linked to the vendor and (where it can be matched) a marketplace category. An audit event is recorded.
3. Buyer confirmation + admin notification emails are sent **if** Resend is configured; the result is stored and shown honestly.
4. Admin reviews in **Vendor Inquiries / Leads**: search, filter, status (New → Under Review → Qualified → Forwarded to Vendor → In Progress → Closed / Rejected), notes, assignment, CSV export.
5. **Forward Inquiry to Vendor** emails the buyer's details to the vendor's private business email. Only if the email is accepted does the status change to "Forwarded to Vendor", with time, sender and recipient recorded in the history.

## Vendor plans (Free and Premium)

- `vendor_plans` holds the plan. Nobody can read it except the admin and sales roles. `src/lib/vendor-plan.ts` is the only place that decides what a plan means in the app, and anything unknown counts as Free.
- `vendor_meetings.contact_shared_at` and `vendor_inquiries.contact_shared_at` say when a person's details went to the vendor. While it is empty the vendor pages and emails get only the industry and company size. The details are removed on the server, never hidden with styling.
- `vendor_set_plan()` switches the plan and opens requests that are still waiting. `rewards_schedule_meeting()` refuses to arrange a meeting whose details aren't shared.
- Members offer two or three exact times with a request (`src/lib/meeting-times.ts`), kept in `vendor_meetings.preferred_times`. The vendor confirms one, or sets another if none works.
- `src/lib/waiting-meetings.ts` sends the email after a week without a date. `src/instrumentation.ts` runs it every six hours, and `rewards_claim_waiting_meetings()` marks each request, so nobody is emailed twice.
- `/api/vendor-view` counts profile visits in `vendor_profile_views`: one row per visitor per day, with a code that changes daily. No function or page tells a vendor who looked, on any plan.

## Data model

`admin_users`, `site_settings`, `article_categories`, `articles`, `events`, `event_registrations`, `vendor_categories`, `vendors`, `vendor_private`, `vendor_category_links`, `vendor_solutions`, `vendor_submissions`, `vendor_inquiries`, `inquiry_notes`, `inquiry_events`, `community_applications`, `newsletter_subscribers`, `contact_messages`, `job_openings`, `job_applications`, `rate_limit_events`. Rewards: `reward_settings`, `reward_activities`, `redemption_options`, `members`, `vendor_users`, `member_wallets`, `reward_transactions`, `event_reward_rules`, `event_attendance`, `reward_search_events`, `enquiry_rewards`, `vendor_meetings`, `quizzes`, `quiz_questions`, `quiz_attempts`, `quiz_winners`, `referrals`, `reward_badges`, `member_badges`, `redemption_requests`, `redemption_payout_details`, `gift_items`, `gift_fulfilments`, `sponsors`, `reward_campaigns`, `reward_flags`, `reward_audit_logs`. Membership: `member_emails`, `member_change_requests`. Vendor plans: `vendor_plans`, `vendor_profile_views`. Privacy: `consent_records`. Users/logins live in Supabase Auth (`auth.users`).

## Future roadmap — how the architecture supports it (not built yet)

- **Phase 2 – Marketplace intelligence:** add `vendor_reviews` (linked to verified buyers from `vendor_inquiries`), `is_verified` on vendors, comparison pages reading `vendor_solutions`. The UI already shows "Not yet rated" where ratings will go.
- **Phase 3 – AI discovery:** enable `pgvector` in Supabase, store embeddings of vendor profiles/solutions, and swap `search_vendors` for a hybrid keyword + semantic search. Inquiry text can feed requirement-to-vendor matching.
- **Phase 4 – Community expansion:** member accounts now exist (`members`); approval could flow from `community_applications`.
- **Phase 5 – Monetisation:** vendor plans exist (`vendor_plans`, switched by the team); add online payment, `featured_until`, sponsored flags on articles/events, and lead packages built on the existing lead statuses and forwarding history.
