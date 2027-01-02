import Link from "next/link";
import { AdminHeader, FilterBar, filterInput, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { ActionForm, SubmitButton } from "@/components/forms/FormKit";
import { remindPersonalEmail } from "@/app/admin/actions/rewards";
import { REMINDER } from "@/lib/membership";
import { Pagination } from "@/components/ui/Pagination";
import { confirmedByTeamLink, queryMembers } from "@/lib/admin/rewards";
import { requireAdminPage } from "@/lib/auth";
import { GENDERS, points, verifiedBy } from "@/lib/rewards/config";
import { firstParam, formatDate, toInt } from "@/lib/utils";

export const metadata = { title: "Members" };

export default async function MembersAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("rewards");
  const sp = await searchParams;
  const f = { q: firstParam(sp.q), status: firstParam(sp.status), city: firstParam(sp.city), gender: firstParam(sp.gender) };
  const r = await queryMembers({ ...f, page: toInt(firstParam(sp.page), 1) });
  const teamLinks = await confirmedByTeamLink(r.rows.map((m) => m.id));
  return (
    <>
      <AdminHeader title="Members" description={`${points(r.total)} ${r.total === 1 ? "member matches" : "members match"} your filters.`} />
      <FilterBar action="/admin/rewards/members">
        <label className="text-xs font-semibold text-muted">Search<br /><input name="q" defaultValue={f.q} placeholder="Name, email, company, designation" className={`${filterInput} w-72`} /></label>
        <label className="text-xs font-semibold text-muted">City<br /><input name="city" defaultValue={f.city} placeholder="e.g. Mumbai" className={`${filterInput} w-36`} /></label>
        <label className="text-xs font-semibold text-muted">Gender<br />
          <select name="gender" defaultValue={f.gender ?? ""} className={filterInput}><option value="">All</option>{GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}</select>
        </label>
        <label className="text-xs font-semibold text-muted">Status<br />
          <select name="status" defaultValue={f.status ?? ""} className={filterInput}><option value="">All</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="contactable">Agreed to be contacted</option><option value="unverified">Email not confirmed</option><option value="waiting">Waiting for approval</option><option value="manual">Manually approved</option><option value="nopersonal">No personal email</option><option value="check">Asked if they moved, no answer</option><option value="deleted">Deleted</option></select>
        </label>
      </FilterBar>
      {f.status === "nopersonal" && r.total > 0 && (
        <div className="mb-6 rounded-lg border border-line bg-white p-5">
          <p className="mb-4 max-w-3xl text-sm leading-6 text-ink-soft">If these members leave their company and forget their password, they can&apos;t get in alone. You can ask all of them by email to add a personal address, whatever the other filters say. Each person gets at most {REMINDER.most} of these emails, at least {REMINDER.againAfterDays} days apart, and none in their first {REMINDER.firstAfterDays} days.</p>
          <ActionForm action={remindPersonalEmail} spamProtection={false}><SubmitButton variant="dark" pendingLabel="Sending…">Remind them by email</SubmitButton></ActionForm>
        </div>
      )}
      <Table head={["Member", "Company", "City", "Joined", "Available", "Earned", "May contact", "Verified by", "Status"]} empty={!r.rows.length}>
        {r.rows.map((m) => {
          const flags = m.flags.filter((x) => x.status === "open").length;
          return (
            <tr key={m.id} className="hover:bg-paper/50">
              <Td><Link href={`/admin/rewards/members/${m.id}`} className="font-semibold text-brand hover:underline">{m.full_name}</Link><br /><span className="text-xs text-muted">{m.email}</span></Td>
              <Td className="text-xs">{m.designation}<br />{m.company}</Td>
              <Td className="text-xs">{m.city}</Td>
              <Td className="whitespace-nowrap text-xs">{formatDate(m.created_at)}</Td>
              <Td className="font-semibold tabular-nums">{points(m.wallet?.available)}</Td>
              <Td className="tabular-nums">{points(m.wallet?.earned)}</Td>
              <Td className="text-xs">{m.marketing_consent === null ? "Not asked" : m.marketing_consent ? "Yes" : "No"}</Td>
              <Td className="text-xs">{m.email_verified_at ? verifiedBy(m, teamLinks.has(m.id)) : ""}</Td>
              <Td><div className="flex flex-wrap gap-1.5">{m.status === "pending" && m.email_verified_at ? <StatusPill status="new" label="Waiting" /> : m.status === "rejected" ? <StatusPill status="rejected" label="Declined" /> : m.status === "deleted" ? <StatusPill status="archived" label="Deleted" /> : m.status === "suspended" ? <StatusPill status="suspended" /> : m.email_verified_at ? <StatusPill status="approved" label="Active" /> : <StatusPill status="draft" label="Not confirmed" />}{flags > 0 && <StatusPill status="new" label={`${flags} to review`} />}</div></Td>
            </tr>
          );
        })}
      </Table>
      <Pagination page={r.page} totalPages={r.totalPages} basePath="/admin/rewards/members" params={f} />
    </>
  );
}
