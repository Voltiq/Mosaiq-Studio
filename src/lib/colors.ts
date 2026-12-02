/* The colour tags a list can carry; shown as a dot. Decorative only. */

export const COLORS = ["violet", "blue", "teal", "green", "yellow", "orange", "red", "pink", "gray"] as const;
export type ColorName = (typeof COLORS)[number];

export const COLOR_VAR: Record<string, string> = {
  violet: "var(--accent-purple)",
  blue: "var(--accent-blue)",
  teal: "var(--accent-teal)",
  green: "var(--accent-lime)",
  yellow: "var(--accent-yellow)",
  orange: "var(--accent-orange)",
  red: "var(--accent-red)",
  pink: "var(--accent-magenta)",
  gray: "var(--accent-gray)",
};

export function colorVar(name: string): string {
  return COLOR_VAR[name] ?? COLOR_VAR.violet;
}

/** The next colour for a new list: the one used least so far. */
export function nextColor(used: string[]): string {
  const count = new Map<string, number>(COLORS.map((c) => [c, 0]));
  for (const u of used) count.set(u, (count.get(u) ?? 0) + 1);
  let best: string = COLORS[0];
  for (const c of COLORS) if ((count.get(c) ?? 0) < (count.get(best) ?? 0)) best = c;
  return best;
}
