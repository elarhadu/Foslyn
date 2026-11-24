import { createClient } from "@/lib/supabase/server";
import { cedis, monthStart, qty, today } from "@/modules/core/format";

type Movement = {
  product_id: string;
  qty: number;
  from_location: string;
  to_location: string;
  type: string;
  movement_date: string;
};

const isStock = (loc: string) => loc === "warehouse" || loc.startsWith("van:");
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const pctChange = (now: number, before: number) => (before > 0 ? ((now - before) / before) * 100 : null);

export type Period = { label: string; stockIn: number; stockOut: number };

/** Stock in = received from Sunda; stock out = issued to vans (net of returns) + shop sales. */
function bucket(movements: Movement[], periods: { label: string; from: string; to: string }[]): Period[] {
  return periods.map((p) => {
    let stockIn = 0;
    let stockOut = 0;
    for (const m of movements) {
      if (m.movement_date < p.from || m.movement_date > p.to) continue;
      const q = Number(m.qty);
      if (m.type === "pickup") stockIn += q;
      else if (m.type === "issue" || m.type === "instore_sale") stockOut += q;
      else if (m.type === "return") stockOut -= q;
    }
    return { label: p.label, stockIn, stockOut: Math.max(stockOut, 0) };
  });
}

function lastMonths(n: number) {
  const d = new Date(today() + "T00:00:00Z");
  return Array.from({ length: n }, (_, i) => {
    const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - (n - 1 - i), 1));
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
    return {
      label: start.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
      from: start.toISOString().slice(0, 10),
      to: end.toISOString().slice(0, 10),
    };
  });
}

function lastWeeks(n: number) {
  const t = today();
  const dow = (new Date(t + "T00:00:00Z").getUTCDay() + 6) % 7; // Monday = 0
  const thisMonday = addDays(t, -dow);
  return Array.from({ length: n }, (_, i) => {
    const from = addDays(thisMonday, -7 * (n - 1 - i));
    return {
      label: new Date(from + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
      from,
      to: addDays(from, 6),
    };
  });
}

export type Activity = { kind: "pickup" | "issue" | "return" | "sale" | "cash" | "count" | "order"; title: string; detail: string; at: string; href: string };

export async function getDashboard() {
  const supabase = await createClient();
  const t = today();
  const mStart = monthStart();
  const lastMonthStart = monthStart(addDays(mStart, -1));
  const sameDayLastMonth = addDays(lastMonthStart, Number(t.slice(8, 10)) - 1);

  const [
    { data: products },
    { data: movements },
    { data: balances },
    { data: sunda },
    { data: settings },
    { data: orders },
    { data: shortages },
    { data: sundaBalance },
    { data: sales },
    { data: cashUps },
    { data: counts },
    { data: salespeople },
    waiting,
  ] = await Promise.all([
    supabase.from("products").select("id, name, unit, price, reorder_level").eq("active", true),
    supabase.from("stock_movements").select("product_id, qty, from_location, to_location, type, movement_date").gte("movement_date", lastMonths(9)[0].from),
    supabase.from("v_stock_balance").select("product_id, location, qty"),
    supabase.from("sunda_orders").select("amount_paid, order_date").gte("order_date", lastMonthStart).neq("status", "cancelled"),
    supabase.from("settings").select("monthly_target").single(),
    supabase.from("sunda_orders").select("id, sunda_ref, amount_paid, created_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("cash_ups").select("difference").eq("status", "open").lt("difference", 0),
    supabase.from("v_sunda_balance").select("product_id, remaining"),
    supabase.from("instore_sales").select("id, customer_name, total, created_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("cash_ups").select("id, difference, created_at, salespeople(name)").order("created_at", { ascending: false }).limit(5),
    supabase.from("stock_counts").select("id, created_at, stock_count_lines(variance)").order("created_at", { ascending: false }).limit(3),
    supabase.from("salespeople").select("id, name"),
    supabase.from("sunda_orders").select("id", { count: "exact", head: true }).eq("status", "placed"),
  ]);

  const recent = await supabase
    .from("stock_movements")
    .select("type, qty, salesperson_id, pickup_id, created_at, pickups(waybill_no)")
    .in("type", ["pickup", "issue", "return"])
    .order("created_at", { ascending: false })
    .limit(60);

  const productList = products ?? [];
  const price = new Map(productList.map((p) => [p.id, Number(p.price)]));
  const moves = (movements ?? []) as Movement[];

  // ── KPI: stock value on hand (warehouse + vans, at salesperson price), vs start of month
  const valueNow = (balances ?? []).reduce((s, b) => s + Number(b.qty) * (price.get(b.product_id) ?? 0), 0);
  const changeThisMonth = moves
    .filter((m) => m.movement_date >= mStart)
    .reduce((s, m) => {
      const v = Number(m.qty) * (price.get(m.product_id) ?? 0);
      return s + (isStock(m.to_location) ? v : 0) - (isStock(m.from_location) ? v : 0);
    }, 0);
  const valueAtMonthStart = valueNow - changeThisMonth;

  // ── KPI: bought from Sunda this month vs the same days last month
  const boughtNow = (sunda ?? []).filter((o) => o.order_date >= mStart).reduce((s, o) => s + Number(o.amount_paid), 0);
  const boughtBefore = (sunda ?? [])
    .filter((o) => o.order_date < mStart && o.order_date <= sameDayLastMonth)
    .reduce((s, o) => s + Number(o.amount_paid), 0);

  // ── Stock levels for alerts and low-stock KPI
  const warehouse = new Map<string, number>();
  for (const b of balances ?? []) if (b.location === "warehouse") warehouse.set(b.product_id, Number(b.qty));
  const atSunda = new Map<string, number>();
  for (const b of sundaBalance ?? []) atSunda.set(b.product_id, (atSunda.get(b.product_id) ?? 0) + Math.max(Number(b.remaining), 0));
  const low = productList.filter(
    (p) => Number(p.reorder_level) > 0 && (warehouse.get(p.id) ?? 0) + (atSunda.get(p.id) ?? 0) <= Number(p.reorder_level),
  );
  const outOfStock = productList.filter((p) => (warehouse.get(p.id) ?? 0) <= 0);

  // ── Top products this month by stock out
  const out = new Map<string, number>();
  for (const m of moves) {
    if (m.movement_date < mStart) continue;
    const sign = m.type === "issue" || m.type === "instore_sale" ? 1 : m.type === "return" ? -1 : 0;
    if (sign) out.set(m.product_id, (out.get(m.product_id) ?? 0) + sign * Number(m.qty));
  }
  const top = productList
    .map((p) => ({ ...p, out: out.get(p.id) ?? 0, value: (out.get(p.id) ?? 0) * Number(p.price) }))
    .filter((p) => p.out > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);

  // ── Recent activity feed
  const names = new Map((salespeople ?? []).map((s) => [s.id, s.name]));
  const activities: Activity[] = [];
  // Rows written by one action share created_at (one transaction), so group on it.
  const groups = new Map<string, { type: string; qty: number; salesperson_id: string | null; pickup_id: string | null; at: string; waybill: string | null }>();
  for (const m of recent.data ?? []) {
    const key = `${m.type}|${m.salesperson_id}|${m.pickup_id}|${m.created_at}`;
    const g = groups.get(key) ?? {
      type: m.type, qty: 0, salesperson_id: m.salesperson_id, pickup_id: m.pickup_id, at: m.created_at,
      waybill: (m.pickups as unknown as { waybill_no: string | null } | null)?.waybill_no ?? null,
    };
    g.qty += Number(m.qty);
    groups.set(key, g);
  }
  for (const g of groups.values()) {
    if (g.type === "pickup")
      activities.push({ kind: "pickup", title: "Stock received", detail: `${qty(g.qty)} units from Sunda${g.waybill ? ` · Waybill ${g.waybill}` : ""}`, at: g.at, href: `/offload/${g.pickup_id}` });
    else
      activities.push({
        kind: g.type === "issue" ? "issue" : "return",
        title: g.type === "issue" ? "Stock issued" : "Stock returned",
        detail: `${names.get(g.salesperson_id ?? "") ?? "Salesperson"} ${g.type === "issue" ? "took" : "brought back"} ${qty(g.qty)} units`,
        at: g.at,
        href: "/invoices",
      });
  }
  for (const s of sales ?? [])
    activities.push({ kind: "sale", title: "Shop sale", detail: `${cedis(s.total)} · ${s.customer_name || "Walk-in"}`, at: s.created_at, href: `/shop/${s.id}` });
  for (const c of cashUps ?? []) {
    const d = Number(c.difference);
    const who = (c.salespeople as unknown as { name: string }).name;
    activities.push({ kind: "cash", title: "Cash-up recorded", detail: `${who} · ${d === 0 ? "matches" : `${d < 0 ? "short" : "over"} ${cedis(Math.abs(d))}`}`, at: c.created_at, href: `/cash/${c.id}` });
  }
  for (const c of counts ?? []) {
    const off = (c.stock_count_lines as { variance: number }[]).filter((l) => Number(l.variance) !== 0).length;
    activities.push({ kind: "count", title: "Stock counted", detail: off ? `${off} product${off > 1 ? "s" : ""} didn't match` : "Everything matched", at: c.created_at, href: `/stock/count/${c.id}` });
  }
  for (const o of orders ?? [])
    activities.push({ kind: "order", title: "Sunda order placed", detail: `${o.sunda_ref} · ${cedis(o.amount_paid)}`, at: o.created_at, href: `/sunda/${o.id}` });
  activities.sort((a, b) => b.at.localeCompare(a.at));

  const target = Number(settings?.monthly_target ?? 0);
  const lastDay = Number(lastMonths(1)[0].to.slice(8, 10));

  return {
    kpis: {
      stockValue: { now: valueNow, change: pctChange(valueNow, valueAtMonthStart) },
      bought: { now: boughtNow, change: pctChange(boughtNow, boughtBefore) },
      low: { count: low.length, of: productList.length },
    },
    chart: { monthly: bucket(moves, lastMonths(9)), weekly: bucket(moves, lastWeeks(12)) },
    target: { done: boughtNow, target, daysLeft: lastDay - Number(t.slice(8, 10)) + 1 },
    activities: activities.slice(0, 4),
    alerts: {
      outOfStock: outOfStock.length,
      low: low.length,
      shortages: { count: (shortages ?? []).length, total: (shortages ?? []).reduce((s, c) => s + Math.abs(Number(c.difference)), 0) },
      waitingApproval: waiting.count ?? 0,
    },
    top,
  };
}
