# Setup guide

This guide connects the website to its database (Supabase) and email service (Resend). No coding is needed — you copy values into a settings file. Allow about 30 minutes.

> **What is a "secret key"?** Some values below are passwords for your services. Keep them private: never paste them in emails, chats or screenshots, and never commit them to GitHub. The file `.env.local` is already excluded from Git.

---

## 1. Create the Supabase project (database, logins, image storage)

1. Go to <https://supabase.com>, sign up, and click **New project**.
2. Name it `infounions`, choose a strong database password (save it in a password manager), and pick the region **Mumbai (ap-south-1)** for the fastest speed in India.
3. Wait until the project is ready.

### Create the database tables

The database structure lives in `supabase/migrations/`. Apply it in **one** of these ways:

**Option A — Supabase dashboard (simplest)**
1. In Supabase, open **SQL Editor → New query**.
2. Open `supabase/migrations/20261206000001_initial_schema.sql`, copy everything, paste it, click **Run**.
3. Do the same with `supabase/migrations/20261206000002_reference_data.sql`.
4. For the rewards programme, run the two `20261223…_rewards_…sql` files as well, in order. See [REWARDS.md](REWARDS.md).
5. *(Optional)* To preview the site with labelled sample content, also run `supabase/seed.sql`. You can delete all of it later with one click in the admin dashboard.

**Option B — Supabase CLI**
```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

### Copy your keys

In Supabase open **Project Settings → API Keys** and copy into `.env.local` (and later into Vercel):

| Supabase shows | Put it in |
|---|---|
| Project URL (Project Settings → Data API) | `NEXT_PUBLIC_SUPABASE_URL` |
| Publishable key (`sb_publishable_…`), or legacy **anon** key | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| Secret key (`sb_secret_…`), or legacy **service_role** key | `SUPABASE_SECRET_KEY` — **keep private** |

### Auth settings

In **Authentication → Sign In / Providers** keep **Email** enabled and turn **off** "Allow new users to sign up". Team logins are created only by administrators, and member accounts by the website itself.

## 2. Create your first administrator

```bash
npm run create-admin -- you@yourcompany.com "Your Name" "a-long-unique-password"
```

Then sign in at `/admin/login`. Add more team members from **Admin → Team & Roles**.

| Role | Can access |
|---|---|
| Administrator | Everything, including website settings and team |
| Editor | News, events, registrations, newsletter |
| Sales / Marketplace | Vendors, applications, inquiries (leads), community, messages |

## 3. Set up email (Resend)

Emails sent by the site: buyer inquiry confirmation, admin new-inquiry alert, vendor inquiry forwarding, vendor application confirmation, vendor approval, event registration confirmation, and admin alerts.

1. Sign up at <https://resend.com>.
2. **Domains → Add domain** → enter your domain (e.g. `infounions.com`) and add the DNS records Resend shows at your domain provider. Wait until it shows **Verified**.
3. **API Keys → Create API key** (permission: Sending access).
4. Fill in `.env.local`:

```
RESEND_API_KEY=re_...
EMAIL_FROM=InfoUnions <noreply@infounions.com>
EMAIL_REPLY_TO=hello@infounions.com
ADMIN_NOTIFICATION_EMAIL=you@infounions.com,leads@infounions.com
```

**Until email is configured the site never pretends to send email:** forms still save, the success screens say no confirmation email was sent, the admin dashboard shows a "Setup incomplete" banner, and **Forward Inquiry to Vendor is disabled** (forwarding only counts as done if the email really went out).

## 4. Other settings

```
NEXT_PUBLIC_SITE_URL=https://www.infounions.com   # your live address, no trailing slash
RATE_LIMIT_SALT=<any long random text>            # e.g. from https://1password.com/password-generator
REWARDS_ENCRYPTION_KEY=                            # optional, 64 characters from `openssl rand -hex 32`, needed for bank transfers in Rewards
NEXT_PUBLIC_GA_MEASUREMENT_ID=                     # optional, Google Analytics 4 ID like G-XXXXXXXXXX
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=              # optional, Search Console "HTML tag" code
```

## 5. Check everything

1. `npm run dev` and open <http://localhost:3000>. The red "Preview mode" bar should be gone.
2. Send yourself a test inquiry from a marketplace vendor (use a company email address — personal addresses like Gmail are intentionally rejected for B2B inquiries).
3. In **Admin → Vendor Inquiries**, open it, add a note, change the status, and try **Forward Inquiry to Vendor** on a vendor whose business email is yours.
4. Before launch: **Admin → Website Settings → Remove sample content**, and fill in contact details, social links and SEO.

## Working on Supabase locally (optional, for developers)

Requires Docker.
```bash
npx supabase start          # local database + auth + storage
npx supabase db reset       # applies migrations and seed.sql
npm run db:types            # regenerate TypeScript types after schema changes
```
