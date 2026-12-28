@AGENTS.md

# InfoUnize — notes for Claude Code

- Read docs/ARCHITECTURE.md first. Brand rules: only #C61000, #111111, #FFFFFF, #F6F3EE (+ tints defined in src/app/globals.css and, for the homepage picture, scene.module.css). Never redesign the logo; use components in src/components/brand/Logo.tsx.
- Never fabricate vendors, ratings, reviews, statistics or news. Demo content lives only in src/lib/sample-data.ts and must stay `isSample: true`.
- Public writes: Server Actions in src/app/actions/public-forms.ts (validate → spam check → service client). Admin writes: src/app/admin/actions/* via `adminAction(module, …)` which enforces roles; the DB enforces RLS too.
- After changing the schema: add a new file in supabase/migrations/, then `npm run db:types`.
- Never claim an email was sent unless `sendEmail` returned ok.
- Checks before committing: `npm run typecheck && npm run lint && npm run build`.
- Consent: read docs/PRIVACY.md. All consent wording lives in src/lib/consent.ts and is saved with each answer; never preselect an answer or make marketing consent a condition of joining.
- Membership: read docs/MEMBERSHIP.md. A person can have several email addresses over time, so match events and enquiries with `member_owns_email()` or `member_registrations()` / `member_inquiries()`, never with `members.email`. Password links go to `securityAddress()`.
- Rewards: read docs/REWARDS.md. Points are only ever credited by the `rewards_*` database functions via `callRewards()`; never hardcode a points value, limit or rate.
- Name and domain: import `BRAND` from src/lib/brand.ts; don't type the name into new code. The brand was called InfoUnions until December 2026; the repository, some database values and the social media addresses still use that name.
- Homepage: read "Moving homepage" in docs/ARCHITECTURE.md. Don't add images or text that suggest past events or real customers.
