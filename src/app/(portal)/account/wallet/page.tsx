import { Card, Empty, PageTitle, Progress, Stat } from "@/components/account/AccountUI";
import { TransactionList } from "@/components/account/TransactionList";
import { Pagination } from "@/components/ui/Pagination";
import { requireMember } from "@/lib/member-auth";
import { points, REWARDS } from "@/lib/rewards/config";
import { getTransactions, getWallet } from "@/lib/rewards/member-data";
import { getRewardsConfig } from "@/lib/rewards/server";
import { formatDate, toInt } from "@/lib/utils";

export const metadata = { title: "Wallet" };
const PAGE_SIZE = 20;

export default async function WalletPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const member = await requireMember();
  const page = toInt((await searchParams).page, 1);
  const [config, w, tx] = await Promise.all([getRewardsConfig(), getWallet(member.id), getTransactions(member.id, page, PAGE_SIZE)]);
  const goal = config?.settings.redemption_threshold ?? 0;
  const months = config?.settings.expiry_months;
  return (
    <div className="space-y-6">
      <PageTitle title={`${REWARDS.currency} wallet`} description={months ? `Points expire ${months} months after they are credited. The oldest points are used first.` : "Points don't currently expire. If that changes, it will be announced here and in the terms."} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Stat label="Available" value={points(w.available)} />
        <Stat label="Pending" value={points(w.pending)} hint="Waiting for confirmation" />
        <Stat label="Total earned" value={points(w.earned)} />
        <Stat label="Redeemed" value={points(w.redeemed)} />
        <Stat label="On hold" value={points(w.held)} hint="Open redemption requests" />
        <Stat label="Reversed or expired" value={points(w.reversed + w.expired)} />
      </div>
      {goal > 0 && (
        <Card>
          <div className="mb-2 flex justify-between text-sm"><span className="font-semibold">Redemption goal: {points(goal)}</span><span className="tabular-nums text-muted">{points(Math.max(0, w.available))} of {points(goal)}</span></div>
          <Progress percent={(w.available / goal) * 100} label="Progress to redemption" />
        </Card>
      )}
      {w.pendingItems.length > 0 && (
        <Card title="Pending">
          <ul className="divide-y divide-line">
            {w.pendingItems.map((p) => (
              <li key={p.source_id} className="flex justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"><span>{p.description}<span className="block text-xs text-muted">{formatDate(p.created_at)}</span></span><span className="font-display font-bold tabular-nums text-muted">{points(p.points)}</span></li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">Pending points are added only if the activity is confirmed and within the programme&apos;s limits.</p>
        </Card>
      )}
      <Card title="Transaction history">
        {tx.rows.length ? <TransactionList rows={tx.rows} /> : <Empty>Points you earn will be listed here.</Empty>}
        <Pagination page={page} totalPages={Math.max(1, Math.ceil(tx.total / PAGE_SIZE))} basePath="/account/wallet" params={{}} />
      </Card>
    </div>
  );
}
