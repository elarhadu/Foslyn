import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cedis, prettyDate, qty } from "@/modules/core/format";
import { getInvoice, invoiceNumber } from "@/modules/stock/invoices";
import { PageHeader } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";

export default async function InvoicePage({ params }: { params: Promise<{ salespersonId: string; date: string }> }) {
  const { salespersonId, date } = await params;
  const supabase = await createClient();
  const { data: sp } = await supabase.from("salespeople").select("name, van_label").eq("id", salespersonId).maybeSingle();
  if (!sp) notFound();
  const { lines, total } = await getInvoice(salespersonId, date);
  const hasReturns = lines.some((l) => l.returned > 0);

  return (
    <>
      <div className="no-print">
        <PageHeader title="Invoice" back="/invoices" action={<PrintButton />} />
      </div>
      <article className="rounded-2xl border border-neutral-200 bg-white p-5 print:border-0">
        <div className="mb-5 flex justify-between">
          <div>
            <h2 className="text-lg font-semibold">Foslyn</h2>
            <p className="text-sm text-neutral-500">Stock issued to salesperson</p>
          </div>
          <div className="text-right text-sm">
            <div className="font-medium">{invoiceNumber(date, salespersonId)}</div>
            <div>{prettyDate(date)}</div>
          </div>
        </div>
        <p className="mb-4">
          <span className="text-neutral-500">Salesperson:</span> {sp.name}
          {sp.van_label ? ` (${sp.van_label})` : ""}
        </p>
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b text-left text-neutral-500">
              <th className="py-2 font-normal">Product</th>
              {hasReturns && <th className="py-2 text-right font-normal">Taken</th>}
              {hasReturns && <th className="py-2 text-right font-normal">Returned</th>}
              <th className="py-2 text-right font-normal">Qty</th>
              <th className="py-2 text-right font-normal">Price</th>
              <th className="py-2 text-right font-normal">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.name} className="border-b border-neutral-100">
                <td className="py-2">{l.name}</td>
                {hasReturns && <td className="py-2 text-right">{qty(l.issued)}</td>}
                {hasReturns && <td className="py-2 text-right">{qty(l.returned)}</td>}
                <td className="py-2 text-right">
                  {qty(l.net)} {l.unit}
                </td>
                <td className="py-2 text-right">{cedis(l.price)}</td>
                <td className="py-2 text-right">{cedis(l.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={hasReturns ? 5 : 3} className="pt-3 text-right font-semibold">Total</td>
              <td className="pt-3 text-right font-semibold">{cedis(total)}</td>
            </tr>
          </tfoot>
        </table>
        <div className="mt-10 grid grid-cols-2 gap-8 text-sm text-neutral-500">
          <div className="border-t pt-1">Issued by</div>
          <div className="border-t pt-1">Received by</div>
        </div>
      </article>
    </>
  );
}
