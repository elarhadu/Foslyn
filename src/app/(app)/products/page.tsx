import { getProducts } from "@/modules/core/data";
import { cedis } from "@/modules/core/format";
import { Badge, Card, Empty, LinkButton, PageHeader, Row } from "@/components/ui";

export default async function ProductsPage() {
  const products = await getProducts(true);
  return (
    <>
      <PageHeader title="Products" back="/more" action={<LinkButton href="/products/new">Add</LinkButton>} />
      <Card>
        {products.length === 0 && <Empty>No products yet. Add the Sunda products you stock.</Empty>}
        {products.map((p) => (
          <Row key={p.id} href={`/products/${p.id}`}>
            <div>
              <div className="font-medium">
                {p.name} {!p.active && <Badge>inactive</Badge>}
              </div>
              <div className="text-sm text-neutral-500">
                {[p.category, p.unit].filter(Boolean).join(" · ")}
              </div>
            </div>
            <div className="text-right text-sm tabular-nums">
              <div>{cedis(p.price)}</div>
              <div className="text-neutral-500">shop {cedis(p.retail_price)}</div>
            </div>
          </Row>
        ))}
      </Card>
    </>
  );
}
