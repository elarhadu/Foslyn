import Link from "next/link";
import { createOrder } from "@/modules/sunda/actions";
import { getProducts } from "@/modules/core/data";
import { today } from "@/modules/core/format";
import { Breadcrumbs, Field, FormSection, Notice, StickyFooter, inputClass, secondaryButtonClass } from "@/components/ui";
import { LineItems } from "@/components/LineItems";
import { SubmitButton } from "@/components/SubmitButton";

export default async function NewOrderPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const products = await getProducts();
  return (
    <form action={createOrder} className="pb-16">
      <Breadcrumbs items={[{ label: "Sunda", href: "/sunda" }, { label: "Orders", href: "/sunda" }, { label: "New order" }]} />
      <h1 className="mb-8 text-2xl font-semibold tracking-tight lg:text-3xl">New Sunda order</h1>
      <Notice error={error} />

      <FormSection title="Order info" description="Copy these from Sunda's WhatsApp message. Orders are paid before they're placed.">
        <div className="grid gap-x-5 sm:grid-cols-2">
          <Field label="Sunda order ID">
            <input name="sunda_ref" required className={inputClass} />
          </Field>
          <Field label="Order date">
            <input name="order_date" type="date" required defaultValue={today()} className={inputClass} />
          </Field>
          <Field label="Amount paid (GH₵)">
            <input name="amount_paid" type="number" step="any" min={0} required className={inputClass} />
          </Field>
          <Field label="Status">
            <select name="status" className={inputClass} defaultValue="placed">
              <option value="placed">Placed — waiting for approval</option>
              <option value="approved">Approved</option>
            </select>
          </Field>
        </div>
        <Field label="Note">
          <input name="note" className={inputClass} />
        </Field>
      </FormSection>

      <FormSection title="Products" description="What was ordered from Sunda.">
        <LineItems products={products} />
      </FormSection>

      <StickyFooter>
        <Link href="/sunda" className={secondaryButtonClass}>
          Cancel
        </Link>
        <SubmitButton>Save order</SubmitButton>
      </StickyFooter>
    </form>
  );
}
