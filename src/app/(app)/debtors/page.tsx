import Link from "next/link";
import { Download } from "lucide-react";
import { AGE_BUCKETS, getDebtors } from "@/modules/customers/data";
import { getSalespeople } from "@/modules/core/data";
import { cedis, prettyDate, today } from "@/modules/core/format";
import { Empty, Stat, inputClass, secondaryButtonClass } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";

export default async function DebtorsPage({ searchParams }: { searchParams: Promise<{ sp?: string }> }) {
  const { sp = "" } = await searchParams;
  const [all, salespeople] = await Promise.all([getDebtors(), getSalespeople(true)]);
  const debtors = all.filter((d) => !sp || (sp === "none" ? !d.salesperson_id : d.salesperson_id === sp));
  const total = debtors.reduce((s, d) => s + d.balance, 0);
  const buckets = AGE_BUCKETS.map((_, i) => debtors.reduce((s, d) => s + d.buckets[i], 0));
  const spName = sp === "none" ? "Not assigned" : salespeople.find((s) => s.id === sp)?.name;

  return (
    <>
      <header className="mb-4 flex flex-wrap items-start gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Debtors{spName ? ` · ${spName}` : ""}</h1>
          <p className="mt-1 text-sm text-neutral-500">Every customer who owes money, as of {prettyDate(today())}. Oldest debts are paid off first.</p>
        </div>
        <div className="no-print flex gap-2">
          <a href={`/debtors/export${sp ? `?sp=${sp}` : ""}`} download className={secondaryButtonClass}>
            <Download className="h-4 w-4" /> Export
          </a>
          <PrintButton label="Print" />
        </div>
      </header>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total owed" value={cedis(total)} tone={total > 0 ? "bad" : undefined} />
        <Stat label="Customers owing" value={String(debtors.length)} />
        <Stat label="Owed 31–90 days" value={cedis(buckets[1] + buckets[2])} />
        <Stat label="Owed over 90 days" value={cedis(buckets[3])} tone={buckets[3] > 0 ? "bad" : undefined} />
      </div>

      <form className="no-print mb-4 flex items-center gap-3">
        <select name="sp" defaultValue={sp} className={`${inputClass.replace("w-full", "")} w-auto`} aria-label="Salesperson">
          <option value="">All salespeople</option>
          <option value="none">Not assigned</option>
          {salespeople.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <button className={secondaryButtonClass}>Show</button>
      </form>

      <section className="overflow-x-auto rounded-xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] print:border-0">
        {debtors.length === 0 ? (
          <Empty>Nobody owes anything.</Empty>
        ) : (
          <table className="w-full min-w-[720px] text-sm tabular-nums">
            <thead>
              <tr className="border-b border-neutral-100 text-left text-xs uppercase tracking-wider text-neutral-500">
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="py-3 font-semibold">Salesperson</th>
                {AGE_BUCKETS.map((b) => (
                  <th key={b} className="py-3 text-right font-semibold">{b}</th>
                ))}
                <th className="py-3 text-right font-semibold">Total owed</th>
                <th className="px-5 py-3 text-right font-semibold">Last payment</th>
              </tr>
            </thead>
            <tbody>
              {debtors.map((d) => (
                <tr key={d.id} className="border-b border-neutral-100">
                  <td className="px-5 py-2.5">
                    <Link href={`/customers/${d.id}`} className="font-medium hover:text-brand-700">{d.name}</Link>
                    <span className="block text-xs text-neutral-500">{d.code}</span>
                  </td>
                  <td className="py-2.5 text-neutral-600">{d.salesperson ?? "—"}</td>
                  {d.buckets.map((v, i) => (
                    <td key={i} className={`py-2.5 text-right ${v === 0 ? "text-neutral-300" : i === 3 ? "font-medium text-red-600" : ""}`}>
                      {v === 0 ? "—" : cedis(v)}
                    </td>
                  ))}
                  <td className="py-2.5 text-right font-semibold">{cedis(d.balance)}</td>
                  <td className="px-5 py-2.5 text-right text-neutral-600">{d.lastPayment ? prettyDate(d.lastPayment) : "Never"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-semibold">
                <td className="px-5 py-3" colSpan={2}>Total</td>
                {buckets.map((v, i) => (
                  <td key={i} className="py-3 text-right">{cedis(v)}</td>
                ))}
                <td className="py-3 text-right">{cedis(total)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        )}
      </section>
    </>
  );
}
