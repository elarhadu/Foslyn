import { AGE_BUCKETS, getDebtors } from "@/modules/customers/data";
import { prettyPhone, today } from "@/modules/core/format";

const cell = (v: string | number | null) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

/** The debtors list as a spreadsheet, for the month-end accounts review. */
export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams.get("sp") ?? "";
  const debtors = (await getDebtors()).filter((d) => !sp || (sp === "none" ? !d.salesperson_id : d.salesperson_id === sp));
  const rows = [["Visit code", "Customer", "Phone", "Salesperson", ...AGE_BUCKETS.map((b) => `${b} (GHS)`), "Total owed (GHS)", "Last payment"]];
  for (const d of debtors) {
    rows.push([d.code ?? "", d.name, prettyPhone(d.phone), d.salesperson ?? "", ...d.buckets.map((v) => v.toFixed(2)), d.balance.toFixed(2), d.lastPayment ?? ""]);
  }
  return new Response(rows.map((r) => r.map(cell).join(",")).join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="debtors-${today()}.csv"`,
    },
  });
}
