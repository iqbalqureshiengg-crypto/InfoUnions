/**
 * Official InfoUnions logo components.
 *
 * The shapes, colours, text and proportions are copied unchanged from the
 * original files in /public/brand. Two web optimisations only:
 *  1. The logo is drawn inline (not as an <img>), so its wordmark uses the
 *     Montserrat font loaded by the website. As an <img>, an SVG cannot use
 *     web fonts and would fall back to Arial on most computers.
 *  2. The white background rectangle and outer padding are left out, so the
 *     logo sits cleanly on white and light-neutral backgrounds. Nothing is
 *     stretched: the viewBox keeps the original 1:1 coordinate system.
 */
import { BRAND } from "@/lib/brand";
import { SYMBOL_U_PATH } from "./symbol";

const RED = "#C61000";
const BLACK = "#111111";
const LIGHT = "#F6F3EE";

const fontFamily = "var(--font-montserrat), Montserrat, Poppins, Arial, sans-serif";

export function LogoHorizontal({
  className,
  showTagline = true,
  title = `${BRAND.name}: ${BRAND.tagline.toLowerCase()}`,
}: {
  className?: string;
  showTagline?: boolean;
  title?: string;
}) {
  // Original artboard is 600×160; content spans roughly x 40–480, y 30–130.
  const viewBox = showTagline ? "36 26 452 96" : "36 26 452 80";
  return (
    <svg viewBox={viewBox} className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <title>{title}</title>
      <g transform="translate(40,30) scale(1)">
        <rect x="0" y="0" width="20" height="20" rx="4" fill={RED} />
        <path d={SYMBOL_U_PATH} fill={BLACK} />
      </g>
      <text x="150" y="88" fontSize="52" fill={BLACK} style={{ fontFamily }}>
        <tspan fontWeight="400">{BRAND.wordmark[0]}</tspan>
        <tspan fontWeight="700" fill={RED}>
          {BRAND.wordmark[1]}
        </tspan>
      </text>
      {showTagline && (
        <text x="152" y="114" fontSize="12" fontWeight="500" letterSpacing="2.6" fill="#55514B" style={{ fontFamily }}>
          {BRAND.tagline}
        </text>
      )}
    </svg>
  );
}

/** The iU symbol. Use `reversed` on dark backgrounds. */
export function LogoSymbol({ className, reversed = false, title = BRAND.name }: { className?: string; reversed?: boolean; title?: string }) {
  return (
    <svg viewBox="0 0 80 100" className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <title>{title}</title>
      <rect x="0" y="0" width="20" height="20" rx="4" fill={RED} />
      <path d={SYMBOL_U_PATH} fill={reversed ? LIGHT : BLACK} />
    </svg>
  );
}
