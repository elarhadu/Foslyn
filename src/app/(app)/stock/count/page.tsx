import { createClient } from "@/lib/supabase/server";
import { saveStockCount } from "@/modules/stock/actions";
import { getBalances, getProducts } from "@/modules/core/data";
import { prettyDate, qty, today } from "@/modules/core/format";
import { Card, CardTitle, Field, Notice, PageHeader, Row, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export default async function CountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const [products, warehouse, { data: recent }] = await Promise.all([
    getProducts(),
    getBalances("warehouse"),
    supabase.from("stock_counts").select("id, count_date, note").order("created_at", { ascending: false }).limit(10),
  ]);

  return (
    <>
      <PageHeader title="Daily stock count" back="/stock" />
      <Notice error={error} />
      <form action={saveStockCount}>
        <Card>
          <p className="mb-3 text-sm text-neutral-500">
            Count what is physically in the warehouse. The app compares it with what should be there and corrects the
            records, keeping the difference on file.
          </p>
          {products.map((p) => (
            <label key={p.id} className="mb-2 flex items-center gap-3">
              <span className="flex-1">
                {p.name}
                <span className="block text-xs text-neutral-500">
                  expected {qty(warehouse.get(p.id) ?? 0)} {p.unit}
                </span>
              </span>
              <input
                name={`count_${p.id}`}
                type="number" inputMode="decimal" min={0} step="any"
                className={`${inputClass} w-24 text-right`}
              />
            </label>
          ))}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Field label="Date">
              <input name="date" type="date" defaultValue={today()} className={inputClass} />
            </Field>
            <Field label="Note">
              <input name="note" className={inputClass} />
            </Field>
          </div>
          <SubmitButton className="w-full">Save count</SubmitButton>
        </Card>
      </form>

      <Card>
        <CardTitle>Recent counts</CardTitle>
        {(recent ?? []).map((c) => (
          <Row key={c.id} href={`/stock/count/${c.id}`}>
            <span>{prettyDate(c.count_date)}</span>
            <span className="text-sm text-neutral-500">{c.note}</span>
          </Row>
        ))}
      </Card>
    </>
  );
}
