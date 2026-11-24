import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cedis, prettyDate, qty } from "@/modules/core/format";
import { PageHeader } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";

export default async function SalePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: sale } = await supabase
    .from("instore_sales")
    .select("sale_date, customer_name, total, created_at, instore_sale_items(id, qty, unit_price, products(name, unit))")
    .eq("id", id)
    .maybeSingle();
  if (!sale) notFound();

  type Item = { id: string; qty: number; unit_price: number; products: { name: string; unit: string } };
  const items = sale.instore_sale_items as unknown as Item[];

  return (
    <>
      <div className="no-print">
        <PageHeader title="Sale" back="/shop" action={<PrintButton />} />
      </div>
      <article className="rounded-2xl border border-neutral-200 bg-white p-5 print:border-0">
        <div className="mb-5 flex justify-between">
          <div>
            <h2 className="text-lg font-semibold">Foslyn</h2>
            <p className="text-sm text-neutral-500">Invoice</p>
          </div>
          <div className="text-right text-sm">
            <div className="font-medium">SALE-{id.slice(0, 8).toUpperCase()}</div>
            <div>{prettyDate(sale.sale_date)}</div>
          </div>
        </div>
        <p className="mb-4">
          <span className="text-neutral-500">Customer:</span> {sale.customer_name || "Walk-in"}
        </p>
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b text-left text-neutral-500">
              <th className="py-2 font-normal">Product</th>
              <th className="py-2 text-right font-normal">Qty</th>
              <th className="py-2 text-right font-normal">Price</th>
              <th className="py-2 text-right font-normal">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-b border-neutral-100">
                <td className="py-2">{i.products.name}</td>
                <td className="py-2 text-right">
                  {qty(i.qty)} {i.products.unit}
                </td>
                <td className="py-2 text-right">{cedis(i.unit_price)}</td>
                <td className="py-2 text-right">{cedis(Number(i.qty) * Number(i.unit_price))}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="pt-3 text-right font-semibold">Total</td>
              <td className="pt-3 text-right font-semibold">{cedis(sale.total)}</td>
            </tr>
          </tfoot>
        </table>
        <p className="mt-8 text-center text-sm text-neutral-500">Thank you for your business.</p>
      </article>
    </>
  );
}
