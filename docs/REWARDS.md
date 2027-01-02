# InfoUnize Rewards

How the rewards programme works, how to switch it on, and how to run it.

## 1. Switch it on

Do these in order. Until step 5 visitors see no change on the website.

1. **Run two database files** in Supabase → SQL Editor, in this order:
   `supabase/migrations/20261223000001_rewards_schema.sql`, then `supabase/migrations/20261223000002_rewards_functions.sql`.
   They only add new tables and functions. Run each file once.
2. **Set up email (Resend)**, see SETUP.md. Members confirm their address by email, so nobody can create an account without it.
   The link that confirms a new account works for 7 days. Password reset and vendor invitation links work for as long as Supabase allows (Authentication → Email → "Email OTP expiration", one hour by default).
3. **Add a secret on the server** if you want to offer bank transfers. Create it with `openssl rand -hex 32` and save it as `REWARDS_ENCRYPTION_KEY` in Hostinger. Keep a safe copy: bank details saved with one key can't be opened with another. Without it, bank transfer isn't offered.
4. **Check the rules** in Admin → Rules & Settings, and set up events and quizzes.
5. Tick **Programme is on**. Links to the programme appear in the header, mobile menu and footer.
6. Leave **Redemptions are open** off until the open decisions below are settled.

Keep "Allow new users to sign up" switched **off** in Supabase. Accounts are created by the website's own server.

## 2. Decisions that need a professional

The website doesn't decide these. Please get advice before opening redemptions:

- the final value of a point (₹1 is only a placeholder; requests can't be approved until you mark a rate as final)
- whether cash-equivalent redemption is allowed, and under which Indian rules
- tax on gifts, prizes and rewards, including any deduction at source
- how to account for points that members haven't redeemed
- the programme terms (`/rewards/terms` shows a draft, marked as a draft)
- expiry, processing times, and notice if the programme changes or ends
- data protection (DPDP Act, 2023), including how long to keep rewards records (see PRIVACY.md)

## 3. Who can do what

| Role | Access |
|---|---|
| Administrator | Everything |
| Editor | Quizzes, event reward rules, attendance |
| Sales | Enquiry and meeting disputes, vendor portal invitations, attendance |

Nobody can change their own points, approve their own attendance, or process their own redemption. Team members can't win quizzes.

## 4. Running it

**Events.** Events → Registrations → *Rewards for this event*: switch points on and choose who the event is for.
In person, the member opens My events and shows their QR code. Scan it with a phone camera, sign in, and press **Confirm attendance**. Changing a registration to "attended" does the same.
Online, paste the email and minutes columns from your webinar tool.

**Enquiries.** A member who is signed in sends the usual enquiry. You review it as before. Forwarding it, or pressing **Release to vendor portal**, lets the vendor mark it valid or not valid with a reason. The member can dispute a rejection. You decide in **Reviews & Disputes**, and also when a vendor hasn't answered in time.

**Meetings.** A member requests a meeting, the vendor sets a time, and afterwards each side confirms separately. Points are added only when both say yes. If they disagree, you decide.

**Vendor logins.** Vendors → open an approved vendor → *Vendor portal access* → send an invitation. Only vendors with a login can be asked for meetings.

**Vendor plans.** A vendor on the Free plan sees only the industry and company size behind an enquiry or meeting request. They can't arrange meetings or judge enquiries, so an enquiry waits for you in **Reviews & Disputes** once the answer time has passed. Premium opens both.

**Quizzes.** Create a draft, add questions (put `*` before the correct answer), publish, and after it closes press **Announce winners**. A sponsored quiz needs a sponsor and campaign first, and gives a gift, never points. While a quiz is open, visitors see a card about it in the corner of the website (from `/api/quiz/live`); the homepage shows a small button that opens it. Members who have taken it don't.

**Redemptions.** Requested → Under review → Approved → Processing → Completed. Rejecting returns the points. Bank details can be opened only on the request page, and each view is logged. They are deleted when the request closes. Never type a gift card code into the website.

**Unusual activity.** Look-alike referrals, automated searches and copied enquiries go to **Reviews & Disputes**. A member with an open flag can't redeem until someone decides.

**Same person, two accounts.** See MEMBERSHIP.md.

**Expiry.** Off by default. If you set a period, run *Expire old points* from Rules & Settings. It doesn't run on its own.

**Deleted accounts.** A member can delete their own account. Unapproved requests are cancelled and unused points are given up; the ledger keeps the entries without a name. An approved request has to be completed or rejected first. See PRIVACY.md.

**Reports.** Overview & Reports shows points issued, redeemed and outstanding, activity, sponsors and funding, and exports CSV files that open in Excel.

## 5. Changing the name

- Company name: `BRAND.name` in `src/lib/constants.ts`. The programme name follows it.
- Programme and currency names: `REWARDS` in `src/lib/rewards/config.ts`. Keep `currency` and its two-part `wordmark` the same. The coin and name style are in `src/components/rewards/InfoPoints.tsx`; the coin uses the logo symbol, so it follows a logo change.
- Older pages, emails, legal text and the logo contain the company name separately. Search the code for the current name when you rebrand.

## 6. For developers

- All points logic is in `rewards_*` database functions (second migration). They run only for the server's secret key and are called through `callRewards()` in `src/lib/rewards/server.ts`. Nothing in the browser or in a member's login can call them.
- `reward_transactions` is an append-only ledger. Each credit has a unique `idempotency_key`, so the same activity can't pay twice. `member_wallets` is kept in step by a trigger, and `rewards_reconcile()` lists any mismatch (shown as a warning on the Overview page).
- Limits count days and months in India time, inside a lock on the member's wallet.
- The website keeps working when the migrations haven't been run: `getRewardsConfig()` returns null.
- Every rule lives in `reward_settings`, `reward_activities`, `redemption_options`, `event_reward_rules`, `quizzes` and `reward_badges`. Don't put points values in code.
- Sponsorship data is never read by marketplace search or ranking.
- Tests: `npx supabase start`, `npx supabase db reset`, `npx supabase test db`.
