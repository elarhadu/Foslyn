import { moveVanStock } from "@/modules/stock/actions";
import { getBalances, getProducts, getSalespeople } from "@/modules/core/data";
import { today } from "@/modules/core/format";
import { Card, CardTitle, Field, Notice, PageHeader, inputClass } from "@/components/ui";
import { LineItems } from "@/components/LineItems";
import { SubmitButton } from "@/components/SubmitButton";

export default async function IssuePage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const { error, ok } = await searchParams;
  const [products, salespeople, warehouse] = await Promise.all([getProducts(), getSalespeople(), getBalances("warehouse")]);
  return (
    <>
      <PageHeader title="Issue / return stock" back="/more" />
      <Notice error={error} ok={ok ? (ok === "return" ? "Return recorded." : "Issue recorded. It will show on today's invoice.") : undefined} />
      <form action={moveVanStock}>
        <Card>
          <Field label="Salesperson">
            <select name="salesperson_id" required className={inputClass} defaultValue="">
              <option value="" disabled>Choose…</option>
              {salespeople.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.van_label ? ` · ${s.van_label}` : ""}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="What's happening">
              <select name="type" className={inputClass} defaultValue="issue">
                <option value="issue">Taking stock (issue)</option>
                <option value="return">Bringing back (return)</option>
              </select>
            </Field>
            <Field label="Date">
              <input name="date" type="date" defaultValue={today()} className={inputClass} />
            </Field>
          </div>
        </Card>
        <Card>
          <CardTitle>Products</CardTitle>
          <LineItems products={products} available={Object.fromEntries(warehouse)} availableLabel="in warehouse" />
        </Card>
        <SubmitButton className="w-full">Save</SubmitButton>
      </form>
    </>
  );
}
