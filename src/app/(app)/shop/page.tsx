import { createClient } from "@/lib/supabase/server";
import { recordSale } from "@/modules/shop/actions";
import { getBalances, getProducts } from "@/modules/core/data";
import { cedis, prettyDate, today } from "@/modules/core/format";
import { Card, CardTitle, Empty, Field, Notice, PageHeader, Row, inputClass } from "@/components/ui";
import { LineItems } from "@/components/LineItems";
import { SubmitButton } from "@/components/SubmitButton";

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const [products, warehouse, { data: recent }] = await Promise.all([
    getProducts(),
    getBalances("warehouse"),
    supabase
      .from("instore_sales")
      .select("id, sale_date, customer_name, total")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const todayTotal = (recent ?? []).filter((s) => s.sale_date === today()).reduce((t, s) => t + Number(s.total), 0);

  return (
    <>
      <PageHeader title="In-store sale" back="/more" />
      <Notice error={error} />
      <form action={recordSale}>
        <Card>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Customer (optional)">
              <input name="customer_name" className={inputClass} />
            </Field>
            <Field label="Date">
              <input name="sale_date" type="date" defaultValue={today()} className={inputClass} />
            </Field>
          </div>
          <LineItems
            products={products.map((p) => ({ ...p, price: Number(p.retail_price) }))}
            mode="price"
            available={Object.fromEntries(warehouse)}
            availableLabel="in warehouse"
          />
          <SubmitButton className="w-full">Record sale</SubmitButton>
        </Card>
      </form>

      <Card>
        <div className="flex justify-between">
          <CardTitle>Recent sales</CardTitle>
          <span className="text-sm text-neutral-500">Today {cedis(todayTotal)}</span>
        </div>
        {(recent ?? []).length === 0 && <Empty>No sales yet.</Empty>}
        {(recent ?? []).map((s) => (
          <Row key={s.id} href={`/shop/${s.id}`}>
            <div>
              <div className="font-medium">{s.customer_name || "Walk-in"}</div>
              <div className="text-sm text-neutral-500">{prettyDate(s.sale_date)}</div>
            </div>
            <span className="tabular-nums">{cedis(s.total)}</span>
          </Row>
        ))}
      </Card>
    </>
  );
}
