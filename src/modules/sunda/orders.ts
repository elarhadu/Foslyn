import { createClient } from "@/lib/supabase/server";

export type OrderLine = { product_id: string; name: string; unit: string; ordered: number; collected: number; remaining: number };

export type OrderSummary = {
  id: string;
  sunda_ref: string;
  order_date: string;
  amount_paid: number;
  status: "placed" | "approved" | "cancelled";
  note: string | null;
  created_at: string;
  approved_at: string | null;
  lines: OrderLine[];
  pickups: number;
  lastWaybill: string | null;
  waybillShort: number; // on waybills but not received
  ordered: number;
  collected: number;
  /** waiting = not yet approved; collecting = approved, still stock at Sunda; collected = all picked up */
  stage: "waiting" | "collecting" | "collected" | "cancelled";
};

type Raw = {
  id: string;
  sunda_ref: string;
  order_date: string;
  amount_paid: number;
  status: OrderSummary["status"];
  note: string | null;
  created_at: string;
  approved_at: string | null;
  sunda_order_items: { product_id: string; qty: number; products: { name: string; unit: string } }[];
  pickups: { waybill_no: string | null; pickup_date: string; created_at: string; pickup_items: { product_id: string; qty_waybill: number; qty_received: number }[] }[];
};

export async function getOrderSummaries(id?: string): Promise<OrderSummary[]> {
  const supabase = await createClient();
  let query = supabase
    .from("sunda_orders")
    .select(
      "id, sunda_ref, order_date, amount_paid, status, note, created_at, approved_at, " +
        "sunda_order_items(product_id, qty, products(name, unit)), " +
        "pickups(waybill_no, pickup_date, created_at, pickup_items(product_id, qty_waybill, qty_received))",
    )
    .order("order_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(300);
  if (id) query = query.eq("id", id);
  const { data, error } = await query;
  if (error) throw error;

  return (data as unknown as Raw[]).map((o) => {
    const pickupItems = o.pickups.flatMap((p) => p.pickup_items);
    const lines = o.sunda_order_items
      .map((i) => {
        const collected = pickupItems.filter((p) => p.product_id === i.product_id).reduce((s, p) => s + Number(p.qty_waybill), 0);
        return { product_id: i.product_id, ...i.products, ordered: Number(i.qty), collected, remaining: Number(i.qty) - collected };
      })
      .sort((a, b) => b.ordered - a.ordered);
    const ordered = lines.reduce((s, l) => s + l.ordered, 0);
    const collected = lines.reduce((s, l) => s + Math.min(l.collected, l.ordered), 0);
    const latest = [...o.pickups].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    const stage: OrderSummary["stage"] =
      o.status === "cancelled" ? "cancelled"
      : ordered > 0 && collected >= ordered ? "collected"
      : o.status === "placed" ? "waiting"
      : "collecting";

    return {
      id: o.id,
      sunda_ref: o.sunda_ref,
      order_date: o.order_date,
      amount_paid: Number(o.amount_paid),
      status: o.status,
      note: o.note,
      created_at: o.created_at,
      approved_at: o.approved_at,
      lines,
      pickups: o.pickups.length,
      lastWaybill: latest?.waybill_no ?? null,
      waybillShort: pickupItems.reduce((s, p) => s + Number(p.qty_waybill) - Number(p.qty_received), 0),
      ordered,
      collected,
      stage,
    };
  });
}
