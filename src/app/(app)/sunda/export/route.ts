import { getOrderSummaries } from "@/modules/sunda/orders";
import { today } from "@/modules/core/format";

const cell = (v: string | number | null) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

/** One row per order line, for the accounts spreadsheets. */
export async function GET() {
  const orders = await getOrderSummaries();
  const rows = [["Order ID", "Order date", "Status", "Amount paid (GHS)", "Product", "Ordered", "Collected", "At Sunda"]];
  for (const o of orders) {
    for (const l of o.lines) {
      rows.push([o.sunda_ref, o.order_date, o.stage, String(o.amount_paid), l.name, String(l.ordered), String(l.collected), String(Math.max(l.remaining, 0))]);
    }
  }
  return new Response(rows.map((r) => r.map(cell).join(",")).join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sunda-orders-${today()}.csv"`,
    },
  });
}
