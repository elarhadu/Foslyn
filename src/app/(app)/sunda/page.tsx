import Link from "next/link";
import { CalendarDays, Download, Plus, Truck } from "lucide-react";
import { cedis, prettyDate, qty } from "@/modules/core/format";
import { getOrderSummaries, type OrderLine, type OrderSummary } from "@/modules/sunda/orders";
import { getTargetProgress } from "@/modules/sunda/data";
import { Badge, Empty, Pagination, ProductTile, SearchBox, Tabs, buttonClass, secondaryButtonClass, type Tone } from "@/components/ui";
import { ExpandableItems } from "@/components/ExpandableItems";

const TABS = [
  { key: "all", label: "All", tone: "info" },
  { key: "waiting", label: "Waiting approval", tone: "warn" },
  { key: "collecting", label: "To collect", tone: "good" },
  { key: "collected", label: "Collected", tone: "purple" },
] as const satisfies readonly { key: string; label: string; tone: Tone }[];

type TabKey = (typeof TABS)[number]["key"];

export default async function SundaPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; page?: string; per?: string }> }) {
  const { tab: rawTab, q = "", page: rawPage, per: rawPer } = await searchParams;
  const tab: TabKey = TABS.some((t) => t.key === rawTab) ? (rawTab as TabKey) : "all";
  const [orders, target] = await Promise.all([getOrderSummaries(), getTargetProgress()]);

  const needle = q.trim().toLowerCase();
  const matching = needle
    ? orders.filter((o) => o.sunda_ref.toLowerCase().includes(needle) || o.lines.some((l) => l.name.toLowerCase().includes(needle)))
    : orders;
  const inTab = (o: OrderSummary, key: TabKey) => key === "all" || o.stage === key;
  const filtered = matching.filter((o) => inTab(o, tab));
  const per = [6, 12, 24].includes(Number(rawPer)) ? Number(rawPer) : 12;
  const pages = Math.max(Math.ceil(filtered.length / per), 1);
  const page = Math.min(Math.max(Number(rawPage) || 1, 1), pages);
  const shown = filtered.slice((page - 1) * per, page * per);

  const url = (o: { tab?: string; page?: number; per?: number }) => {
    const p = new URLSearchParams();
    if ((o.tab ?? tab) !== "all") p.set("tab", o.tab ?? tab);
    if (q) p.set("q", q);
    if ((o.page ?? 1) > 1) p.set("page", String(o.page));
    if ((o.per ?? per) !== 12) p.set("per", String(o.per ?? per));
    return `/sunda${p.size ? `?${p}` : ""}`;
  };
  const href = (key: string) => url({ tab: key });

  return (
    <>
      <header className="mb-4 flex flex-wrap items-start gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Sunda orders</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {cedis(target.done)} of {cedis(target.target)} target this month · {target.daysLeft} days left
          </p>
        </div>
        <a href="/sunda/export" download className={secondaryButtonClass}>
          <Download className="h-4 w-4" /> Export
        </a>
        <Link href="/sunda/new" className={buttonClass}>
          <Plus className="h-4 w-4" /> New order
        </Link>
      </header>

      <Tabs
        active={tab}
        tabs={TABS.map((t) => ({ ...t, href: href(t.key), count: matching.filter((o) => inTab(o, t.key)).length }))}
      />
      <div className="mb-4 rounded-b-xl border border-t-0 border-neutral-200/80 bg-white p-4 lg:px-6">
        <SearchBox
          value={q}
          placeholder="Search order ID or product"
          keep={{ tab: tab === "all" ? undefined : tab, per: per === 12 ? undefined : String(per) }}
        />
      </div>

      {shown.length === 0 && (
        <div className="rounded-xl border border-neutral-200/80 bg-white p-6">
          <Empty>{needle ? `No orders match “${q}”.` : "No orders here."}</Empty>
        </div>
      )}
      {shown.map((o) => (
        <OrderCard key={o.id} order={o} />
      ))}
      {filtered.length > 0 && (
        <Pagination
          page={page}
          pages={pages}
          perPage={per}
          href={(p) => url({ page: p })}
          perPageHref={(n) => url({ per: n })}
        />
      )}
    </>
  );
}

const statusBadge: Record<OrderSummary["status"], { label: string; tone: Tone }> = {
  placed: { label: "Waiting approval", tone: "neutral" },
  approved: { label: "Approved", tone: "good" },
  cancelled: { label: "Cancelled", tone: "bad" },
};

function OrderCard({ order: o }: { order: OrderSummary }) {
  const pct = o.ordered ? Math.round((o.collected / o.ordered) * 100) : 0;
  const stage =
    o.stage === "collected" ? { label: "Fully collected", dot: "bg-emerald-500" }
    : o.collected > 0 ? { label: `${pct}% collected`, dot: "bg-amber-400" }
    : { label: "Not collected", dot: "bg-neutral-400" };
  const [first, ...rest] = o.lines;
  const open = o.stage === "collecting" || o.stage === "waiting";

  return (
    <article className="mb-4 rounded-xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:p-6">
      <div className="flex items-start gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <Link href={`/sunda/${o.id}`} className="text-lg font-semibold hover:text-brand-700 lg:text-xl">
            Order {o.sunda_ref}
          </Link>
          <Badge tone={statusBadge[o.status].tone} solid>
            {statusBadge[o.status].label}
          </Badge>
        </div>
        <span className="text-xl font-bold tabular-nums lg:text-2xl">{cedis(o.amount_paid)}</span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600 lg:text-[15px]">
        <span className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-neutral-500" /> {prettyDate(o.order_date)}
        </span>
        <span className="text-neutral-300">|</span>
        {o.lastWaybill ? (
          <span>
            Last waybill: <span className="font-medium text-brand-600">{o.lastWaybill}</span>
          </span>
        ) : (
          <span>{o.pickups ? `${o.pickups} pickup${o.pickups > 1 ? "s" : ""}` : "No pickups yet"}</span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm">
          <span className={`h-2 w-2 rounded-full ${stage.dot}`} /> {stage.label}
        </span>
        {o.pickups > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-700">
            <Truck className="h-4 w-4" /> {o.pickups} pickup{o.pickups > 1 ? "s" : ""}
          </span>
        )}
        {o.waybillShort > 0 && (
          <span className="rounded-lg bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600">
            Short on waybill: {qty(o.waybillShort)}
          </span>
        )}
        <div className="ml-auto flex w-full gap-2 pt-2 sm:w-auto sm:pt-0">
          {open && o.status !== "cancelled" && (
            <Link href={`/sunda/${o.id}/pickup`} className={`${secondaryButtonClass} flex-1 py-2 sm:flex-none`}>
              <Plus className="h-4 w-4" /> Add pickup
            </Link>
          )}
          <Link href={`/sunda/${o.id}`} className={`${buttonClass} flex-1 py-2 sm:flex-none`}>
            View details
          </Link>
        </div>
      </div>

      {first && (
        <div className="mt-5">
          <ExpandableItems count={rest.length} more={rest.map((l) => <LineItem key={l.product_id} line={l} />)}>
            <LineItem line={first} />
          </ExpandableItems>
        </div>
      )}
    </article>
  );
}

function LineItem({ line: l }: { line: OrderLine }) {
  return (
    <div className="flex gap-4">
      <ProductTile name={l.name} />
      <div className="min-w-0 text-sm lg:text-[15px]">
        <p className="truncate text-base font-medium lg:text-lg">{l.name}</p>
        <p className="mt-1 text-neutral-600">
          Ordered: <span className="font-medium text-neutral-900">{qty(l.ordered)} {l.unit}</span>
        </p>
        <p className="text-neutral-600">
          Collected: <span className="font-medium text-brand-600">{qty(l.collected)}</span>
          <span className="mx-2 text-neutral-300">·</span>
          At Sunda: <span className={`font-medium ${l.remaining > 0 ? "text-brand-600" : "text-neutral-900"}`}>{qty(Math.max(l.remaining, 0))}</span>
        </p>
      </div>
    </div>
  );
}
