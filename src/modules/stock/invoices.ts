import { createClient } from "@/lib/supabase/server";

export const invoiceNumber = (date: string, salespersonId: string) =>
  `INV-${date.replaceAll("-", "")}-${salespersonId.slice(0, 4).toUpperCase()}`;

/** One invoice per salesperson per day, built from that day's issues and returns. */
export async function getInvoice(salespersonId: string, date: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stock_movements")
    .select("product_id, qty, type, products(name, unit, price)")
    .eq("salesperson_id", salespersonId)
    .eq("movement_date", date)
    .in("type", ["issue", "return"]);
  if (error) throw error;

  type M = { product_id: string; qty: number; type: string; products: { name: string; unit: string; price: number } };
  const byProduct = new Map<string, { name: string; unit: string; price: number; issued: number; returned: number }>();
  for (const m of data as unknown as M[]) {
    const line = byProduct.get(m.product_id) ?? { ...m.products, price: Number(m.products.price), issued: 0, returned: 0 };
    if (m.type === "issue") line.issued += Number(m.qty);
    else line.returned += Number(m.qty);
    byProduct.set(m.product_id, line);
  }
  const lines = [...byProduct.values()]
    .map((l) => ({ ...l, net: l.issued - l.returned, amount: (l.issued - l.returned) * l.price }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0) };
}
