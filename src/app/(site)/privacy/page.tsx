import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";
import { BRAND } from "@/lib/constants";
import { gaMeasurementId } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

const body = `## What we collect, and why

We collect only what you give us, plus a record of what you do in your member account.

- **Send a business inquiry.** We collect: name, work email, phone, company, designation, your requirement. We use it to review it and, if our team approves it, share it with the solution provider you chose.
- **Register for an event.** We collect: name, email, phone, company, designation, attendance. We use it to manage your registration and contact you about that event.
- **Create a member account.** We collect: name, work email, phone, company, designation, and any profile details you add. We use it to run your account and the rewards programme, and prevent misuse.
- **Earn or redeem points.** We collect: activity in your account; bank or delivery details if you redeem. We use it to verify points and deliver rewards.
- **Ask for a vendor meeting.** We collect: the details in your profile and what you want to discuss. We use it to pass your request to that vendor.
- **Apply to list a company or join the community.** We collect: the details in the form. We use it to review your application and contact you about it.
- **Subscribe to the newsletter.** We collect: email address. We use it to send you ${BRAND.name} news and event updates.
- **Send us a message.** We collect: the details in the form. We use it to reply to you.

## Calls and messages about events, community activities, offers and vendor services

When you create an account we ask whether we may contact you about these by phone, email or message. You choose yes or no, and you can have an account either way. We contact you about them only if you say yes.

We still send messages you need, such as about your account, your inquiry or an event you registered for.

## When your details go to a vendor

We share your details with a vendor only in two cases, and you agree to it on the form each time:

- **You send an inquiry.** Our team reviews it first. If we pass it on, the vendor receives your name, designation, company, email, phone number and requirement, and we email you to say so.
- **You ask for a meeting.** The vendor sees the same contact details and your topic straight away.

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

When you delete your account we remove your profile and contact details, your event registrations, your messages to us and the personal details in your inquiries. We keep the points history and activity log without your name, the payee's name on rewards already paid, a record of the permissions you gave without your email address, and a scrambled code that lets us recognise a repeat sign-up. Vendors keep what they have already received, so please contact them directly. A company listing you applied for is separate: contact us to remove it.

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
