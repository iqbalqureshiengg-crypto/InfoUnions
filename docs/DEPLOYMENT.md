# Deployment & domain guide

We recommend **Vercel** (made by the creators of Next.js; free tier is enough to start).

## Hosting on Hostinger (current setup)

The live site runs on Hostinger as a Node.js **Web App** (Websites → Create site → "Push your code, we host it" → GitHub → InfoUnions, branch `main`, Node 22.x, framework preset Next.js).

- Add the same environment variables listed in step 2 below in the web app's **Environment variables** section. Variables starting with `NEXT_PUBLIC_` are baked in at build time, so **redeploy** after changing them.
- Every push to `main` redeploys automatically.
- The build uses Webpack (`next build --webpack`) because Hostinger's build servers block the loopback connections Turbopack needs.
- Domain: if the domain is registered at Hostinger, connect it from the web app's dashboard; Hostinger sets up DNS and HTTPS automatically. Then update `NEXT_PUBLIC_SITE_URL` and redeploy.

The Vercel instructions below remain valid as an alternative.

## 1. Put the code on GitHub

The project needs to be in a GitHub repository (private is fine). Vercel deploys automatically every time code is pushed.

## 2. Create the Vercel project

1. Sign in at <https://vercel.com> with GitHub.
2. **Add New → Project** → import the InfoUnions repository. Vercel detects Next.js automatically.
3. Before clicking Deploy, open **Environment Variables** and add every value from your `.env.local`:
   - `NEXT_PUBLIC_SITE_URL` (your final address, e.g. `https://www.infounions.com`)
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`
   - `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `ADMIN_NOTIFICATION_EMAIL`
   - `RATE_LIMIT_SALT`
   - Optional: `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` (see step 5)
4. Set **Function Region** (Settings → Functions) to **Mumbai (bom1)** to sit next to your Supabase database.
5. Click **Deploy**. You'll get a `*.vercel.app` address to test.

## 3. Connect your domain

1. In Vercel: **Project → Settings → Domains → Add** `infounions.com` and `www.infounions.com`.
2. Vercel shows the DNS records to add. At your domain registrar (GoDaddy, Namecheap, Hostinger, …) add:
   - `A` record for `@` → the IP Vercel shows (usually `76.76.21.21`)
   - `CNAME` record for `www` → `cname.vercel-dns.com`
3. Wait for Vercel to show **Valid Configuration** (minutes to a few hours). HTTPS is set up automatically.
4. Choose which address is primary (we suggest `www.infounions.com`, redirecting the other) and make sure `NEXT_PUBLIC_SITE_URL` matches it, then **Redeploy**.

## 4. Point Supabase at the live site

Supabase → **Authentication → URL Configuration**: set **Site URL** to your live address.

## 5. Tell Google about the site

Canonical links, the sitemap and robots.txt use `NEXT_PUBLIC_SITE_URL`. If it is empty, or still points at a temporary hosting address (`*.hostingersite.com`, `*.vercel.app`), the site uses `https://www.infounions.com` instead.

**Google Search Console**
1. <https://search.google.com/search-console> → **Add property** → **URL prefix** → `https://www.infounions.com`.
2. Choose **HTML tag**, copy the code inside `content="..."` and set it as `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` (pasting the whole `<meta>` tag also works). Redeploy, then click **Verify**.
3. **Sitemaps** → submit `sitemap.xml`.

**Google Analytics 4**
1. <https://analytics.google.com> → **Admin → Create → Property** → add a **Web** data stream for `https://www.infounions.com`.
2. Copy the **Measurement ID** (`G-XXXXXXXXXX`) into `NEXT_PUBLIC_GA_MEASUREMENT_ID` and redeploy. Analytics loads on public pages only (not the admin dashboard), and the Privacy Policy then mentions it automatically.

## Launch checklist

- [ ] Sample content removed (Admin → Website Settings)
- [ ] Contact details, social links and SEO filled in
- [ ] Resend domain verified and a test inquiry, forward and event registration emails received
- [ ] Privacy Policy and Terms reviewed by a legal adviser (they are templates)
- [ ] At least two administrators, each with their own login
- [ ] Supabase: public sign-ups disabled; consider the Pro plan for daily backups

## Moving from infounions.com to infounize.com

The code already uses the InfoUnize name. The address changes only when you set `NEXT_PUBLIC_SITE_URL`, so do these in order:

1. **Database:** run `supabase/migrations/20261228000001_rename_to_infounize.sql` in the Supabase SQL Editor. It changes the name in the texts saved in the database.
2. **Hosting:** connect `infounize.com` and `www.infounize.com` to the same web app and wait until both open over HTTPS. Keep `infounions.com` connected: it forwards to the new address, so old links and emails keep working.
3. **Supabase:** Authentication → URL Configuration: set the Site URL to `https://www.infounize.com`.
4. **Hosting:** set `NEXT_PUBLIC_SITE_URL=https://www.infounize.com` and redeploy. From now on `infounions.com` forwards to `infounize.com`. Browsers remember this, so only do it once step 2 works. Members and admins have to sign in again.
5. **Resend:** verify `infounize.com`, then change `EMAIL_FROM` to `InfoUnize <noreply@infounize.com>` and redeploy. Until then, keep the old address with the new name: `InfoUnize <noreply@infounions.com>`.
6. **Google:** add the new address in Search Console, submit the sitemap and use "Change of address" on the old property. Update the address in Analytics.
7. **Contact email and social links:** change them in Admin → Settings once the new ones exist. Keep renewing `infounions.com`.

## Changing the name or domain

1. **Code:** change `src/lib/brand.ts`. The logo, header, homepage, page titles, addresses and rewards name follow. Then search the code for the old name: legal pages, email templates, consent wording, default texts and some page descriptions still mention it in sentences.
2. **Logo files:** replace the files in `/public/brand` and `src/app/icon.svg` with approved ones.
3. **Database:** update the texts in Admin → Settings, and any article, event or vendor that uses the old name.
4. **Hosting:** connect the new domain, set `NEXT_PUBLIC_SITE_URL`, and keep the old domain redirecting to the new one.
5. **Supabase:** add the new address to the sign-in URLs. **Resend:** verify the new domain and change the sender address.
6. **Google:** add the new address in Search Console (use "Change of address") and in Analytics.
