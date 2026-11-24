// Ghana is on UTC all year, so UTC dates are local dates.
export const today = () => new Date().toISOString().slice(0, 10);
export const monthStart = (d = today()) => d.slice(0, 8) + "01";

export const cedis = (n: number | string | null | undefined) =>
  "GH₵" + Number(n ?? 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** For headline figures where pesewas are noise. */
export const cedisWhole = (n: number | string | null | undefined) =>
  "GH₵" + Math.round(Number(n ?? 0)).toLocaleString("en-GH");

export const qty = (n: number | string | null | undefined) =>
  Number(n ?? 0).toLocaleString("en-GH", { maximumFractionDigits: 2 });

export const prettyDate = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const vanLocation = (salespersonId: string) => `van:${salespersonId}`;
