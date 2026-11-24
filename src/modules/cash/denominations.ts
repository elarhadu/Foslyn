// Ghana cedi notes and coins (GH₵2 and GH₵1 exist as both; count them together).
export const DENOMINATIONS = [200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1] as const;

export const denominationLabel = (d: number) => (d >= 1 ? `GH₵${d}` : `${Math.round(d * 100)}Gp`);

export function totalOf(counts: Record<string, number>) {
  // Work in pesewas to avoid floating point drift.
  return DENOMINATIONS.reduce((s, d) => s + Math.round(d * 100) * (counts[String(d)] || 0), 0) / 100;
}
