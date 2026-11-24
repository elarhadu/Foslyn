import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteEntry, recordEntry } from "@/modules/customers/actions";
import { AGE_BUCKETS, getCustomer, type TxnType } from "@/modules/customers/data";
import { getSalespeople } from "@/modules/core/data";
import { cedis, prettyDate, today } from "@/modules/core/format";
import { getMe } from "@/modules/users/data";
import { Badge, Breadcrumbs, Empty, Field, InfoCard, InfoRow, Notice, inputClass, type Tone } from "@/components/ui";
import { PhoneLinks } from "@/components/PhoneLinks";
import { SubmitButton } from "@/components/SubmitButton";

const TYPE: Record<TxnType, { label: string; tone: Tone }> = {
  credit_sale: { label: "Credit sale", tone: "warn" },
  payment: { label: "Payment", tone: "good" },
  write_off: { label: "Write-off", tone: "neutral" },
};
const METHOD: Record<string, string> = { cash: "Cash", momo: "Mobile Money", bank: "Bank", cheque: "Cheque" };

const panel = "rounded-xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]";

export default async function CustomerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const { error, ok } = await searchParams;
  const [data, salespeople, me] = await Promise.all([getCustomer(id), getSalespeople(), getMe()]);
  if (!data) notFound();
  const { customer: c, ledger, balance, ageing } = data;
  const isAdmin = me?.role === "admin";

  let running = 0;
  const rows = ledger.map((t) => {
    running += t.type === "credit_sale" ? t.amount : -t.amount;
    return { ...t, running };
  });

  return (
    <>
      <Breadcrumbs items={[{ label: "Customers", href: "/customers" }, { label: c.name }]} />
      <header className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">{c.name}</h1>
        {c.code && <Badge tone="info">{c.code}</Badge>}
        {!c.active && <Badge tone="bad" solid>Inactive</Badge>}
      </header>
      <Notice error={error} ok={ok} />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <section className={`${panel} p-5 lg:p-6`}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-neutral-500">{balance > 0.004 ? "Owes" : balance < -0.004 ? "In credit" : "Owes"}</p>
                <p className={`text-3xl font-semibold tabular-nums ${balance > 0.004 ? "text-red-600" : ""}`}>{cedis(Math.abs(balance))}</p>
                {ageing.oldest && <p className="text-sm text-neutral-500">Oldest unpaid sale: {prettyDate(ageing.oldest)}</p>}
              </div>
              {balance > 0.004 && (
                <dl className="grid grid-cols-4 gap-2 text-center text-xs">
                  {AGE_BUCKETS.map((b, i) => (
                    <div key={b} className={`rounded-lg px-3 py-2 ${i === 3 && ageing.buckets[3] > 0 ? "bg-red-50" : "bg-neutral-50"}`}>
                      <dt className="text-neutral-500">{b}</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums">{cedis(ageing.buckets[i])}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </section>

          <section className={panel}>
            <h2 className="border-b border-neutral-100 px-5 py-4 text-lg font-semibold lg:px-6">Account history</h2>
            {rows.length === 0 && <Empty>No credit sales or payments yet.</Empty>}
            {rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-neutral-100 text-left text-xs uppercase tracking-wider text-neutral-500">
                      <th className="px-5 py-2 font-semibold lg:px-6">Date</th>
                      <th className="py-2 font-semibold">Entry</th>
                      <th className="py-2 font-semibold">Details</th>
                      <th className="py-2 text-right font-semibold">Amount</th>
                      <th className="py-2 pr-5 text-right font-semibold lg:pr-6">Balance</th>
                      {isAdmin && <th className="w-10" />}
                    </tr>
                  </thead>
                  <tbody>
                    {[...rows].reverse().map((t) => (
                      <tr key={t.id} className="border-b border-neutral-100 last:border-0">
                        <td className="whitespace-nowrap px-5 py-2.5 lg:px-6">{prettyDate(t.txn_date)}</td>
                        <td className="py-2.5"><Badge tone={TYPE[t.type].tone}>{TYPE[t.type].label}</Badge></td>
                        <td className="py-2.5 text-neutral-600">
                          {[t.method && METHOD[t.method], t.reference, t.salesperson, t.note].filter(Boolean).join(" · ") || "—"}
                        </td>
                        <td className={`py-2.5 text-right ${t.type === "credit_sale" ? "" : "text-emerald-700"}`}>
                          {t.type === "credit_sale" ? "+" : "−"}{cedis(t.amount)}
                        </td>
                        <td className="py-2.5 pr-5 text-right font-medium lg:pr-6">{cedis(t.running)}</td>
                        {isAdmin && (
                          <td className="py-2.5 pr-3">
                            <form action={deleteEntry}>
                              <input type="hidden" name="id" value={t.id} />
                              <input type="hidden" name="customer_id" value={c.id} />
                              <button className="rounded-md p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove this entry" title="Remove this entry (mistakes only)">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </form>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className={`${panel} p-5 lg:p-6`}>
            <h2 className="mb-4 text-lg font-semibold">Record</h2>
            <form action={recordEntry}>
              <input type="hidden" name="customer_id" value={c.id} />
              <div className="mb-3 flex flex-wrap gap-2">
                {(["credit_sale", "payment", ...(isAdmin ? (["write_off"] as const) : [])] as TxnType[]).map((type, i) => (
                  <label key={type} className="flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700">
                    <input type="radio" name="type" value={type} defaultChecked={i === 0} className="sr-only" />
                    {TYPE[type].label}
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-x-3">
                <Field label="Amount (GH₵)">
                  <input name="amount" type="number" inputMode="decimal" step="any" min={0} required className={inputClass} />
                </Field>
                <Field label="Date">
                  <input name="txn_date" type="date" defaultValue={today()} className={inputClass} />
                </Field>
              </div>
              <Field label="Salesperson">
                <select name="salesperson_id" defaultValue={c.salesperson_id ?? ""} className={inputClass}>
                  <option value="">—</option>
                  {salespeople.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Paid by (payments only)">
                <select name="method" defaultValue="cash" className={inputClass}>
                  {Object.entries(METHOD).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </Field>
              <Field label="Reference (invoice no., MoMo ID…)">
                <input name="reference" className={inputClass} />
              </Field>
              <Field label={isAdmin ? "Note (required for a write-off)" : "Note"}>
                <input name="note" className={inputClass} />
              </Field>
              <SubmitButton className="w-full">Save entry</SubmitButton>
            </form>
          </section>

          <section className={panel}>
            <InfoCard title="Customer" editHref={`/customers/${c.id}/edit`}>
              <InfoRow label="Visit code">{c.code ?? "—"}</InfoRow>
              <InfoRow label="Phone"><PhoneLinks phone={c.phone} /></InfoRow>
              {c.phone2 && <InfoRow label="Second phone"><PhoneLinks phone={c.phone2} /></InfoRow>}
              <InfoRow label="Area">{c.area ?? "—"}</InfoRow>
              <InfoRow label="Salesperson">{c.salesperson ?? "Not assigned"}</InfoRow>
              {c.notes && <InfoRow label="Notes">{c.notes}</InfoRow>}
            </InfoCard>
          </section>
        </aside>
      </div>
    </>
  );
}
