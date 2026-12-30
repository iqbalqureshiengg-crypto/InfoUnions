import type { ChartDay } from "@/lib/vendor-plan";
import { cn, formatDate } from "@/lib/utils";

const short = (d: string) => formatDate(`${d}T00:00:00+05:30`, { year: undefined });

/** Daily visitors as bars. Without numbers (Free plan) only the shape is drawn. */
export function VisitorChart({ days, exact }: { days: ChartDay[]; exact: boolean }) {
  const max = Math.max(...days.map((d) => d.visitors ?? 0));
  const ticks = days.map((_, i) => i).filter((i) => (days.length - 1 - i) % 7 === 0);
  return (
    <div>
      <div className="flex gap-3">
        {exact && <div aria-hidden className="flex h-44 flex-col justify-between text-right text-xs tabular-nums text-muted"><span className="-mt-2">{max}</span><span className="-mb-2">0</span></div>}
        <div role="img" aria-label={exact ? "Visitors on each day. The numbers are in the table below." : "Visitors on each day, without numbers."} className="flex h-44 min-w-0 flex-1 items-stretch border-b border-line bg-[linear-gradient(to_bottom,var(--color-line)_1px,transparent_1px)] bg-[length:100%_50%]">
          {days.map((d, i) => (
            <div key={d.day} className="group relative flex flex-1 items-end justify-center px-px hover:bg-paper">
              <div className={cn("w-full max-w-4 rounded-t bg-brand", d.level === 0 && "bg-transparent")} style={{ height: `${d.level}%` }} />
              <span className={cn("pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs text-white group-hover:block", i < days.length / 4 ? "left-0" : i > days.length * 0.75 ? "right-0" : "left-1/2 -translate-x-1/2")}>
                {short(d.day)}{exact && <strong className="ml-1.5">{d.visitors}</strong>}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className={cn("relative mt-2 h-4 text-xs text-muted", exact && "ml-6")}>
        {ticks.map((i) => <span key={i} className={cn("absolute whitespace-nowrap", i === days.length - 1 ? "right-0" : "-translate-x-1/2")} style={i === days.length - 1 ? undefined : { left: `${((i + 0.5) / days.length) * 100}%` }}>{short(days[i].day)}</span>)}
      </div>
      {exact && (
        <details className="mt-5 text-sm">
          <summary className="cursor-pointer font-semibold text-brand">Show as a table</summary>
          <table className="mt-3 w-full max-w-xs text-left">
            <thead className="text-xs text-muted"><tr><th className="py-1 font-semibold">Day</th><th className="py-1 text-right font-semibold">Visitors</th></tr></thead>
            <tbody className="divide-y divide-line">{[...days].reverse().map((d) => <tr key={d.day}><td className="py-1.5">{short(d.day)}</td><td className="py-1.5 text-right tabular-nums">{d.visitors}</td></tr>)}</tbody>
          </table>
        </details>
      )}
    </div>
  );
}
