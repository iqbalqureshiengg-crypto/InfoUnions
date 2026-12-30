-- =============================================================================
-- InfoUnize launch: remove the dummy content and add the first real articles
-- -----------------------------------------------------------------------------
-- Run it in Supabase -> SQL Editor, only after the four articles are approved.
--
--   * Dummy events that somebody has registered for are HIDDEN from the website,
--     not deleted, so the registrations stay in Admin -> Events.
--   * STOPS without changing anything if a dummy company has a login or a
--     meeting, because deleting it would delete that record too.
--   * Everything else marked as a sample is deleted. Business inquiries are kept.
--   * Adds and publishes four articles. Running it twice does no harm.
-- =============================================================================

begin;

do $$
declare n int;
begin
  select (select count(*) from public.vendor_users u join public.vendors v on v.id = u.vendor_id where v.is_sample)
       + (select count(*) from public.vendor_meetings m join public.vendors v on v.id = m.vendor_id where v.is_sample)
       + (select count(*) from public.enquiry_rewards w join public.vendors v on v.id = w.vendor_id where v.is_sample) into n;
  if n > 0 then
    raise exception 'STOPPED, nothing was changed. Dummy companies have % linked record(s). Send this message to Claude.', n;
  end if;
end $$;

update public.events e set status = 'draft', registration_open = false, is_featured = false
where e.is_sample
  and (exists (select 1 from public.event_registrations r where r.event_id = e.id)
    or exists (select 1 from public.event_attendance a where a.event_id = e.id));

delete from public.articles where is_sample;
delete from public.events e
where e.is_sample
  and not exists (select 1 from public.event_registrations r where r.event_id = e.id)
  and not exists (select 1 from public.event_attendance a where a.event_id = e.id);
delete from public.vendors where is_sample;

insert into public.articles (title, slug, excerpt, content, category_id, author_name, status, is_featured, is_trending, published_at, reading_minutes, is_sample)
values ('Welcome to InfoUnize', 'welcome-to-infounize', 'InfoUnize is open. Here is what it offers technology leaders and solution providers, and how to join.', 'InfoUnize is now open. It is a place for India''s technology leaders and the companies that build for them to meet, share what they know and do business.

## Why we started

Technology leaders spend a lot of time working out which products fit, who has solved the same problem before and which conversations are worth having. Solution providers spend just as long trying to reach the right person. We want to make both easier.

## If you lead technology or security

CIOs, CISOs, CTOs and other IT leaders can [join as a member](/account/register). Membership is free. As a member you can:

- be among the first to hear about our roundtables and events
- send an inquiry to a company in the marketplace, which our team reviews before it is passed on
- earn InfoPoints for taking part

You choose whether we may contact you about events and offers, and you can change your answer at any time.

## If you are an OEM or solution provider

You can [apply to list your company](/marketplace/list-your-company) in the InfoUnize Marketplace. Tell us what you offer and which categories you belong in. We review every application before a profile goes live.

## What comes next

We are starting small. The marketplace is open for its first companies, and our first events will be announced on the [events page](/events). We will publish practical articles for technology leaders in [News & Insights](/news).

If there is a topic you want us to cover, or a discussion you would like to host, please [write to us](/contact).',
  (select id from public.article_categories where slug = 'technology-innovation'), 'InfoUnize Editorial', 'published', true, false, now() - interval '1 minutes', 1, false)
on conflict (slug) do nothing;

insert into public.articles (title, slug, excerpt, content, category_id, author_name, status, is_featured, is_trending, published_at, reading_minutes, is_sample)
values ('India''s DPDP Rules: What IT Teams Should Get Ready Before May 2027', 'dpdp-rules-what-it-teams-should-prepare', 'Most duties under India''s data protection law begin in mid-May 2027. Five practical steps for technology and security teams.', 'India''s data protection law is arriving in stages, and the stage that affects most organisations is due in mid-May 2027. That leaves technology teams a little over four months.

## Where things stand

The Digital Personal Data Protection Rules, 2025 set out three stages:

- **November 2025:** the Data Protection Board of India was set up.
- **November 2026:** the provisions for registering Consent Managers took effect.
- **May 2027:** most duties for organisations that handle personal data begin, along with penalties. Trackers commonly give [13 May 2027](https://emergelegal.in/dpdp-act-tracker/), while some law firms [count it as 12 May](https://www.azbpartners.com/bank/indias-digital-personal-data-protection-act-phased-rollout-and-key-compliance-milestones/).

In January 2026 the ministry consulted industry on a shorter deadline. We found no notification changing the date when we checked in December 2026. Check again before you fix your plan.

## What technology teams will be asked for

According to [this summary of the Rules](https://www.mirvolegal.com/insights/dpdp-rules-2025-compliance-timeline/), the work that usually lands with IT and security includes:

- **Security safeguards:** measures such as encryption, masking, access control, activity logs and backups.
- **Logs:** keeping logs and certain data for at least one year.
- **Breach reporting:** telling affected people promptly and the Board without delay, with full details to the Board within 72 hours unless it allows longer.
- **Suppliers:** security terms in contracts with companies that process data for you.
- **Notices:** a clear, standalone notice in plain language.

Penalties can reach ₹250 crore for failing to take reasonable security safeguards.

## Five things to do this quarter

1. **Map your personal data.** List what you hold, where it sits, who can see it and why you need it.
2. **Check your logs.** Find the systems that don''t keep a year of logs, and work out the storage cost now.
3. **Rehearse a breach.** Time how long it takes to answer three questions: what happened, whose data, and what have we done?
4. **List your processors.** Start with the suppliers that hold the most personal data, and read what their contracts say about security and breaches.
5. **Delete what you don''t need.** Data you no longer hold can''t leak.

## Who should own it

Legal can explain the duty, but most of the evidence comes from systems. Agree early who signs off the data map, who decides that an incident is a breach and who speaks to the Board.

*This article is general information, not legal advice. Please confirm how the law applies to your organisation with a qualified adviser.*',
  (select id from public.article_categories where slug = 'data-privacy'), 'InfoUnize Editorial', 'published', false, true, now() - interval '2 minutes', 2, false)
on conflict (slug) do nothing;

insert into public.articles (title, slug, excerpt, content, category_id, author_name, status, is_featured, is_trending, published_at, reading_minutes, is_sample)
values ('CERT-In''s Six-Hour Rule: What to Prepare Before an Incident', 'cert-in-six-hour-rule-what-to-prepare', 'Some cyber incidents must be reported within six hours. Five things to have in place first, and a one-hour exercise to test them.', 'When a serious cyber incident is noticed in India, the organisation may have six hours to report it to CERT-In. That is rarely enough time to understand what happened, so the preparation has to come first.

## What the rule says

CERT-In''s directions of 28 April 2022 apply to service providers, intermediaries, data centres, companies and government organisations. Listed types of incident must be reported within six hours of noticing them, or of being told about them.

CERT-In''s FAQs, [summarised here by Nishith Desai Associates](https://nishithdesai.com/research-and-articles/hotline/technology-law-analysis/cert-in-releases-faqs-explaining-the-direction-on-cybersecurity-6139), add useful detail:

- The six-hour limit is aimed at more serious cases, such as data breaches, severe attacks on public information infrastructure, large-scale or frequent incidents, and incidents that affect people''s safety.
- You can report what you know at the time and send more details within a reasonable time.
- The organisation that notices the incident must report it. The duty can''t be passed to someone else by contract.

The directions also ask for logs of all ICT systems to be kept for a rolling 180 days, and for system clocks to be synchronised with approved time sources.

A [September 2026 review](https://www.ahuva.in/resources/cert-in-directions-2022-incident-reporting-log-retention/) found no amendment to these directions on CERT-In''s website. Regulators such as those for banking and insurance can have their own reporting rules as well.

## Prepare these before you need them

1. **A named decision-maker, and a deputy.** Someone must be able to say "this is reportable" at 2 am on a Sunday.
2. **A written starting point for the clock.** Agree what counts as "noticed", and record that time in every incident ticket.
3. **A draft report.** Fill in the organisation details and contacts in advance, using the current form on CERT-In''s website.
4. **Supplier contacts.** Your cloud, hosting and managed security providers should know whom to call, and how fast.
5. **Logs you can actually search.** Keeping 180 days of logs helps only if someone can find the right hour quickly.

## Test it in one hour

Pick a likely scenario, such as ransomware on a file server found on a Friday evening. Ask the team to produce a first report using only what they would know by then. Note where they had to stop and look for a name, a number or a log. Those gaps are your to-do list.

*This article is general information, not legal advice. Please check the current directions on CERT-In''s website and any rules specific to your sector.*',
  (select id from public.article_categories where slug = 'cybersecurity'), 'InfoUnize Editorial', 'published', false, true, now() - interval '3 minutes', 2, false)
on conflict (slug) do nothing;

insert into public.articles (title, slug, excerpt, content, category_id, author_name, status, is_featured, is_trending, published_at, reading_minutes, is_sample)
values ('Ten Questions to Ask Before You Buy a Technology Product', 'ten-questions-before-you-buy-technology', 'What to ask a provider about fit, effort, risk and cost, before the demo.', 'A good demo shows a product at its best. These ten questions help you find out how it will behave in your organisation, and they work for most technology purchases.

## About the problem

**1. Which problem does this solve for us, in one sentence?**
If the answer needs a slide, the fit may not be clear yet.

**2. What would we stop using or doing if we bought it?**
A tool that replaces nothing adds cost and one more screen to watch.

## About how it works here

**3. What does it need to connect to?**
Ask for the list of integrations you would use, and which of them other customers run today.

**4. What does it need from our team each week?**
Get an estimate in hours, and ask who does that work at a customer of your size.

**5. Can we test it with our own data?**
Agree what success looks like before the trial starts, and write it down.

## About risk

**6. Where is our data stored, and who can open it?**
Include support staff and subcontractors in the question.

**7. What happens if you have a security incident?**
Ask how quickly you would be told, by whom and what you would receive. You may have reporting deadlines of your own.

**8. How do we leave?**
Ask how you get your data back, in what format, how long it takes and what it costs.

## About the cost

**9. What will we pay in year three?**
Include growth in users or data, support, training and any modules shown in the demo that aren''t in the quote.

**10. Can we speak to a customer who has used it for more than a year?**
Ask that customer what surprised them.

## How to use the list

Send the questions before the meeting. A prepared provider will welcome them, and the demo can then focus on what matters to you. Put the answers from each provider side by side and share them with whoever has to run the product.

If you offer technology solutions, clear answers to these questions make a strong company profile. You can [apply to list your company](/marketplace/list-your-company) in the InfoUnize Marketplace.',
  (select id from public.article_categories where slug = 'enterprise-technology'), 'InfoUnize Editorial', 'published', false, true, now() - interval '4 minutes', 2, false)
on conflict (slug) do nothing;

commit;

select (select count(*) from public.articles where not is_sample and status = 'published') as real_articles,
       (select count(*) from public.events where is_sample and status = 'published')
         + (select count(*) from public.articles where is_sample) + (select count(*) from public.vendors where is_sample) as dummies_still_public,
       (select count(*) from public.events where is_sample) as hidden_events_kept,
       (select count(*) from public.event_registrations) as registrations_kept;
