/**
 * REYS brand artwork as plain SVG strings, shared by the React components (Logo.tsx),
 * the favicon (app/icon.svg) and scripts/brand.mts, which renders the PNG icons.
 *
 * Two pieces:
 *  - crest: the full round badge, in the spirit of a league crest (ring lettering
 *    "SOCCER LEAGUE · MANAGEMENT SYSTEM", REYS in the centre, gold rule, EST. 2026).
 *  - mark: the compact badge (ring + R) for small sizes, where lettering can't be read.
 */

export const BRAND = {
  ink: "#111111",
  paper: "#ffffff",
  gold: "#c8a23a",
  est: "EST. 2026",
} as const;

/** The R monogram on a 48 grid (centred on 24,24 by the mark's transform). */
export const MARK_R =
  "M12.5 13H23.2a7.2 7.2 0 0 1 3.1 13.7L32 37h-6.1l-5.2-9.6h-2.6V37h-5.6Z M18.1 17.7v5.1h4.9a2.55 2.55 0 0 0 0-5.1Z";

const R_IN_RING = `translate(24 24) scale(0.86) translate(-22.25 -25)`;

/** Compact mark. `mono` draws it in currentColor with the ring and R cut out (for dark or tinted spots). */
export function markSvg({ mono = false, title }: { mono?: boolean; title?: string } = {}) {
  const t = title ? `<title>${title}</title>` : "";
  const a = title ? `role="img" aria-label="${title}"` : `aria-hidden="true"`;
  if (mono) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" ${a}>${t}<mask id="reys-mark-cut"><circle cx="24" cy="24" r="24" fill="#fff"/><circle cx="24" cy="24" r="19.6" fill="none" stroke="#000" stroke-width="1.6"/><path d="${MARK_R}" transform="${R_IN_RING}" fill="#000" fill-rule="evenodd"/></mask><circle cx="24" cy="24" r="24" fill="currentColor" mask="url(#reys-mark-cut)"/></svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" ${a}>${t}<circle cx="24" cy="24" r="24" fill="${BRAND.ink}"/><circle cx="24" cy="24" r="19.6" fill="none" stroke="${BRAND.gold}" stroke-width="1.6"/><path d="${MARK_R}" transform="${R_IN_RING}" fill="${BRAND.paper}" fill-rule="evenodd"/></svg>`;
}

/** A small soccer ball: outline, centre pentagon and five seams, centred on (cx, cy). */
function ball(cx: number, cy: number, r: number, color: string) {
  const p = (deg: number, k: number) => {
    const a = deg * (Math.PI / 180);
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k].map((v) => v.toFixed(2)).join(",");
  };
  const pent: string[] = [];
  const seams: string[] = [];
  const patches: string[] = [];
  for (let i = 0; i < 5; i++) {
    const d = -90 + i * 72;
    pent.push(p(d, 0.4));
    seams.push(`M${p(d, 0.4)}L${p(d, 1)}`);
    // Dark rim patch between neighbouring seams, clipped by the ball's outline.
    patches.push(`<polygon points="${p(d + 36, 0.74)} ${p(d + 14, 1.08)} ${p(d + 58, 1.08)}" fill="${color}"/>`);
  }
  const sw = (r * 0.09).toFixed(2);
  const clip = `reys-ball-${cx}-${cy}`;
  return `<clipPath id="${clip}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><g clip-path="url(#${clip})">${patches.join("")}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}"/><polygon points="${pent.join(" ")}" fill="${color}"/><path d="${seams.join("")}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;
}

/**
 * Full crest on a 512 grid. Lettering uses the display font (Jost); `font` lets the PNG
 * script point at a loaded copy. `onDark` adds a faint outer hairline so the badge
 * separates from a black background.
 */
export function crestSvg({
  title,
  onDark = false,
  font = "var(--font-display), Jost, Futura, 'Helvetica Neue', Arial, sans-serif",
}: { title?: string; onDark?: boolean; font?: string } = {}) {
  const { ink, paper, gold, est } = BRAND;
  const t = title ? `<title>${title}</title>` : "";
  const a = title ? `role="img" aria-label="${title}"` : `aria-hidden="true"`;
  const ring = `font-family="${font}" font-weight="700" letter-spacing="0.2em"`;
  const dark = onDark ? `<circle cx="256" cy="256" r="254" fill="none" stroke="${paper}" stroke-opacity="0.22" stroke-width="3"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" ${a}>${t}
<defs>
  <path id="reys-crest-top" d="M60 256A196 196 0 0 1 452 256"/>
  <path id="reys-crest-bottom" d="M24 256A232 232 0 0 0 488 256"/>
</defs>
<circle cx="256" cy="256" r="252" fill="${ink}"/>${dark}
<circle cx="256" cy="256" r="241" fill="none" stroke="${gold}" stroke-opacity="0.55" stroke-width="2"/>
<text ${ring} font-size="40" fill="${paper}" text-anchor="middle"><textPath href="#reys-crest-top" startOffset="50%">SOCCER LEAGUE</textPath></text>
<text ${ring} font-size="31" fill="${gold}" text-anchor="middle"><textPath href="#reys-crest-bottom" startOffset="50%">MANAGEMENT SYSTEM</textPath></text>
<circle cx="40" cy="256" r="7" fill="${gold}"/><circle cx="472" cy="256" r="7" fill="${gold}"/>
<circle cx="256" cy="256" r="176" fill="${gold}"/>
<circle cx="256" cy="256" r="168" fill="${paper}"/>
${ball(256, 150, 25, ink)}
<text x="256" y="292" font-family="${font}" font-weight="700" font-size="104" letter-spacing="0.04em" fill="${ink}" text-anchor="middle">REYS</text>
<rect x="176" y="312" width="160" height="6" fill="${gold}"/>
<text x="256" y="360" font-family="${font}" font-weight="700" font-size="27" letter-spacing="0.24em" fill="${ink}" text-anchor="middle">${est}</text>
</svg>`;
}
