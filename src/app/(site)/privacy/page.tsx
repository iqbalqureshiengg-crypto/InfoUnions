import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";
import { BRAND } from "@/lib/constants";
import { gaMeasurementId } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

const body = `## What we collect, and why

We collect only what you give us, plus a record of what you do in your member account.

- **Send a business inquiry.** We collect: name, work email, phone, company, designation, your requirement. We use it to review it and, if our team approves it, share it with the solution provider you chose.
- **Register for an event.** We collect: name, email, phone, company, designation, attendance. We use it to manage your registration and contact you about that event.
- **Create a member account.** We collect: name, work email, personal email, phone, company, designation, city, your gender if you choose to tell us, and any profile details you add, such as your industry and company size. City and gender help our team plan events, and vendors don't receive your gender. We use it to run your account and the rewards programme, and prevent misuse.
- **Your personal email.** We ask for it when you join with a work email, so that you keep your account when you change jobs. We use it to let you sign in, to send password links and account notices, and to ask whether you've changed jobs. We don't send offers to it, and vendors don't receive it.
- **Ask to join, or change company, without an official email.** We collect: a personal email, your LinkedIn profile link, and your phone, company and designation. Our team opens your LinkedIn profile to confirm who you are and where you work. We don't copy or store anything else from LinkedIn. If you join this way your personal email is your main address, so it is the one we and vendors use in the cases described below.
- **Earn or redeem points.** We collect: activity in your account; bank or delivery details if you redeem. We use it to verify points and deliver rewards.
- **Ask for a vendor meeting.** We collect: the details in your profile and what you want to discuss. We use it to pass your request to that vendor.
- **Look at a solution provider's profile.** We count visits so that providers can see how many people looked. We never tell them who. If you are signed in, we keep which profiles you opened for up to 13 months, so that we can count community members. Otherwise we keep only a code that changes every day.
- **Apply to list a company.** We collect: the details in the form. We use it to review your application and contact you about it. We also keep applications to join the community sent before January 2027, when member accounts replaced that form.
- **Apply to join our team.** We collect: name, email, phone, city, what you tell us about yourself, and your CV or LinkedIn profile link. We use it to consider you for a job, now or when a suitable role opens, and to contact you about it. Only our administrators can open it.
- **Subscribe to the newsletter.** We collect: email address. We use it to send you ${BRAND.name} news and event updates.
- **Send us a message.** We collect: the details in the form. We use it to reply to you.

## Calls and messages about events, community activities, offers and vendor services

When you create an account we ask whether we may contact you about these by phone, email or message. You choose yes or no, and you can have an account either way. We contact you about them only if you say yes.

We still send messages you need, such as about your account, your inquiry or an event you registered for.

## When you change jobs

Your account belongs to you, not to your employer. When you move, your points and history move with you, and your old official address stops opening the account. We keep a list of the addresses and companies you've used here, so that your past events and inquiries stay yours and not those of the next person with that address. From time to time we ask whether you still work at the same company, and remind you to add a personal email if you haven't. If you can't open your old inbox any more and have forgotten your password, our team can move your account to your new email address. We check that it is you first, for example by calling the phone number on your account, and we send a notice to the old address.

We compare phone numbers, LinkedIn links and email addresses between accounts to find people who have more than one. A person on our team makes any decision about it.

## When your details go to a vendor

We share your details with a vendor only in two cases, and you agree to it on the form each time:

- **You send an inquiry.** Our team reviews it first. If we pass it on, the vendor learns what you are looking for, your budget and timeline, and, if you are a member, your industry and company size. Vendors on our paid plan also receive your name, designation, company, email, phone number and full requirement, and we email you when that happens.
- **You ask for a meeting.** The vendor sees your industry and company size. Vendors on our paid plan also see your name, designation, company, email, phone number and what you want to discuss. If a vendor joins the paid plan while your request is open, they see these from then on, and we email you.

Members can see which vendors have their details in their account under [Privacy](/account/privacy). We don't sell personal data, and we never publish buyer contact details.

## Who else can see it

Only authorised ${BRAND.name} team members, and the companies that host our website and database and send our emails. Bank details are stored encrypted, can only be opened by authorised administrators, and are deleted when the request is closed. Your name appears to other members on the leaderboard or in quiz results only if you choose that in your profile.

## Changing your mind

- **Stop calls, emails and messages:** use the [unsubscribe page](/unsubscribe), or [Privacy](/account/privacy) in your account.
- **Delete your account:** also under [Privacy](/account/privacy). It takes effect immediately.
- **Withdraw any other consent**, or ask to see, correct or erase your data: [contact us](/contact). You don't need an account.

Withdrawing consent doesn't affect what we did before you withdrew it.

## How long we keep it

We keep information only for as long as needed for the purposes above or as required by law.

If we don't approve a request to join, we keep the details you gave so that we can answer questions about it, until you delete them in your account or ask us to.

We keep job applications while we may have a suitable role for you, and delete yours when you ask us to.

When you delete your account we remove your profile and contact details, the list of your earlier addresses and companies, your event registrations, your messages to us, your job applications and CV, and the personal details in your inquiries. We keep the points history and activity log without your name, the payee's name on rewards already paid, a record of the permissions you gave without your email address, and a scrambled code that lets us recognise a repeat sign-up. Vendors keep what they have already received, so please contact them directly. A company listing you applied for is separate: contact us to remove it.

## Complaints

Please [contact us](/contact) first so we can put it right. You may also complain to the Data Protection Board of India.

## Cookies

We use only the cookies needed to run the website and to keep members, vendors and our team signed in.${
  gaMeasurementId
    ? " We also use Google Analytics, which sets cookies to count visits and see which pages are popular. It does not receive the details you type into our forms. You can block these cookies in your browser settings or with Google's opt-out add-on (https://tools.google.com/dlpage/gaoptout)."
    : ""
}

## Contact

Questions about this policy? Please [contact us](/contact).`;

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" body={body} />;
}
