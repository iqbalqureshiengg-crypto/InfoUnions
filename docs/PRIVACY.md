# Consent and privacy

How the website asks for, records and withdraws consent under India's Digital Personal Data Protection Act, 2023 (DPDPA). This describes what the website does. It isn't legal advice.

## Switch it on

Run `supabase/migrations/20261224000001_consent_and_account_deletion.sql` in Supabase → SQL Editor **before** deploying this version. Run it once. The version already live keeps working after it.

## Permission to contact members

- Sign-up asks one question: may we invite you to exclusive CXO events, and tell you about community activities, offers and vendor services? The person must choose yes or no. Nothing is preselected, and people who say no can still join.
- Members who joined earlier count as "not asked". They see the question on their account overview. Until they answer yes, don't contact them about events or offers.
- Members change their answer in **My account → Privacy**. Anyone can stop contact at `/unsubscribe`, without signing in. Put that link in every newsletter and campaign email.
- If someone asks by phone, open the member in **Admin → Members** and use *They asked us to stop*. The team can't record a yes for anyone.

**Who you may contact:** Admin → Overview & Reports → *People who agreed to be contacted*. Export it fresh before each campaign.

## Personal email and LinkedIn

- Since January 2027 a personal email is required to join with an official email. The form says what it is for.
- A member's personal email is used for sign-in, password links, account notices and the "do you still work there?" question. The contact list export has only the main address. For people approved without an official email, the main address is their personal one.
- Members without one are asked for it in their account and in up to three emails. These are messages about the account, not offers.
- If a member asks the team to move their account to a new address, the log keeps who did it and how they checked. Don't write the new address, or ID numbers, in the note.
- People who ask to join, or change company, without an official email agree that the team may look at their LinkedIn profile. Look only. Don't copy it into notes.

## City and gender

City is required at sign-up. Gender is optional, and "Prefer not to say" saves nothing. Both are for planning events (Admin → Members has a filter for each). Vendors never get the gender. Run `supabase/migrations/20270101000001_member_gender.sql` before deploying.

## Job applications

CVs are stored privately, and only the administrator role can open applications. If an applicant asks to be forgotten, open **Admin → Join Our Team**, choose the application and delete it. That removes the CV too. Applications are not deleted automatically, so clear old ones regularly.

## Records

`consent_records` keeps who agreed or withdrew, when, where, and the exact words shown, for every form. Rows can't be edited or deleted. The wording is in `src/lib/consent.ts`; when it changes, older records keep the older words.

## Details going to a vendor

- Forwarding an inquiry, or releasing it to the vendor portal, emails the buyer once to say which vendor has their details. The result is in the inquiry's history.
- Members see every vendor that has their details under **My account → Privacy**.

- On the Free plan a vendor gets only the industry and company size, so no such email is sent. The person is emailed when the vendor moves to Premium and their details are opened.
- Vendors see how many members looked at their profile, never who. We store which profiles a signed-in member opened for up to 13 months, and delete it with the account.

## Deleting an account

Members do this themselves under **My account → Privacy**, with their password. It can't be undone.

| Removed | Kept |
|---|---|
| Profile, login, email address, phone | Points ledger and activity log, with no name |
| Event registrations (the headcount stays, future places are released) | Payee's name on rewards already paid |
| Personal details, free text and team notes in inquiries (vendor, solution and company stay) | Consent history, without the email address |
| Messages, community applications, job applications with their CV files, newsletter entry, searches, badges | A keyed code of the email, so a person who returns doesn't count as a new referral |

It is refused while an approved reward is still being paid, and for logins that are also used for the team or vendor area.

## For your privacy lawyer

- charging vendors for the contact details of people who asked to meet them, and the meeting consent that covers it
- the wording in `src/lib/consent.ts` and on `/privacy`
- how long to keep job applications, the consent history, the activity log (it can contain reasons typed by staff or members) and payee names
- whether vendors need a written agreement about the details they receive
- your calling process: this website doesn't handle telemarketer registration, 140-series numbers or do-not-disturb checks
