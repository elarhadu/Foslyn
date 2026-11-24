import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createPickup } from "@/modules/sunda/actions";
import { getProducts } from "@/modules/core/data";
import { today } from "@/modules/core/format";
import { getSundaRemaining } from "@/modules/sunda/data";
import { Card, CardTitle, Field, Notice, PageHeader, inputClass } from "@/components/ui";
import { LineItems } from "@/components/LineItems";
import { SubmitButton } from "@/components/SubmitButton";

export default async function PickupPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: order } = await supabase.from("sunda_orders").select("sunda_ref").eq("id", id).maybeSingle();
  if (!order) notFound();

  const [remaining, allProducts] = await Promise.all([getSundaRemaining(id), getProducts(true)]);
  const products = allProducts.filter((p) => remaining.has(p.id));
  const initial = products
    .filter((p) => (remaining.get(p.id) ?? 0) > 0)
    .map((p) => ({ product_id: p.id, qty: 0, qty_waybill: 0 }));

  return (
    <>
      <PageHeader title={`Pickup · ${order.sunda_ref}`} back={`/sunda/${id}`} />
      <Notice error={error} />
      <form action={createPickup}>
        <input type="hidden" name="order_id" value={id} />
        <Card>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Waybill number">
              <input name="waybill_no" className={inputClass} />
            </Field>
            <Field label="Date">
              <input name="pickup_date" type="date" required defaultValue={today()} className={inputClass} />
            </Field>
          </div>
        </Card>
        <Card>
          <CardTitle>What came back</CardTitle>
          <p className="mb-3 text-sm text-neutral-500">
            Enter the quantity on the waybill and what actually arrived. Leave products at 0 if they weren&apos;t collected.
          </p>
          <LineItems
            products={products}
            mode="waybill"
            available={Object.fromEntries(remaining)}
            availableLabel="still at Sunda"
            initial={initial}
          />
        </Card>
        <SubmitButton className="w-full">Save pickup &amp; offload</SubmitButton>
      </form>
    </>
  );
}
