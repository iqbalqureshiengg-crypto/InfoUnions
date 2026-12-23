import Link from "next/link";
import { AdminHeader, FilterBar, filterInput, Table, Td } from "@/components/admin/AdminUI";
import { Pagination } from "@/components/ui/Pagination";
import { actorNames } from "@/lib/admin/rewards";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { firstParam, formatDateTime, toInt } from "@/lib/utils";

export const metadata = { title: "Activity log" };
const SIZE = 50;
const WHO: Record<string, string> = { staff: "Team", vendor: "Vendor", member: "Member", system: "System" };

export default async function Audit({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("rewards");
  const sp = await searchParams;
  const who = firstParam(sp.who) ?? "";
  const page = Math.max(1, toInt(firstParam(sp.page), 1));
  let q = (await createSessionClient()).from("reward_audit_logs").select("*", { count: "exact" });
  if (who in WHO) q = q.eq("actor_type", who);
  const { data, count } = await q.order("id", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  const names = await actorNames([...(data ?? []).map((l) => l.actor_id), ...(data ?? []).map((l) => l.member_id)]);
  return (
    <>
      <AdminHeader title="Activity log" description="Every decision and rule change in the rewards programme. Nobody can edit or delete entries." />
      <FilterBar action="/admin/rewards/audit"><label className="text-xs font-semibold text-muted">Done by<br /><select name="who" defaultValue={who} className={filterInput}><option value="">Anyone</option>{Object.entries(WHO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label></FilterBar>
      <Table head={["When", "Who", "What", "Member", "Reason and details"]} empty={!data?.length}>
        {data?.map((l) => {
          const details = l.details && Object.keys(l.details).length ? JSON.stringify(l.details) : "";
          return (
            <tr key={l.id}>
              <Td className="whitespace-nowrap text-xs">{formatDateTime(l.created_at)}</Td>
              <Td className="text-sm">{names.get(l.actor_id ?? "") ?? WHO[l.actor_type]}<br /><span className="text-xs text-muted">{WHO[l.actor_type]}</span></Td>
              <Td className="text-sm">{l.action.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}</Td>
              <Td className="text-sm">{l.member_id && <Link href={`/admin/rewards/members/${l.member_id}`} className="text-brand hover:underline">{names.get(l.member_id) ?? "Open"}</Link>}</Td>
              <Td className="max-w-md text-xs">{l.reason}{details && <span className="block break-words text-muted">{details.slice(0, 400)}</span>}</Td>
            </tr>
          );
        })}
      </Table>
      <Pagination page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / SIZE))} basePath="/admin/rewards/audit" params={{ who: who || undefined }} />
    </>
  );
}
