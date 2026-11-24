import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveProduct } from "@/modules/catalog/actions";
import type { Product } from "@/modules/core/types";
import { Breadcrumbs, Field, FormSection, Notice, ProductTile, StickyFooter, inputClass, secondaryButtonClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const isNew = id === "new";

  let p: Partial<Product> = { unit: "carton", pieces_per_unit: 1, active: true };
  if (!isNew) {
    const supabase = await createClient();
    const { data } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    p = data;
  }

  return (
    <form action={saveProduct} className="pb-16">
      {!isNew && <input type="hidden" name="id" value={id} />}
      <Breadcrumbs items={[{ label: "Products", href: "/products" }, { label: isNew ? "New product" : "Edit product" }]} />
      <header className="mb-8 flex items-center gap-4">
        {!isNew && <ProductTile name={p.name!} size="sm" />}
        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">{isNew ? "New product" : p.name}</h1>
      </header>

      <Notice error={error} />

      <FormSection title="Product info" description="How the product is named and packed.">
        <div className="grid gap-x-5 sm:grid-cols-2">
          <Field label="Name">
            <input name="name" required defaultValue={p.name} className={inputClass} />
          </Field>
          <Field label="Category">
            <input name="category" defaultValue={p.category ?? ""} className={inputClass} />
          </Field>
          <Field label="Unit (e.g. carton)">
            <input name="unit" defaultValue={p.unit} className={inputClass} />
          </Field>
          <Field label="Pieces per unit">
            <input name="pieces_per_unit" type="number" min={1} defaultValue={p.pieces_per_unit} className={inputClass} />
          </Field>
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="active" defaultChecked={p.active} className="h-4 w-4 accent-brand-600" /> Active — show in
          orders, issues and sales
        </label>
      </FormSection>

      <FormSection title="Prices" description="Per unit, in cedis.">
        <div className="grid gap-x-5 sm:grid-cols-3">
          <Field label="Cost price (Sunda)">
            <input name="cost_price" type="number" step="any" min={0} defaultValue={p.cost_price} className={inputClass} />
          </Field>
          <Field label="Price to salespeople">
            <input name="price" type="number" step="any" min={0} defaultValue={p.price} className={inputClass} />
          </Field>
          <Field label="Shop price">
            <input name="retail_price" type="number" step="any" min={0} defaultValue={p.retail_price} className={inputClass} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Stock alert" description="Shows under “Running low” when warehouse plus Sunda stock drops to this level.">
        <Field label="Reorder when below">
          <input name="reorder_level" type="number" step="any" min={0} defaultValue={p.reorder_level} className={`${inputClass} sm:max-w-xs`} />
        </Field>
      </FormSection>

      <StickyFooter>
        <Link href="/products" className={secondaryButtonClass}>
          Cancel
        </Link>
        <SubmitButton>Save product</SubmitButton>
      </StickyFooter>
    </form>
  );
}
