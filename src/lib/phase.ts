/**
 * Moon-phase markers. The site numbers nothing: sections, projects and roles
 * are marked by the moon waxing from a thin crescent to full instead.
 *
 * `lit` is the illuminated fraction, 0 (new) to 1 (full). The lit side is on
 * the right, as for a waxing moon seen from the northern hemisphere.
 */
export const PHASE_R = 10;
const C = 12;

export function phasePath(lit: number): string {
  const f = Math.min(1, Math.max(0, lit));
  if (f <= 0.001) return '';
  const r = PHASE_R;
  const rx = Math.abs(1 - 2 * f) * r;
  // Right limb from top to bottom, then the terminator back up.
  // Crescent: terminator bows right (sweep 0). Gibbous: bows left (sweep 1).
  const sweep = f > 0.5 ? 1 : 0;
  return `M${C} ${C - r}A${r} ${r} 0 0 1 ${C} ${C + r}A${rx.toFixed(2)} ${r} 0 0 ${sweep} ${C} ${C - r}Z`;
}

/** Waxing fraction for item `i` (0-based) of `n`: the last one is full. */
export const phaseFor = (i: number, n: number) => (n <= 1 ? 1 : 0.14 + (0.86 * i) / (n - 1));
