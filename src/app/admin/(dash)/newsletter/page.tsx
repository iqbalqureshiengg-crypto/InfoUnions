import { Download } from "lucide-react";
import { AdminHeader, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { setSubscriberStatus } from "@/app/admin/actions/audience";

export const metadata = { title: "Newsletter" };

export default async function NewsletterAdmin() {
  await requireAdminPage("newsletter");
  const db = await createSessionClient();
  const [{ data }, { count }] = await Promise.all([
    db.from("newsletter_subscribers").select("*").order("created_at", { ascending: false }).limit(1000),
    db.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "subscribed"),
  ]);
  return (
    <>
      <AdminHeader
        title="Newsletter subscribers"
        description={`${count ?? 0} active subscribers. Export the list to import it into your newsletter tool.`}
        actions={<a href="/api/admin/newsletter/export" className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold"><Download className="h-4 w-4" /> Export CSV</a>}
      />
      <Table head={["Email", "Source", "Subscribed", "Status", ""]} empty={!data?.length}>
        {(data ?? []).map((s) => (
          <tr key={s.id}>
            <Td className="font-medium">{s.email}</Td>
            <Td className="text-xs">{s.source}</Td>
            <Td className="text-xs">{formatDateTime(s.created_at)}</Td>
            <Td><StatusPill status={s.status} /></Td>
            <Td>
              <form action={setSubscriberStatus.bind(null, s.id, s.status !== "subscribed")}>
                <button className="text-xs font-semibold text-muted hover:text-brand">{s.status === "subscribed" ? "Mark unsubscribed" : "Resubscribe"}</button>
              </form>
            </Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
