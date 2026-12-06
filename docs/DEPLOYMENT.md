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

1. <https://search.google.com/search-console> → add your domain → verify via DNS.
2. Submit the sitemap: `https://www.infounions.com/sitemap.xml`.

## Launch checklist

- [ ] Sample content removed (Admin → Website Settings)
- [ ] Contact details, social links and SEO filled in
- [ ] Resend domain verified and a test inquiry, forward and event registration emails received
- [ ] Privacy Policy and Terms reviewed by a legal adviser (they are templates)
- [ ] At least two administrators, each with their own login
- [ ] Supabase: public sign-ups disabled; consider the Pro plan for daily backups
