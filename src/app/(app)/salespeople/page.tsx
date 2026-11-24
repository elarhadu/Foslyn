import { saveSalesperson } from "@/modules/catalog/actions";
import { getSalespeople } from "@/modules/core/data";
import { Card, CardTitle, Field, Notice, PageHeader, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export default async function SalespeoplePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const people = await getSalespeople(true);
  return (
    <>
      <PageHeader title="Salespeople" back="/more" />
      <Notice error={error} />
      {people.map((s) => (
        <Card key={s.id}>
          <form action={saveSalesperson} className="grid grid-cols-2 gap-x-3">
            <input type="hidden" name="id" value={s.id} />
            <Field label="Name">
              <input name="name" required defaultValue={s.name} className={inputClass} />
            </Field>
            <Field label="Van">
              <input name="van_label" defaultValue={s.van_label ?? ""} className={inputClass} />
            </Field>
            <Field label="Phone">
              <input name="phone" type="tel" defaultValue={s.phone ?? ""} className={inputClass} />
            </Field>
            <div className="flex items-end justify-between pb-3">
              <label className="flex items-center gap-2">
                <input type="checkbox" name="active" defaultChecked={s.active} /> Active
              </label>
              <SubmitButton>Save</SubmitButton>
            </div>
          </form>
        </Card>
      ))}
      <Card>
        <CardTitle>Add salesperson</CardTitle>
        <form action={saveSalesperson} className="grid grid-cols-2 gap-x-3">
          <input type="hidden" name="active" value="on" />
          <Field label="Name">
            <input name="name" required className={inputClass} />
          </Field>
          <Field label="Van">
            <input name="van_label" className={inputClass} />
          </Field>
          <Field label="Phone">
            <input name="phone" type="tel" className={inputClass} />
          </Field>
          <div className="flex items-end justify-end pb-3">
            <SubmitButton>Add</SubmitButton>
          </div>
        </form>
      </Card>
    </>
  );
}
