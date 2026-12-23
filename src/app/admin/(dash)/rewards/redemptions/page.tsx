import Link from "next/link";
import { AdminHeader, ConfigWarning, FilterBar, filterInput, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { Pagination } from "@/components/ui/Pagination";
import { requireAdminPage } from "@/lib/auth";
import { points, REDEMPTION_STATUS, rupees } from "@/lib/rewards/config";
import { isEncryptionConfigured } from "@/lib/rewards/crypto";
import { createSessionClient } from "@/lib/supabase/server";
import { firstParam, formatDateTime, toInt } from "@/lib/utils";

export const metadata = { title: "Redemptions" };
const SIZE = 25;

export default async function Redemptions({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("rewards");
  const sp = await searchParams;
  const status = firstParam(sp.status) ?? "";
  const page = Math.max(1, toInt(firstParam(sp.page), 1));
  const db = await createSessionClient();
  let q = db.from("redemption_requests").select("id, reference, points, value_inr, rate_was_final, status, created_at, option:redemption_options(label), gift:gift_items(name), member:members(full_name, company)", { count: "exact" });
  if (status in REDEMPTION_STATUS) q = q.eq("status", status);
  else if (status !== "all") q = q.in("status", ["requested", "under_review", "approved", "processing"]);
  const { data, count } = await q.order("created_at", { ascending: status !== "" }).range((page - 1) * SIZE, page * SIZE - 1);
  return (
    <>
      <AdminHeader title="Redemptions" description="Review each request, approve it, pay or send it, then complete it. Points stay on hold until then." />
      {!isEncryptionConfigured() && <ConfigWarning>Bank transfers aren&apos;t offered to members because REWARDS_ENCRYPTION_KEY isn&apos;t set on the server. See docs/REWARDS.md.</ConfigWarning>}
      <FilterBar action="/admin/rewards/redemptions">
        <label className="text-xs font-semibold text-muted">Status<br />
          <select name="status" defaultValue={status} className={filterInput}><option value="">Open requests</option><option value="all">All requests</option>{Object.entries(REDEMPTION_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
      </FilterBar>
      <Table head={["Request", "Member", "Option", "Points", "Value", "Requested", "Status"]} empty={!data?.length}>
        {data?.map((r) => (
          <tr key={r.id} className="hover:bg-paper/50">
            <Td><Link href={`/admin/rewards/redemptions/${r.id}`} className="font-semibold text-brand hover:underline">{r.reference}</Link></Td>
            <Td>{r.member?.full_name}<br /><span className="text-xs text-muted">{r.member?.company}</span></Td>
            <Td className="text-xs">{r.option?.label}{r.gift && <><br />{r.gift.name}</>}</Td>
            <Td className="font-semibold tabular-nums">{points(r.points)}</Td>
            <Td className="text-xs tabular-nums">{r.gift ? "" : <>{rupees(r.value_inr)}{!r.rate_was_final && <><br /><span className="text-muted">placeholder rate</span></>}</>}</Td>
            <Td className="whitespace-nowrap text-xs">{formatDateTime(r.created_at)}</Td>
            <Td><StatusPill status={r.status === "requested" ? "new" : r.status} label={REDEMPTION_STATUS[r.status]} /></Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / SIZE))} basePath="/admin/rewards/redemptions" params={{ status: status || undefined }} />
    </>
  );
}
