import { Status } from "@/components/account/AccountUI";
import { PointsCoin } from "@/components/rewards/InfoPoints";
import { REDEMPTION_STATUS, signedPoints } from "@/lib/rewards/config";
import { cn, formatDateTime } from "@/lib/utils";

type Row = { id: string; reference: string; description: string; points: number; status: string; created_at: string };

export function TransactionList({ rows }: { rows: Row[] }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((t) => (
        <li key={t.id} className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
          <div className="flex min-w-0 items-start gap-3">
            <PointsCoin className={cn("mt-0.5 h-7 w-7", t.points < 0 && "opacity-40 grayscale")} />
            <div className="min-w-0">
            <p className="break-words text-sm font-semibold">{t.description}</p>
            <p className="mt-0.5 text-xs text-muted">{formatDateTime(t.created_at)} · {t.reference}</p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className={cn("font-display font-bold tabular-nums", t.points < 0 && "text-stone", t.status === "reversed" && "line-through")}>{signedPoints(t.points)}</p>
            <div className="mt-1"><Status value={t.status} label={REDEMPTION_STATUS[t.status]} /></div>
          </div>
        </li>
      ))}
    </ul>
  );
}
