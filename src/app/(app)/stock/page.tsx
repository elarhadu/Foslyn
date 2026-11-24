import { createClient } from "@/lib/supabase/server";
import { getProducts, getSalespeople } from "@/modules/core/data";
import { qty, vanLocation } from "@/modules/core/format";
import { getSundaRemaining } from "@/modules/sunda/data";
import { Badge, Card, Empty, LinkButton, PageHeader } from "@/components/ui";

export default async function StockPage() {
  const supabase = await createClient();
  const [products, salespeople, sunda, { data: balances }] = await Promise.all([
    getProducts(),
    getSalespeople(),
    getSundaRemaining(),
    supabase.from("v_stock_balance").select("product_id, location, qty"),
  ]);
  const bal = (productId: string, location: string) =>
    Number(balances?.find((b) => b.product_id === productId && b.location === location)?.qty ?? 0);

  return (
    <>
      <PageHeader
        title="Stock"
        action={
          <div className="flex gap-2">
            <LinkButton href="/issue" secondary>Issue</LinkButton>
            <LinkButton href="/stock/count">Count</LinkButton>
          </div>
        }
      />
      {products.length === 0 && (
        <Card>
          <Empty>No products yet.</Empty>
        </Card>
      )}
      {products.map((p) => {
        const warehouse = bal(p.id, "warehouse");
        const vans = salespeople.map((s) => ({ s, q: bal(p.id, vanLocation(s.id)) })).filter((v) => v.q !== 0);
        const vanTotal = vans.reduce((t, v) => t + v.q, 0);
        const atSunda = sunda.get(p.id) ?? 0;
        const low = warehouse + atSunda <= Number(p.reorder_level) && Number(p.reorder_level) > 0;
        return (
          <Card key={p.id}>
            <div className="mb-2 flex items-center justify-between">
              <span className="font-medium">{p.name}</span>
              {low && <Badge tone="warn">reorder</Badge>}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <Cell label="Warehouse" value={`${qty(warehouse)}`} bad={warehouse < 0} />
              <Cell label="On vans" value={qty(vanTotal)} />
              <Cell label="At Sunda" value={qty(atSunda)} />
            </div>
            {vans.length > 0 && (
              <p className="mt-2 text-xs text-neutral-500">
                {vans.map((v) => `${v.s.name} ${qty(v.q)}`).join(" · ")}
              </p>
            )}
          </Card>
        );
      })}
    </>
  );
}

function Cell({ label, value, bad }: { label: string; value: string; bad?: boolean }) {
  return (
    <div className="rounded-lg bg-neutral-50 py-2">
      <div className={`font-semibold tabular-nums ${bad ? "text-red-600" : ""}`}>{value}</div>
      <div className="text-xs text-neutral-500">{label}</div>
    </div>
  );
}
