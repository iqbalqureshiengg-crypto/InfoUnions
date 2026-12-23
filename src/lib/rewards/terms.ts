import { AUDIENCE_LEVELS, points, REWARDS, type RewardActivity } from "./config";
import type { RewardsConfig } from "./server";

/**
 * Draft programme terms, filled in from the current settings so the numbers can
 * never disagree with the rules. Text saved in Admin → Rewards → Settings
 * replaces all of this. Legal, tax and payment questions are left open on purpose.
 */
export function draftTerms({ settings: s, activities, options }: RewardsConfig) {
  const get = (key: string) => activities.find((a) => a.key === key && a.enabled);
  const pts = (key: string) => (get(key) ? points(get(key)!.points) : "not offered");
  const limit = (a: RewardActivity | undefined) => (a?.daily_limit ? `, up to ${a.daily_limit} a day` : a?.monthly_limit ? `, up to ${a.monthly_limit} a month` : "");
  const line = (key: string, text: string) => (get(key) ? `- **${get(key)!.label}:** ${pts(key)} points${limit(get(key))}. ${text}` : "");
  const offered = options.filter((o) => o.enabled).map((o) => o.label.toLowerCase());

  return `## About the programme

${REWARDS.programme} recognises IT and cybersecurity professionals for taking part in the community. ${REWARDS.currency} ("points") are awarded for the activities below. Points are never awarded for buying anything or for closing a deal, and they are not money, a deposit or a payment instrument.

## Who can take part

- Membership is free and open to working IT and cybersecurity professionals.${s.require_work_email ? " A work email address is required. If you can't share one, you can ask our team to confirm your role from your LinkedIn profile, and you earn points once you're approved." : ""}
- One account per person. Your details must be true and your own.
- The account is yours, not your employer's. When you change jobs, update your company and keep your points. Please don't open a second account.
- **Your employer's rules come first.** Many organisations limit gifts and rewards from outside parties. Before you accept or redeem a reward, check that your employer's gift, ethics and conflict-of-interest policies allow it. Public-sector employees should take particular care.

## How points are earned

### Events

| Event for | In person | Virtual |
| --- | --- | --- |
${AUDIENCE_LEVELS.map((l) => `| ${l.label} | ${pts(`event_physical_${l.value}`)} | ${pts(`event_virtual_${l.value}`)} |`).join("\n")}

Points follow verified attendance, not registration. Virtual events have a minimum attendance time, ${s.virtual_min_minutes} minutes unless the event says otherwise. An event may set its own points, shown on the event.

### Other activities

${[
    line("company_search", `Searches must be made while signed in and return results. The same company counts once every ${s.search_repeat_hours} hours.`),
    line("vendor_enquiry", `The vendor must confirm the enquiry is genuine and relevant. Another enquiry to the same vendor within ${s.enquiry_duplicate_days} days doesn't count.`),
    line("vendor_meeting", `Both you and the vendor must confirm that the meeting took place. A further meeting with the same vendor within ${s.meeting_repeat_days} days doesn't count.`),
    line("daily_quiz_win", "One attempt per member. The winner is chosen by score, then by the tie-break rule shown on the quiz."),
    line("profile_completion", "Awarded once."),
    line("referral", `Awarded once for each person who registers with your link and ${s.referral_requires_profile ? "confirms their email address and completes their profile" : "confirms their email address"}. You can't refer yourself.`),
  ].filter(Boolean).join("\n")}

You can't earn points from a company you work for.

## Verification and invalid activity

Points are added only after an activity is verified. We don't award points for false details, duplicate accounts, automated searches, copied or irrelevant enquiries, meetings that didn't happen, or attendance by someone else. We may ask for more information, hold points while we check, reverse points that were credited in error or through misuse, and suspend an account.

## Redeeming points

- You need at least ${points(s.redemption_threshold)} available points.${s.redemptions_open ? "" : " Redemptions are not open yet."}
- ${offered.length ? `Options: ${offered.join(", ")}.` : "Options will be announced."} Availability may change and each option may have its own minimum.
- **Value of a point:** ${s.conversion_note} Any value shown before approval is an indication, not a promise.
- Every request is reviewed. Points are held while a request is open and returned if it is rejected or cancelled.
- **Processing time:** ${s.processing_note}
- Bank details are stored encrypted, seen only by authorised administrators and deleted when a request is closed.
- Points can't be sold, transferred or combined between members.

**Taxes.** Rewards may be taxable for you or your employer, and we may have to deduct tax or ask for documents. *This section needs professional confirmation before redemptions open.*

## Expiry

${s.expiry_months ? `Points expire ${s.expiry_months} months after they are earned if they haven't been redeemed. The oldest points are used first.` : "Points currently don't expire. If that changes, members will be told before it takes effect."}

## Sponsored quizzes and campaigns

Some quizzes and rewards are paid for by sponsors. They are always labelled as sponsored. Winners of sponsored quizzes receive the gift described on the quiz, not points. Sponsorship never influences marketplace results, vendor rankings or our recommendations.

## Disputes

If a vendor rejects an enquiry or a meeting is recorded wrongly, you can ask for a review from your account. Our team looks at both sides, and its decision is final for the purpose of awarding points.

## Changes and closure

We may change activities, points, limits or rewards, or pause or end the programme. We'll publish changes on this page. *The notice period and what happens to unused points if the programme ends need to be decided before launch.*

## Privacy

We use your activity to award points, prevent misuse and report on the programme. When you send an enquiry or request a meeting, the vendor receives the details needed to respond. You choose whether your name appears on the leaderboard and in winner announcements. See our [Privacy Policy](/privacy).

## Contact

Questions? Please [contact us](/contact).`.replace(/\n{3,}/g, "\n\n");
}
