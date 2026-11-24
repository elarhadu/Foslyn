import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { offload } from "@/modules/stock/actions";
import { getSalespeople } from "@/modules/core/data";
import { prettyDate, qty, today } from "@/modules/core/format";
import { Card, CardTitle, Empty, LinkButton, Notice, PageHeader, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export default async function OffloadPage({
  params,
  searchParams,
}: {
  params: Promise<{ pickupId: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { pickupId } = await params;
  const { error, ok } = await searchParams;
  const supabase = await createClient();
  const [{ data: pickup }, { data: issued }, salespeople] = await Promise.all([
    supabase
      .from("pickups")
      .select("id, order_id, waybill_no, pickup_date, sunda_orders(sunda_ref), pickup_items(product_id, qty_waybill, qty_received, products(name, unit))")
      .eq("id", pickupId)
      .maybeSingle(),
    supabase.from("stock_movements").select("product_id, qty, salesperson_id").eq("pickup_id", pickupId).eq("type", "issue"),
    getSalespeople(),
  ]);
  if (!pickup) notFound();

  type Item = { product_id: string; qty_waybill: number; qty_received: number; products: { name: string; unit: string } };
  const items = (pickup.pickup_items as unknown as Item[]).filter((i) => Number(i.qty_received) > 0);
  const issuedOf = (productId: string, sp?: string) =>
    (issued ?? [])
      .filter((m) => m.product_id === productId && (!sp || m.salesperson_id === sp))
      .reduce((s, m) => s + Number(m.qty), 0);
  const ref = (pickup.sunda_orders as unknown as { sunda_ref: string } | null)?.sunda_ref;

  return (
    <>
      <PageHeader title="Offload" back={`/sunda/${pickup.order_id}`} />
      <p className="-mt-3 mb-4 text-sm text-neutral-500">
        Order {ref} · {pickup.waybill_no ? `Waybill ${pickup.waybill_no}` : "no waybill no."} · {prettyDate(pickup.pickup_date)}
      </p>
      <Notice error={error} ok={ok ? "Saved. Anything not taken by salespeople stays in the warehouse." : undefined} />

      <Card>
        <CardTitle>This batch</CardTitle>
        <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 gap-y-2 text-sm tabular-nums">
          <span className="text-neutral-500">Product</span>
          <span className="text-right text-neutral-500">Received</span>
          <span className="text-right text-neutral-500">To vans</span>
          <span className="text-right text-neutral-500">Warehouse</span>
          {items.map((i) => (
            <div key={i.product_id} className="contents">
              <span>{i.products.name}</span>
              <span className="text-right">
                {qty(i.qty_received)}
                {Number(i.qty_received) !== Number(i.qty_waybill) && (
                  <span className="block text-xs text-amber-700">waybill {qty(i.qty_waybill)}</span>
                )}
              </span>
              <span className="text-right">{qty(issuedOf(i.product_id))}</span>
              <span className="text-right font-medium">{qty(Number(i.qty_received) - issuedOf(i.product_id))}</span>
            </div>
          ))}
        </div>
        {items.length === 0 && <Empty>Nothing was received on this pickup.</Empty>}
      </Card>

      {items.length > 0 && salespeople.length === 0 && (
        <Card>
          <Empty>Add salespeople first.</Empty>
          <LinkButton href="/salespeople">Add salespeople</LinkButton>
        </Card>
      )}

      {items.length > 0 && salespeople.length > 0 && (
        <form action={offload}>
          <input type="hidden" name="pickup_id" value={pickupId} />
          <input type="hidden" name="date" value={today()} />
          {salespeople.map((s) => (
            <Card key={s.id}>
              <CardTitle>
                {s.name}
                {s.van_label ? ` · ${s.van_label}` : ""} takes
              </CardTitle>
              {items.map((i) => {
                const already = issuedOf(i.product_id, s.id);
                return (
                  <label key={i.product_id} className="mb-2 flex items-center gap-3">
                    <span className="flex-1">
                      {i.products.name}
                      {already > 0 && <span className="block text-xs text-neutral-500">already took {qty(already)}</span>}
                    </span>
                    <input
                      name={`q_${s.id}_${i.product_id}`}
                      type="number" inputMode="decimal" min={0} step="any" placeholder="0"
                      className={`${inputClass} w-24 text-right`}
                    />
                  </label>
                );
              })}
            </Card>
          ))}
          <SubmitButton className="w-full">Save offload</SubmitButton>
        </form>
      )}
    </>
  );
}
