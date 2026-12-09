import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";
import { gaMeasurementId } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

const body = `## What we collect

When you use InfoUnions we collect the information you choose to give us through our forms: for example your name, work email, phone number, company, designation and the details of your requirement, event registration, membership application or message.

## How we use it

- **Business inquiries:** to review your requirement and, only after our team has reviewed it, share your contact details and requirement with the solution provider you contacted, so they can respond.
- **Event registrations:** to manage your registration and contact you about the event.
- **Marketplace applications:** to verify and publish your company profile.
- **Community applications:** to review your application and contact you.
- **Newsletter:** to send you InfoUnions updates. You can unsubscribe at any time.

## Who can see it

Your information is stored securely and is only accessible to authorised InfoUnions team members. We never publish buyer contact details, and we do not sell personal data.

## How long we keep it

We keep information only for as long as needed for the purposes above or as required by law.

## Your rights

You can ask us to access, correct or delete your personal data, or withdraw consent, by contacting us through the [Contact page](/contact).

## Cookies

We use only the cookies needed to run the website and to keep our team signed in to the admin dashboard.${
  gaMeasurementId
    ? " We also use Google Analytics, which sets cookies to count visits and see which pages are popular. It does not receive the details you type into our forms. You can block these cookies in your browser settings or with Google's opt-out add-on (https://tools.google.com/dlpage/gaoptout)."
    : ""
}

## Contact

Questions about this policy? Please [contact us](/contact).`;

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" body={body} />;
}
