import { createClient } from "@/lib/supabase/server";
import { saveCashUp } from "@/modules/cash/actions";
import { getSalespeople } from "@/modules/core/data";
import { cedis, prettyDate, today } from "@/modules/core/format";
import { Badge, Card, CardTitle, Empty, Field, Notice, PageHeader, Row, inputClass } from "@/components/ui";
import { DenominationCounter } from "@/components/DenominationCounter";
import { SubmitButton } from "@/components/SubmitButton";

export default async function CashPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const [salespeople, { data: recent }] = await Promise.all([
    getSalespeople(),
    supabase
      .from("cash_ups")
      .select("id, cash_date, declared, counted, difference, status, salespeople(name)")
      .order("cash_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  const doneToday = new Set((recent ?? []).filter((c) => c.cash_date === today()).map((c) => (c.salespeople as unknown as { name: string }).name));

  return (
    <>
      <PageHeader title="Evening cash-up" />
      <Notice error={error} />
      <form action={saveCashUp}>
        <Card>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Salesperson">
              <select name="salesperson_id" required className={inputClass} defaultValue="">
                <option value="" disabled>Choose…</option>
                {salespeople.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {doneToday.has(s.name) ? " ✓" : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date">
              <input name="cash_date" type="date" required defaultValue={today()} className={inputClass} />
            </Field>
          </div>
          <DenominationCounter />
          <Field label="Note">
            <input name="note" className={`${inputClass} mt-3`} />
          </Field>
          <SubmitButton className="w-full">Save cash-up</SubmitButton>
        </Card>
      </form>

      <Card>
        <CardTitle>Recent</CardTitle>
        {(recent ?? []).length === 0 && <Empty>No cash-ups yet.</Empty>}
        {(recent ?? []).map((c) => {
          const diff = Number(c.difference);
          return (
            <Row key={c.id} href={`/cash/${c.id}`}>
              <div>
                <div className="font-medium">{(c.salespeople as unknown as { name: string }).name}</div>
                <div className="text-sm text-neutral-500">{prettyDate(c.cash_date)}</div>
              </div>
              <div className="text-right">
                <div className="tabular-nums">{cedis(c.counted)}</div>
                {diff === 0 ? (
                  <Badge tone="good">matches</Badge>
                ) : (
                  <Badge tone={c.status === "open" ? "bad" : "neutral"}>
                    {diff < 0 ? "short" : "over"} {cedis(Math.abs(diff))} · {c.status}
                  </Badge>
                )}
              </div>
            </Row>
          );
        })}
      </Card>
    </>
  );
}
