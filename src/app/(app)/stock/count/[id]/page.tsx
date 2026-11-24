import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prettyDate, qty } from "@/modules/core/format";
import { Card, PageHeader } from "@/components/ui";

export default async function CountResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: count } = await supabase
    .from("stock_counts")
    .select("count_date, note, stock_count_lines(product_id, expected, counted, variance, products(name))")
    .eq("id", id)
    .maybeSingle();
  if (!count) notFound();

  type CountLine = { product_id: string; expected: number; counted: number; variance: number; products: { name: string } };
  const lines = count.stock_count_lines as unknown as CountLine[];
  const off = lines.filter((l) => Number(l.variance) !== 0);

  return (
    <>
      <PageHeader title={`Count · ${prettyDate(count.count_date)}`} back="/stock/count" />
      <Card className={off.length ? "border-amber-300" : "border-emerald-200"}>
        <p className="font-medium">
          {off.length === 0 ? "Everything matches ✓" : `${off.length} product${off.length > 1 ? "s" : ""} don't match`}
        </p>
        {count.note && <p className="text-sm text-neutral-500">{count.note}</p>}
      </Card>
      <Card>
        <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 gap-y-2 text-sm tabular-nums">
          <span className="text-neutral-500">Product</span>
          <span className="text-right text-neutral-500">Expected</span>
          <span className="text-right text-neutral-500">Counted</span>
          <span className="text-right text-neutral-500">Diff</span>
          {lines.map((l) => {
            const v = Number(l.variance);
            return (
              <div key={l.product_id} className="contents">
                <span>{l.products.name}</span>
                <span className="text-right">{qty(l.expected)}</span>
                <span className="text-right">{qty(l.counted)}</span>
                <span className={`text-right font-medium ${v < 0 ? "text-red-600" : v > 0 ? "text-amber-700" : "text-neutral-400"}`}>
                  {v > 0 ? "+" : ""}
                  {qty(v)}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
