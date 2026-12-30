import "server-only";
import { siteUrl } from "@/lib/env";
import { escapeHtml, formatDateTime } from "@/lib/utils";

/**
 * Branded email templates. Each returns { subject, html, text }.
 * Every value inserted into the HTML is escaped to prevent injection.
 */
type Email = { subject: string; html: string; text: string };
type Row = [label: string, value: string | null | undefined];

const RED = "#C61000";
const INK = "#111111";
const PAPER = "#F6F3EE";

function layout(opts: { preheader: string; heading: string; intro: string; rows?: Row[]; body?: string; cta?: { label: string; href: string }; footnote?: string }) {
  const rows = (opts.rows ?? []).filter(([, v]) => v);
  const table = rows.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:20px 0;border:1px solid #E6E1D8;border-radius:8px">
        ${rows
          .map(
            ([k, v], i) => `<tr style="background:${i % 2 ? "#FFFFFF" : "#FBFAF7"}">
            <td style="padding:10px 14px;font-size:13px;color:#6B665E;width:38%;vertical-align:top">${escapeHtml(k)}</td>
            <td style="padding:10px 14px;font-size:14px;color:${INK};white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
          )
          .join("")}
      </table>`
    : "";
  const cta = opts.cta
    ? `<p style="margin:24px 0"><a href="${escapeHtml(opts.cta.href)}" style="background:${RED};color:#FFFFFF;text-decoration:none;padding:12px 22px;border-radius:6px;font-weight:600;font-size:14px;display:inline-block">${escapeHtml(opts.cta.label)}</a></p>`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${PAPER};font-family:Montserrat,Inter,Arial,Helvetica,sans-serif;color:${INK}">
<span style="display:none;max-height:0;overflow:hidden">${escapeHtml(opts.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:10px;overflow:hidden">
<tr><td style="height:4px;background:${RED}"></td></tr>
<tr><td style="padding:24px 32px 8px">
  <div style="font-size:24px;letter-spacing:-0.3px"><span style="font-weight:400;color:${INK}">Info</span><span style="font-weight:700;color:${RED}">Unize</span></div>
  <div style="font-size:10px;letter-spacing:2.4px;color:#55514B;margin-top:2px">UNITE. INNOVATE. INFLUENCE.</div>
</td></tr>
<tr><td style="padding:16px 32px 32px">
  <h1 style="font-size:20px;line-height:1.35;margin:0 0 12px;color:${INK}">${escapeHtml(opts.heading)}</h1>
  <p style="font-size:15px;line-height:1.6;margin:0;color:#3A3732">${escapeHtml(opts.intro)}</p>
  ${table}
  ${opts.body ?? ""}
  ${cta}
  ${opts.footnote ? `<p style="font-size:12px;line-height:1.6;color:#6B665E;margin:24px 0 0">${escapeHtml(opts.footnote)}</p>` : ""}
</td></tr>
<tr><td style="background:${INK};padding:18px 32px;color:#BDB7AD;font-size:12px">
  InfoUnize · One network. Infinite possibilities. · <a href="${escapeHtml(siteUrl)}" style="color:#FFFFFF">${escapeHtml(siteUrl.replace(/^https?:\/\//, ""))}</a>
</td></tr>
</table></td></tr></table></body></html>`;
}

function plain(heading: string, intro: string, rows: Row[] = [], extra = "") {
  return [
    "InfoUnize — Unite. Innovate. Influence.",
    "",
    heading,
    "",
    intro,
    "",
    ...rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    extra ? `\n${extra}` : "",
    "",
    siteUrl,
  ].join("\n");
}

export type InquiryEmailData = {
  reference: string;
  vendorName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerCompany: string;
  buyerDesignation: string;
  solutionRequired: string;
  requirement: string;
  budget: string | null;
  timeline: string | null;
  categoryName?: string | null;
  createdAt: string;
};

/** 1. Buyer inquiry confirmation */
export function buyerInquiryConfirmation(d: InquiryEmailData): Email {
  const heading = `We've received your inquiry (${d.reference})`;
  const intro = `Hello ${d.buyerName}, thank you for your business inquiry for ${d.vendorName}. Our team will review your requirement and, where appropriate, connect you with the solution provider. Please keep your reference number for future correspondence.`;
  const rows: Row[] = [
    ["Reference", d.reference],
    ["Solution provider", d.vendorName],
    ["Solution required", d.solutionRequired],
    ["Submitted", formatDateTime(d.createdAt)],
  ];
  const footnote =
    "Your contact details are kept private. They are only shared with the solution provider after our team has reviewed your inquiry.";
  return {
    subject: `Your InfoUnize inquiry ${d.reference}`,
    html: layout({ preheader: heading, heading, intro, rows, footnote }),
    text: plain(heading, intro, rows, footnote),
  };
}

/** 2. Admin new inquiry notification */
export function adminNewInquiry(d: InquiryEmailData & { adminUrl: string }): Email {
  const heading = `New business inquiry ${d.reference}`;
  const intro = `A new inquiry was submitted for ${d.vendorName}. Review it in the admin dashboard.`;
  const rows: Row[] = [
    ["Reference", d.reference],
    ["Vendor", d.vendorName],
    ["Category", d.categoryName ?? null],
    ["Buyer", `${d.buyerName}, ${d.buyerDesignation}`],
    ["Company", d.buyerCompany],
    ["Solution required", d.solutionRequired],
    ["Budget", d.budget],
    ["Timeline", d.timeline],
  ];
  return {
    subject: `[InfoUnize] New inquiry ${d.reference} for ${d.vendorName}`,
    html: layout({ preheader: heading, heading, intro, rows, cta: { label: "Open in admin dashboard", href: d.adminUrl } }),
    text: plain(heading, intro, rows, `Open: ${d.adminUrl}`),
  };
}

/** 3. Vendor inquiry notification (only after an admin approves forwarding) */
export function vendorInquiryForward(d: Omit<InquiryEmailData, "buyerName" | "buyerEmail" | "buyerPhone" | "buyerDesignation" | "buyerCompany" | "requirement"> & { contact: { name: string; designation: string; company: string; email: string; phone: string; requirement: string } | null; hint: string; note?: string | null }): Email {
  const heading = `A qualified business inquiry for ${d.vendorName}`;
  const intro = `InfoUnize has reviewed the following inquiry from an enterprise buyer interested in your solutions. ${d.contact ? "Please contact the buyer directly using the details below." : "Who they are, their contact details and the full requirement are part of our Premium plan. To get them, please contact our team."}`;
  const rows: Row[] = [
    ["InfoUnize reference", d.reference],
    ["Buyer name", d.contact?.name],
    ["Designation", d.contact?.designation],
    ["Company", d.contact?.company ?? d.hint],
    ["Work email", d.contact?.email],
    ["Phone", d.contact?.phone],
    ["Solution required", d.solutionRequired],
    ["Requirement", d.contact?.requirement],
    ["Estimated budget", d.budget],
    ["Expected timeline", d.timeline],
    ["Message from InfoUnize", d.note ?? null],
  ];
  const footnote = !d.contact ? "Quote the InfoUnize reference when you contact us." :
    "This buyer consented to being contacted about this requirement. Please use these details only to respond to this inquiry and handle them in line with applicable data protection laws. Quote the InfoUnize reference in your reply.";
  return {
    subject: `[InfoUnize] Business inquiry ${d.reference}: ${d.solutionRequired}`,
    html: layout({ preheader: heading, heading, intro, rows, footnote, cta: d.contact ? undefined : { label: "Contact our team", href: `${siteUrl}/contact` } }),
    text: plain(heading, intro, rows, d.contact ? footnote : `Contact our team: ${siteUrl}/contact\n\n${footnote}`),
  };
}

/** Buyer: your details have now gone to the vendor */
export function inquirySharedNotice(d: Pick<InquiryEmailData, "reference" | "vendorName" | "buyerName" | "buyerEmail" | "buyerPhone" | "buyerCompany" | "buyerDesignation">): Email {
  const heading = `Your details have been shared with ${d.vendorName}`;
  const intro = `Hello ${d.buyerName}, our team has reviewed your inquiry ${d.reference} and, as you agreed when you sent it, passed it to ${d.vendorName}. They may contact you about it. They received your requirement and the details below.`;
  const rows: Row[] = [
    ["Name", d.buyerName],
    ["Designation", d.buyerDesignation],
    ["Company", d.buyerCompany],
    ["Work email", d.buyerEmail],
    ["Phone", d.buyerPhone],
  ];
  const footnote = "They may use these details only to respond to this inquiry. If they contact you about anything else, please tell us.";
  return {
    subject: `Shared with ${d.vendorName}: your inquiry ${d.reference}`,
    html: layout({ preheader: heading, heading, intro, rows, footnote }),
    text: plain(heading, intro, rows, footnote),
  };
}

/** 4. Vendor submission confirmation */
export function vendorSubmissionConfirmation(d: { companyName: string; contactPerson: string }): Email {
  const heading = "We've received your marketplace application";
  const intro = `Hello ${d.contactPerson}, thank you for applying to list ${d.companyName} on the InfoUnize Marketplace. Our team reviews every application before it is published. We'll be in touch once the review is complete.`;
  return {
    subject: `Your InfoUnize Marketplace application: ${d.companyName}`,
    html: layout({ preheader: heading, heading, intro }),
    text: plain(heading, intro),
  };
}

/** Admin alert for a new vendor submission */
export function adminNewVendorSubmission(d: { companyName: string; contactPerson: string; website: string; adminUrl: string }): Email {
  const heading = `New vendor application: ${d.companyName}`;
  const intro = "A company has applied to be listed on the InfoUnize Marketplace. It will not be published until approved.";
  const rows: Row[] = [["Company", d.companyName], ["Contact", d.contactPerson], ["Website", d.website]];
  return {
    subject: `[InfoUnize] New vendor application: ${d.companyName}`,
    html: layout({ preheader: heading, heading, intro, rows, cta: { label: "Review application", href: d.adminUrl } }),
    text: plain(heading, intro, rows, `Review: ${d.adminUrl}`),
  };
}

/** Vendor approved notification */
export function vendorApproved(d: { companyName: string; contactPerson: string; profileUrl: string }): Email {
  const heading = `${d.companyName} is now live on InfoUnize Marketplace`;
  const intro = `Hello ${d.contactPerson}, your application has been approved and your company profile is now published.`;
  return {
    subject: `Approved: ${d.companyName} on InfoUnize Marketplace`,
    html: layout({ preheader: heading, heading, intro, cta: { label: "View your profile", href: d.profileUrl } }),
    text: plain(heading, intro, [], d.profileUrl),
  };
}

/** 5. Event registration confirmation */
export function eventRegistrationConfirmation(d: {
  fullName: string;
  eventTitle: string;
  startsAt: string;
  timezone: string;
  venue: string | null;
  city: string | null;
  format: string;
  eventUrl: string;
}): Email {
  const heading = `You're registered: ${d.eventTitle}`;
  const intro = `Hello ${d.fullName}, thank you for registering. Your registration has been received and our team will share any further details by email.`;
  const rows: Row[] = [
    ["Event", d.eventTitle],
    ["Date", formatDateTime(d.startsAt, d.timezone)],
    ["Venue", [d.venue, d.city].filter(Boolean).join(", ")],
    ["Format", d.format],
  ];
  return {
    subject: `Registration received: ${d.eventTitle}`,
    html: layout({ preheader: heading, heading, intro, rows, cta: { label: "View event details", href: d.eventUrl } }),
    text: plain(heading, intro, rows, d.eventUrl),
  };
}

/** Admin alert: generic "new form submission" (registrations, community, contact). */
export function adminGenericAlert(d: { title: string; intro: string; rows: Row[]; adminUrl: string }): Email {
  return {
    subject: `[InfoUnize] ${d.title}`,
    html: layout({ preheader: d.title, heading: d.title, intro: d.intro, rows: d.rows, cta: { label: "Open admin dashboard", href: d.adminUrl } }),
    text: plain(d.title, d.intro, d.rows, d.adminUrl),
  };
}


/** Member, vendor-portal and rewards notifications: one heading, one message, optional details and button. */
export function accountNotice(d: { subject: string; heading: string; intro: string; rows?: Row[]; cta?: { label: string; href: string }; footnote?: string }): Email {
  return {
    subject: d.subject,
    html: layout({ preheader: d.heading, heading: d.heading, intro: d.intro, rows: d.rows, cta: d.cta, footnote: d.footnote }),
    text: plain(d.heading, d.intro, d.rows ?? [], [d.cta ? `${d.cta.label}: ${d.cta.href}` : "", d.footnote ?? ""].filter(Boolean).join("\n\n")),
  };
}
