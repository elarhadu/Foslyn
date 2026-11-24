import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Pencil, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { setOrderStatus } from "@/modules/sunda/actions";
import { getOrderSummaries } from "@/modules/sunda/orders";
import { cedis, prettyDate, qty } from "@/modules/core/format";
import {
  Badge, Breadcrumbs, InfoCard, InfoRow, Notice, ProductTile, buttonClass, softButtonClass, type Tone,
} from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";

const statusBadge: Record<string, { label: string; tone: Tone }> = {
  placed: { label: "Waiting approval", tone: "neutral" },
  approved: { label: "Approved", tone: "good" },
  cancelled: { label: "Cancelled", tone: "bad" },
};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" });

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const { error, ok } = await searchParams;
  const supabase = await createClient();
  const [[order], { data: pickups }] = await Promise.all([
    getOrderSummaries(id),
    supabase
      .from("pickups")
      .select("id, waybill_no, pickup_date, created_at, pickup_items(qty_waybill, qty_received)")
      .eq("order_id", id)
      .order("created_at"),
  ]);
  if (!order) notFound();

  const open = order.stage === "waiting" || order.stage === "collecting";
  const pct = order.ordered ? Math.round((order.collected / order.ordered) * 100) : 0;
  const atSunda = order.lines.reduce((s, l) => s + Math.max(l.remaining, 0), 0);
  const status = statusBadge[order.status];

  return (
    <>
      <Breadcrumbs items={[{ label: "Sunda", href: "/sunda" }, { label: "Orders", href: "/sunda" }, { label: "Order details" }]} />
      <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Order {order.sunda_ref}</h1>
          <span className="text-neutral-500">{prettyDate(order.order_date)}</span>
          <Badge tone={status.tone} solid>{status.label}</Badge>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          {order.status === "placed" && (
            <form action={setOrderStatus}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="status" value="approved" />
              <button className={softButtonClass("amber")}>
                <Check className="h-4 w-4" /> Mark approved
              </button>
            </form>
          )}
          <PrintButton label="Print order" className={softButtonClass("purple")} />
          {order.status !== "cancelled" && (
            <Link href={`/sunda/${id}/edit`} className={softButtonClass("blue")}>
              <Pencil className="h-4 w-4" /> Edit order
            </Link>
          )}
          {open && (
            <Link href={`/sunda/${id}/pickup`} className={`${buttonClass} py-2 text-sm`}>
              <Plus className="h-4 w-4" /> Add pickup
            </Link>
          )}
        </div>
      </header>

      <Notice error={error} ok={ok === "saved" ? "Order updated." : undefined} />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="rounded-xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <h2 className="border-b border-neutral-100 px-5 py-4 text-lg font-semibold lg:px-6">Order details</h2>
            <div className="space-y-5 p-5 lg:p-6">
              {order.lines.map((l) => (
                <div key={l.product_id} className="flex gap-4">
                  <ProductTile name={l.name} />
                  <div className="min-w-0 flex-1 text-sm lg:text-[15px]">
                    <p className="truncate text-base font-medium lg:text-lg">{l.name}</p>
                    <p className="mt-1 text-neutral-600">
                      Collected: <span className="font-medium text-brand-600">{qty(l.collected)}</span>
                      <span className="mx-2 text-neutral-300">·</span>
                      At Sunda: <span className="font-medium text-brand-600">{qty(Math.max(l.remaining, 0))}</span>
                    </p>
                    {l.remaining < 0 && <p className="text-amber-700">{qty(-l.remaining)} more than ordered</p>}
                  </div>
                  <span className="text-right font-semibold tabular-nums">
                    {qty(l.ordered)} <span className="block text-sm font-normal text-neutral-500">{l.unit}</span>
                  </span>
                </div>
              ))}
              <dl className="ml-auto grid max-w-xs grid-cols-2 gap-y-3 border-t border-neutral-100 pt-5 text-[15px] tabular-nums">
                <dt className="text-neutral-500">Ordered</dt>
                <dd className="text-right">{qty(order.ordered)}</dd>
                <dt className="text-neutral-500">Collected</dt>
                <dd className="text-right">{qty(order.collected)}</dd>
                <dt className="text-neutral-500">Still at Sunda</dt>
                <dd className="text-right">{qty(atSunda)}</dd>
                <dt className="font-semibold">Amount paid</dt>
                <dd className="text-right font-semibold">{cedis(order.amount_paid)}</dd>
              </dl>
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <h2 className="border-b border-neutral-100 px-5 py-4 text-lg font-semibold lg:px-6">Order history</h2>
            <ol className="p-5 lg:p-6">
              <TimelineItem title="Order placed with Sunda" when={dateTime(order.created_at)} done />
              {order.approved_at && <TimelineItem title="Approved on WhatsApp" when={dateTime(order.approved_at)} done />}
              {(pickups ?? []).map((p, i) => {
                const items = p.pickup_items as { qty_waybill: number; qty_received: number }[];
                const waybill = items.reduce((s, x) => s + Number(x.qty_waybill), 0);
                const received = items.reduce((s, x) => s + Number(x.qty_received), 0);
                return (
                  <TimelineItem key={p.id} title={`Pickup ${i + 1}${p.waybill_no ? ` · Waybill ${p.waybill_no}` : ""}`} when={prettyDate(p.pickup_date)} done>
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-neutral-50 p-3 text-sm">
                      <Badge tone="info" solid>{qty(received)} received</Badge>
                      {received !== waybill && <Badge tone="bad" solid>short {qty(waybill - received)}</Badge>}
                      <Link href={`/offload/${p.id}`} className="ml-auto font-medium text-brand-600 hover:underline">
                        Offload →
                      </Link>
                    </div>
                  </TimelineItem>
                );
              })}
              {order.status === "cancelled" && <TimelineItem title="Order cancelled" done />}
              {order.stage === "collected" ? (
                <TimelineItem title="Everything collected" done last />
              ) : order.status !== "cancelled" ? (
                <TimelineItem title={`${qty(atSunda)} still to collect from Sunda`} last />
              ) : null}
            </ol>
          </section>
        </div>

        <aside className="rounded-xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <InfoCard title="Order info" editHref={order.status !== "cancelled" ? `/sunda/${id}/edit` : undefined}>
            <InfoRow label="Sunda order ID">
              <span className="font-medium text-brand-600">{order.sunda_ref}</span>
            </InfoRow>
            <InfoRow label="Order date">{prettyDate(order.order_date)}</InfoRow>
            <InfoRow label="Products">{order.lines.length}</InfoRow>
            {order.note && <InfoRow label="Note">{order.note}</InfoRow>}
          </InfoCard>
          <InfoCard title="Payment">
            <InfoRow label="Amount paid">{cedis(order.amount_paid)}</InfoRow>
            <InfoRow label="Method">Prepaid before ordering</InfoRow>
            <InfoRow label="Target month">
              {new Date(order.order_date + "T00:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}
            </InfoRow>
          </InfoCard>
          <InfoCard title="Collection">
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-neutral-500">{qty(order.collected)} of {qty(order.ordered)}</span>
              <span className="font-medium">{pct}%</span>
            </div>
            <div className="mb-4 h-2 overflow-hidden rounded-full bg-neutral-100">
              <div className={`h-full rounded-full ${pct >= 100 ? "bg-emerald-500" : "bg-brand-600"}`} style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
            <InfoRow label="Pickups">{order.pickups}</InfoRow>
            {order.lastWaybill && (
              <InfoRow label="Last waybill">
                <span className="text-brand-600">{order.lastWaybill}</span>
              </InfoRow>
            )}
            {order.waybillShort > 0 && (
              <InfoRow label="Short on waybills">
                <span className="font-medium text-red-600">{qty(order.waybillShort)}</span>
              </InfoRow>
            )}
          </InfoCard>
          {order.status !== "cancelled" && order.pickups === 0 && (
            <form action={setOrderStatus} className="no-print border-t border-neutral-100 p-5 lg:p-6">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="status" value="cancelled" />
              <button className={`${softButtonClass("red")} w-full`}>Cancel order</button>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}

function TimelineItem({ title, when, done, last, children }: {
  title: string;
  when?: string;
  done?: boolean;
  last?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {!last && <span className="absolute left-[9px] top-6 h-[calc(100%-1rem)] w-px bg-neutral-200" />}
      <span
        className={`z-[1] mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
          done ? "border-brand-600 bg-brand-600 text-white" : "border-brand-500 bg-white"
        }`}
      >
        {done && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        {when && <p className="text-sm text-neutral-500">{when}</p>}
        {children}
      </div>
    </li>
  );
}
