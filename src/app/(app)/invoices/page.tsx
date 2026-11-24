import { createClient } from "@/lib/supabase/server";
import { prettyDate } from "@/modules/core/format";
import { invoiceNumber } from "@/modules/stock/invoices";
import { Card, Empty, PageHeader, Row } from "@/components/ui";

export default async function InvoicesPage() {
  const supabase = await createClient();
  const since = new Date(Date.now() - 31 * 864e5).toISOString().slice(0, 10);
  const { data } = await supabase
    .from("stock_movements")
    .select("salesperson_id, movement_date, salespeople(name)")
    .eq("type", "issue")
    .gte("movement_date", since)
    .order("movement_date", { ascending: false });

  const seen = new Set<string>();
  const invoices = (data ?? []).filter((m) => {
    const key = `${m.salesperson_id}/${m.movement_date}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return (
    <>
      <PageHeader title="Salesperson invoices" back="/more" />
      <Card>
        {invoices.length === 0 && <Empty>No stock issued in the last month.</Empty>}
        {invoices.map((m) => (
          <Row key={`${m.salesperson_id}/${m.movement_date}`} href={`/invoices/${m.salesperson_id}/${m.movement_date}`}>
            <div>
              <div className="font-medium">{(m.salespeople as unknown as { name: string }).name}</div>
              <div className="text-sm text-neutral-500">{invoiceNumber(m.movement_date, m.salesperson_id)}</div>
            </div>
            <span className="text-sm">{prettyDate(m.movement_date)}</span>
          </Row>
        ))}
      </Card>
    </>
  );
}
