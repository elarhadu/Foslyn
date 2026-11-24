import Link from "next/link";
import { notFound } from "next/navigation";
import { updateOrder } from "@/modules/sunda/actions";
import { getOrderSummaries } from "@/modules/sunda/orders";
import { getProducts } from "@/modules/core/data";
import { prettyDate, qty } from "@/modules/core/format";
import { Badge, Breadcrumbs, Field, FormSection, Notice, StickyFooter, inputClass, secondaryButtonClass } from "@/components/ui";
import { LineItems } from "@/components/LineItems";
import { SubmitButton } from "@/components/SubmitButton";

export default async function EditOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const [[order], products] = await Promise.all([getOrderSummaries(id), getProducts(true)]);
  if (!order || order.status === "cancelled") notFound();
  const collected = order.lines.filter((l) => l.collected > 0);

  return (
    <form action={updateOrder} className="pb-16">
      <input type="hidden" name="id" value={id} />
      <Breadcrumbs
        items={[
          { label: "Sunda", href: "/sunda" },
          { label: "Orders", href: "/sunda" },
          { label: "Order details", href: `/sunda/${id}` },
          { label: "Edit order" },
        ]}
      />
      <header className="mb-8 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Order {order.sunda_ref}</h1>
        <span className="text-neutral-500">{prettyDate(order.order_date)}</span>
        <Badge tone={order.status === "approved" ? "good" : "neutral"} solid>
          {order.status === "approved" ? "Approved" : "Waiting approval"}
        </Badge>
      </header>

      <Notice error={error} />

      <FormSection title="Order info" description="The details from Sunda's WhatsApp message.">
        <div className="grid gap-x-5 sm:grid-cols-2">
          <Field label="Sunda order ID">
            <input name="sunda_ref" required defaultValue={order.sunda_ref} className={inputClass} />
          </Field>
          <Field label="Order date">
            <input name="order_date" type="date" required defaultValue={order.order_date} className={inputClass} />
          </Field>
          <Field label="Amount paid (GH₵)">
            <input name="amount_paid" type="number" step="any" min={0} required defaultValue={order.amount_paid} className={inputClass} />
          </Field>
          <Field label="Note">
            <input name="note" defaultValue={order.note ?? ""} className={inputClass} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Products" description="What was ordered. Quantities can't go below what has already been collected.">
        {collected.length > 0 && (
          <p className="mb-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">
            Already collected: {collected.map((l) => `${l.name} ${qty(l.collected)}`).join(" · ")}
          </p>
        )}
        <LineItems products={products} initial={order.lines.map((l) => ({ product_id: l.product_id, qty: l.ordered }))} />
      </FormSection>

      <StickyFooter>
        <Link href={`/sunda/${id}`} className={secondaryButtonClass}>
          Cancel
        </Link>
        <SubmitButton>Save changes</SubmitButton>
      </StickyFooter>
    </form>
  );
}
