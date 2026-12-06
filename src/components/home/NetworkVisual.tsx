import { LogoSymbol } from "@/components/brand/Logo";

/**
 * Decorative "ecosystem" illustration for the homepage hero: the iU symbol at
 * the centre, connected to the groups InfoUnions brings together.
 * Purely illustrative — it contains no numbers or claims.
 */
const nodes = [
  { label: "CIOs", x: 50, y: 8 },
  { label: "CISOs", x: 90, y: 30 },
  { label: "CTOs", x: 90, y: 72 },
  { label: "Solution Providers", x: 50, y: 94 },
  { label: "Enterprise Buyers", x: 10, y: 72 },
  { label: "Technology Innovators", x: 10, y: 30 },
];

export function NetworkVisual() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[520px]" aria-hidden>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#C61000" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#C61000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="51" r="34" fill="url(#glow)" />
        <circle cx="50" cy="51" r="42" fill="none" stroke="white" strokeOpacity="0.08" strokeWidth="0.3" />
        <circle cx="50" cy="51" r="28" fill="none" stroke="white" strokeOpacity="0.12" strokeWidth="0.3" strokeDasharray="1 1.5" />
        {nodes.map((n, i) => (
          <g key={n.label}>
            <line x1="50" y1="51" x2={n.x} y2={n.y} stroke="white" strokeOpacity="0.18" strokeWidth="0.25" />
            <line x1={n.x} y1={n.y} x2={nodes[(i + 1) % nodes.length].x} y2={nodes[(i + 1) % nodes.length].y} stroke="white" strokeOpacity="0.06" strokeWidth="0.25" />
            <circle cx={n.x} cy={n.y} r="1.4" fill="#C61000">
              <animate attributeName="r" values="1.2;1.9;1.2" dur={`${3 + i * 0.4}s`} repeatCount="indefinite" />
            </circle>
            <circle cx={n.x} cy={n.y} r="3.2" fill="none" stroke="#C61000" strokeOpacity="0.4" strokeWidth="0.25" />
          </g>
        ))}
      </svg>
      {nodes.map((n) => (
        <span
          key={n.label}
          className="absolute -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[0.7rem] font-semibold tracking-wide text-white/85 backdrop-blur sm:text-xs"
          style={{ left: `${n.x}%`, top: `${n.y + (n.y > 50 ? 4.5 : -9)}%` }}
        >
          {n.label}
        </span>
      ))}
      <div className="absolute left-1/2 top-[51%] flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-3xl border border-white/10 bg-ink/80 shadow-2xl backdrop-blur sm:h-32 sm:w-32">
        <LogoSymbol reversed className="h-14 w-auto sm:h-16" title="" />
      </div>
    </div>
  );
}
