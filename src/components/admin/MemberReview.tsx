import Link from "next/link";
import { DecisionForm, Facts } from "@/components/admin/RewardsUI";
import { decideAccess, decideCompanyChange } from "@/app/admin/actions/rewards";
import type { DuplicateMatch } from "@/lib/admin/rewards";
import { DUPLICATE_SIGN } from "@/lib/rewards/config";

const linkedin = (url: string | null) => url && <a href={url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">Open profile</a>;

/** Other accounts that look like the same person. */
export function DuplicateNote({ matches }: { matches: DuplicateMatch[] | undefined }) {
  if (!matches?.length) return null;
  return (
    <div className="mt-3 rounded-lg border border-brand/30 bg-brand-tint px-4 py-3 text-sm">
      <p className="font-semibold">This person may already have an account:</p>
      <ul className="mt-1 space-y-1">
        {matches.map((d) => <li key={d.id}><Link href={`/admin/rewards/members/${d.id}`} className="font-semibold text-brand hover:underline">{d.name}</Link>{d.company && `, ${d.company}`} ({d.signs.map((s) => DUPLICATE_SIGN[s] ?? s).join(", ")})</li>)}
      </ul>
    </div>
  );
}

type Person = { id: string; email: string; phone: string | null; company: string | null; designation: string | null; linkedin_url: string | null; status: string };
/** Someone who can't share an official address and is waiting to be let in. */
export function AccessDecision({ member: m, matches }: { member: Person; matches?: DuplicateMatch[] }) {
  return (
    <>
      <Facts rows={[["Email", m.email], ["Phone", m.phone], ["Company", m.company], ["Designation", m.designation], ["LinkedIn", linkedin(m.linkedin_url)]]} />
      <DuplicateNote matches={matches} />
      {m.status === "rejected" && <p className="mt-3 text-sm text-muted">This request was declined. You can still approve it.</p>}
      <DecisionForm action={decideAccess.bind(null, m.id)} yes="Approve" no="Decline" noteLabel="What you checked" noteHint="If you decline, they see this note in an email." />
    </>
  );
}

type Change = { id: string; company: string | null; designation: string | null; linkedin_url: string | null; note: string | null; previous_company: string | null };
/** A member who moved and can't share the new official address. */
export function ChangeDecision({ change: c }: { change: Change }) {
  return (
    <>
      <Facts rows={[["From", c.previous_company], ["To", c.company], ["Designation", c.designation], ["LinkedIn", linkedin(c.linkedin_url)], ["Their note", c.note]]} />
      <DecisionForm action={decideCompanyChange.bind(null, c.id)} yes="Approve" no="Decline" noteLabel="What you checked" noteHint="If you decline, they see this note in an email." />
    </>
  );
}
