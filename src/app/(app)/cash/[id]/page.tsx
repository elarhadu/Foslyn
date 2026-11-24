import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateCashStatus } from "@/modules/cash/actions";
import { DENOMINATIONS, denominationLabel } from "@/modules/cash/denominations";
import { cedis, prettyDate } from "@/modules/core/format";
import { Card, CardTitle, Field, Notice, PageHeader, Row, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export default async function CashUpPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: c } = await supabase.from("cash_ups").select("*, salespeople(name)").eq("id", id).maybeSingle();
  if (!c) notFound();
  const diff = Number(c.difference);
  const counts = c.denominations as Record<string, number>;

  return (
    <>
      <PageHeader title={`${c.salespeople.name} · ${prettyDate(c.cash_date)}`} back="/cash" />
      <Notice error={error} />
      <Card className={diff < 0 ? "border-red-200" : diff > 0 ? "border-amber-200" : "border-emerald-200"}>
        <Row>
          <span className="text-neutral-500">Recorded by salesperson</span>
          <span className="tabular-nums">{cedis(c.declared)}</span>
        </Row>
        <Row>
          <span className="text-neutral-500">Counted</span>
          <span className="tabular-nums">{cedis(c.counted)}</span>
        </Row>
        <Row>
          <span className="font-medium">{diff < 0 ? "Shortage" : diff > 0 ? "Excess" : "Difference"}</span>
          <span className={`font-semibold tabular-nums ${diff < 0 ? "text-red-600" : diff > 0 ? "text-amber-700" : "text-emerald-600"}`}>
            {diff === 0 ? "None ✓" : cedis(Math.abs(diff))}
          </span>
        </Row>
      </Card>

      <Card>
        <CardTitle>Denominations</CardTitle>
        {DENOMINATIONS.filter((d) => counts[String(d)]).map((d) => (
          <Row key={d}>
            <span>
              {denominationLabel(d)} × {counts[String(d)]}
            </span>
            <span className="tabular-nums">{cedis(d * counts[String(d)])}</span>
          </Row>
        ))}
      </Card>

      {diff !== 0 && (
        <Card>
          <CardTitle>Follow up with salesperson</CardTitle>
          <form action={updateCashStatus}>
            <input type="hidden" name="id" value={id} />
            <Field label="Status">
              <select name="status" defaultValue={c.status} className={inputClass}>
                <option value="open">Open — not yet explained</option>
                <option value="explained">Explained</option>
                <option value="settled">Settled — money recovered</option>
              </select>
            </Field>
            <Field label="Note">
              <textarea name="note" defaultValue={c.note ?? ""} rows={3} className={inputClass} />
            </Field>
            <SubmitButton className="w-full">Update</SubmitButton>
          </form>
        </Card>
      )}
    </>
  );
}
