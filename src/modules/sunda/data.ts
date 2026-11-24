import { createClient } from "@/lib/supabase/server";
import { monthStart, today } from "@/modules/core/format";

export async function getTargetProgress() {
  const supabase = await createClient();
  const start = monthStart();
  const [{ data: settings }, { data: orders }] = await Promise.all([
    supabase.from("settings").select("monthly_target").single(),
    supabase.from("sunda_orders").select("amount_paid").gte("order_date", start).neq("status", "cancelled"),
  ]);
  const target = Number(settings?.monthly_target ?? 0);
  const done = (orders ?? []).reduce((s, o) => s + Number(o.amount_paid), 0);
  const d = new Date(today() + "T00:00:00Z");
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  return { target, done, left: Math.max(target - done, 0), daysLeft: lastDay - d.getUTCDate() + 1 };
}

/** Quantity still at Sunda per product across all open orders. */
export async function getSundaRemaining(orderId?: string): Promise<Map<string, number>> {
  const supabase = await createClient();
  let q = supabase.from("v_sunda_balance").select("product_id, remaining");
  if (orderId) q = q.eq("order_id", orderId);
  const { data, error } = await q;
  if (error) throw error;
  const m = new Map<string, number>();
  // Over-collected lines (Sunda "overloads") count as 0, not as negative stock.
  for (const r of data) m.set(r.product_id, (m.get(r.product_id) ?? 0) + Math.max(Number(r.remaining), 0));
  return m;
}
