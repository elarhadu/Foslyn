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

/** Ghana numbers are stored as +233XXXXXXXXX; shown as 024 123 4567. */
export const prettyPhone = (p: string | null | undefined) => {
  if (!p) return "";
  const local = p.startsWith("+233") ? "0" + p.slice(4) : p;
  return local.length === 10 ? `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}` : local;
};
export const telHref = (p: string) => `tel:${p}`;
export const whatsappHref = (p: string) => `https://wa.me/${p.replace(/\D/g, "")}`;
