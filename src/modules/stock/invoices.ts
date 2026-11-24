import { createClient } from "@/lib/supabase/server";

export const invoiceNumber = (date: string, salespersonId: string) =>
  `INV-${date.replaceAll("-", "")}-${salespersonId.slice(0, 4).toUpperCase()}`;

/**
 * One invoice per salesperson per day, built from that day's issues and returns, at the price
 * recorded when the stock moved (older rows without one fall back to today's price).
 */
export async function getInvoice(salespersonId: string, date: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stock_movements")
    .select("product_id, qty, type, unit_price, products(name, unit, price)")
    .eq("salesperson_id", salespersonId)
    .eq("movement_date", date)
    .in("type", ["issue", "return"]);
  if (error) throw error;

  type M = {
    product_id: string;
    qty: number;
    type: string;
    unit_price: number | null;
    products: { name: string; unit: string; price: number };
  };
  // A product issued at two prices on one day (a price change mid-day) gets a line per price.
  const byPrice = new Map<string, { key: string; name: string; unit: string; price: number; issued: number; returned: number }>();
  for (const m of data as unknown as M[]) {
    const price = Number(m.unit_price ?? m.products.price);
    const key = `${m.product_id}|${price}`;
    const line = byPrice.get(key) ?? { key, name: m.products.name, unit: m.products.unit, price, issued: 0, returned: 0 };
    if (m.type === "issue") line.issued += Number(m.qty);
    else line.returned += Number(m.qty);
    byPrice.set(key, line);
  }
  const lines = [...byPrice.values()]
    .map((l) => ({ ...l, net: l.issued - l.returned, amount: (l.issued - l.returned) * l.price }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0) };
}
