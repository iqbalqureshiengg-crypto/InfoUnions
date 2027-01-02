# Members who change jobs, and members without an official email

An account belongs to a person. The official email only shows where they work now.

## Switch it on

**Before merging:** run `supabase/migrations/20261225000001_keep_members_through_job_changes.sql` in Supabase → SQL Editor, once. The last line of the result says *Done*. The version already live keeps working after it.

If the website goes live first, nothing breaks. The new features stay hidden, and Admin shows a red box until the file has been run.

## What members can do

Under **My account → Company & email**:

- **Add a personal email.** They can then sign in with either address. Password links go only to the personal one.
- **Change company with a new official email.** They get a link at the new address. When they open it, the company changes and the old address stops working. Points, badges, events and enquiries stay.
- **Change company without an official email.** They give their LinkedIn profile and the team decides. They need a confirmed personal email first.

People who can't share an official email join through **Use your personal email instead**, under the work email field on the sign-up page. They confirm a personal email, choose a password, and wait. They earn nothing until they are approved. If they confirm an official email while waiting, they are let in straight away.

## What the team does

Only administrators see this, in **Reviews & Disputes** and on each member's page. The addresses in `ADMIN_NOTIFICATION_EMAIL` get an email about each new request.

- **Requests to join** and **Changes of company.** Open the LinkedIn profile, compare name, role and company, then approve or decline with a note. If you decline, the person sees the note. A declined request to join can still be approved later.
- **May be a second account.** The newer account is flagged when it shares a phone number, LinkedIn profile or earlier email address with another. It can't redeem until you decide. Colleagues can share an office number, so look before you choose. If it is one person, keep one account: suspend the other, and use *Adjust points* on the one you keep if points should move. Write the reason in both.

- **They can't get into their account.** See the next section.

**Members** shows how each person was verified: *Official email*, *Manually approved*, or *Waiting for approval*. There are filters for each, for people with *No personal email*, and for people who were asked whether they moved and haven't answered.

## When someone leaves their company without a personal email

| | What happens |
| --- | --- |
| They remember the password | Nothing is lost. They sign in with the old email and password as usual, then change their email under **Company & email**. |
| They forgot the password, but can open the old inbox | "Forgot password" works as usual. |
| They forgot the password and lost the inbox | The team moves the account for them. |

To move an account, open the person in **Admin → Members** and use **They can't get into their account → Move to a new email**:

1. Make sure it is really them. Call the phone number on the account, not the number that contacted you. Whoever opens the link gets the account.
2. Enter their new personal or official email, and how you checked.
3. They get a link at the new address, which works once, for 48 hours. The old addresses get a warning.
4. When they choose a password, the account moves. Points, badges and history stay, and old devices are signed out.

The log on their page keeps your name and note. With a personal email, the old official address stays on the account as a name to sign in with, but password links no longer go there. It goes away when they update their company.

If they have already joined again with the new address, the form tells you. Ask them to delete that second account (My account → Privacy) and send the link again. Move any points it had with *Adjust points*.

**How members are asked for a personal email.** Everyone who joins with an official email must give one at sign-up (while *Only accept work email addresses* is on in Rules & Settings). They get a link at it after confirming the official address. Anyone without a confirmed one, including members from before January 2027, sees the question at the top of their account until they confirm it. To email those who haven't, open **Admin → Members**, choose the *No personal email* filter and press **Remind them by email**. Nobody gets it in their first 3 days, more than three times, or twice within 30 days. Nothing is sent unless you press the button.

## "Do you still work there?"

After 6 months (Rules & Settings, empty = never) members see the question in their account and get one email. The website checks who is due every few hours by itself. There is nothing to schedule. The count starts from the day they joined or last confirmed.

## Limits

- A member with no personal email whose old office inbox is still open can lose the account to whoever reads it. Use the *No personal email* filter to see who still needs one.
- Two accounts can't be joined into one. Keep one and delete or suspend the other.
- Logins that are also used for the team or vendor area can't change address here.

## For developers

- `members.email` is the login address. `approved_at` set means it is a personal address and the team approved the person.
- `member_emails` keeps who had which address and when. A successor who is given the same company address doesn't inherit anything.
- `src/lib/membership.ts` changes the Supabase login and then calls `members_apply_change`. If the second step fails, the login is put back.
- A link from the team (`requestEmailChange` with `staff`, read by `teamMove`) opens without signing in. Its hash is made differently from the ordinary confirm link, so one can never be used as the other.
- `src/instrumentation.ts` starts the company check. `sendPersonalEmailReminders` uses the activity log to remember who was asked, and runs only from the button. Don't start it with the server: pull request previews may run with the live settings. `members_claim_company_checks` marks people as it hands them out, so several servers never email twice.
- Tests: `supabase/tests/database/continuity.test.sql`.

## One way to join

Everyone joins through `/account/register`. The old form on the community page, whose entries are under **Admin → Community Applications**, was replaced in January 2027 because people filled it in and still had no login. Approving an old entry doesn't create a login. It gives you a personal link (`src/lib/application-invite.ts`) that opens the sign-up form with the person's own answers in it, for 14 days. They still give consent and confirm their email. The page shows who already has an account.

**When the confirmation email doesn't arrive.** The link in it works for 7 days (`src/lib/confirm-link.ts`), and people can ask for a new one after signing up, on the sign-in page or from "Forgot password". If a company's mail system holds our email back, open the person under **Admin → Members** and use **Send on WhatsApp**. Only do this when you know the number is theirs: nobody has then proved that the inbox belongs to them. The activity log records who sent the link that was used.
