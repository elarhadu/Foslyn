import Link from "next/link";
import {
  AlertTriangle, ArrowDownLeft, ArrowUpRight, Banknote, ChevronRight, ClipboardCheck, Clock, PackageX,
  ShoppingBag, ShoppingCart, TrendingDown, TrendingUp, Truck, Undo2, Wallet,
} from "lucide-react";
import { cedis, cedisWhole, qty, today } from "@/modules/core/format";
import { getDashboard, type Activity } from "@/modules/dashboard/data";
import { getMe } from "@/modules/users/data";
import { InventoryChart } from "@/components/InventoryChart";
import { TargetGauge } from "@/components/TargetGauge";
import { Empty, ProductTile } from "@/components/ui";

const panel = "min-w-0 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:p-5";

const quickActions = [
  { href: "/sunda/new", label: "New Sunda order" },
  { href: "/issue", label: "Issue stock" },
  { href: "/shop", label: "Shop sale" },
  { href: "/stock/count", label: "Count stock" },
  { href: "/cash", label: "Cash-up" },
  { href: "/invoices", label: "Invoices" },
];

/**
 * The desktop dashboard never scrolls, so on shorter laptop screens the lists give up rows
 * (4 → 3 at ≤860px tall, → 2 at ≤780px) and the KPI notes hide, leaving the chart row enough height.
 */
const shortScreenHidden = "[@media(min-width:1024px)_and_(max-height:860px)]:hidden";
const veryShortScreenHidden = "[@media(min-width:1024px)_and_(max-height:780px)]:hidden";
const rowVisibility = (i: number) => (i >= 3 ? shortScreenHidden : i === 2 ? veryShortScreenHidden : "");

function greeting() {
  const h = new Date().getUTCHours(); // Ghana is UTC
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function Dashboard() {
  const [d, me] = await Promise.all([getDashboard(), getMe()]);
  const firstName = me?.name.includes("@") ? "" : (me?.name.split(" ")[0] ?? "");
  const pct = d.target.target ? (d.target.done / d.target.target) * 100 : 0;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  // Active alerts first, so the one dropped on short screens is a quiet one.
  const alerts: AlertProps[] = [
    {
      href: "/stock", tone: "red" as const, icon: <PackageX className="h-[18px] w-[18px]" />, title: "Out of stock",
      detail: `${plural(d.alerts.outOfStock, "product")} with none in the warehouse`, quiet: !d.alerts.outOfStock,
    },
    {
      href: "/cash", tone: "rose" as const, icon: <Banknote className="h-[18px] w-[18px]" />, title: "Cash shortages",
      detail: d.alerts.shortages.count ? `${d.alerts.shortages.count} open · ${cedis(d.alerts.shortages.total)}` : "None open",
      quiet: !d.alerts.shortages.count,
    },
    {
      href: "/stock", tone: "amber" as const, icon: <AlertTriangle className="h-[18px] w-[18px]" />, title: "Low stock",
      detail: `${plural(d.alerts.low, "item")} at or below reorder level`, quiet: !d.alerts.low,
    },
    {
      href: "/sunda?tab=waiting", tone: "blue" as const, icon: <Clock className="h-[18px] w-[18px]" />, title: "Waiting approval",
      detail: `${plural(d.alerts.waitingApproval, "Sunda order")} not yet approved`, quiet: !d.alerts.waitingApproval,
    },
  ].sort((a, b) => Number(a.quiet) - Number(b.quiet));

  return (
    // Desktop: fills the window exactly (top bar 4rem + 1px border, main padding 2.5rem), the chart row absorbs the slack.
    <div className="space-y-4 lg:flex lg:h-[calc(100dvh-6.5rem-1px)] lg:min-h-[600px] lg:flex-col lg:gap-4 lg:space-y-0">
      <div className="grid shrink-0 gap-4 lg:grid-cols-3 xl:grid-cols-[1.15fr_1fr_1fr_1fr]">
        <header className="flex flex-col justify-center lg:col-span-3 xl:col-span-1">
          <p className="text-sm text-neutral-500">{greeting()}</p>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back{firstName ? `, ${firstName}` : ""}!</h1>
          <p className={`text-sm text-neutral-500 ${veryShortScreenHidden}`}>Here&apos;s what&apos;s happening with your stock today.</p>
        </header>
        <KpiCard
          label="Stock value on hand"
          value={cedisWhole(d.kpis.stockValue.now)}
          change={d.kpis.stockValue.change}
          note="since the 1st"
          icon={<Wallet className="h-[18px] w-[18px]" />}
          iconClass="bg-brand-600"
        />
        <KpiCard
          label="Bought from Sunda"
          value={cedisWhole(d.kpis.bought.now)}
          change={d.kpis.bought.change}
          note="vs same days last month"
          icon={<Truck className="h-[18px] w-[18px]" />}
          iconClass="bg-violet-500"
        />
        <KpiCard
          label="Items running low"
          value={String(d.kpis.low.count)}
          note={`of ${d.kpis.low.of} active products`}
          icon={<AlertTriangle className="h-[18px] w-[18px]" />}
          iconClass={d.kpis.low.count ? "bg-amber-500" : "bg-emerald-500"}
          href="/stock"
        />
      </div>

      <div className="grid grid-cols-3 gap-2 lg:hidden">
        {quickActions.map((a) => (
          <Link key={a.href} href={a.href} className="rounded-xl border border-neutral-200 bg-white px-2 py-3 text-center text-sm font-medium">
            {a.label}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[1.75fr_1fr]">
        <section className={`${panel} flex flex-col`}>
          <InventoryChart monthly={d.chart.monthly} weekly={d.chart.weekly} />
        </section>
        <section className={`${panel} flex flex-col`}>
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Sunda target</h2>
            <span className="text-sm text-neutral-500">{d.target.daysLeft} days left</span>
          </div>
          <div className="relative h-44 lg:h-auto lg:min-h-0 lg:flex-1">
            <TargetGauge pct={pct} className="absolute inset-0 h-full w-full" />
          </div>
          <div className="flex justify-between border-t border-neutral-100 pt-3">
            <div>
              <p className="text-sm text-neutral-500">Ordered this month</p>
              <p className="font-semibold tabular-nums">{cedisWhole(d.target.done)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-neutral-500">Target</p>
              <p className="font-semibold tabular-nums">{cedisWhole(d.target.target)}</p>
            </div>
          </div>
        </section>
      </div>

      <div className="grid shrink-0 gap-4 lg:grid-cols-3">
        <section className={panel}>
          <h2 className="mb-3 text-lg font-semibold">Recent activity</h2>
          {d.activities.length === 0 && <Empty>Nothing yet today.</Empty>}
          <ul className="space-y-2">
            {d.activities.map((a, i) => (
              <li key={i} className={rowVisibility(i)}>
                <ActivityRow a={a} />
              </li>
            ))}
          </ul>
        </section>

        <section className={panel}>
          <h2 className="mb-3 text-lg font-semibold">Alerts &amp; notifications</h2>
          <ul className="space-y-2">
            {alerts.map((a, i) => (
              <AlertRow key={a.title} {...a} className={rowVisibility(i)} />
            ))}
          </ul>
        </section>

        <section className={panel}>
          <h2 className="mb-3 text-lg font-semibold">Top products this month</h2>
          {d.top.length === 0 && <Empty>No stock has gone out this month yet.</Empty>}
          <ul className="space-y-2">
            {d.top.map((p, i) => (
              <li key={p.id} className={`flex items-center gap-3 rounded-xl bg-neutral-50 p-2.5 ${rowVisibility(i)}`}>
                <ProductTile name={p.name} size="xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="text-sm text-neutral-500">per {p.unit}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums">{cedis(p.value)}</p>
                  <p className="text-sm text-neutral-500">{qty(p.out)} out</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function KpiCard({ label, value, change, note, icon, iconClass, href }: {
  label: string;
  value: string;
  change?: number | null;
  note: string;
  icon: React.ReactNode;
  iconClass: string;
  href?: string;
}) {
  const up = (change ?? 0) >= 0;
  const body = (
    <div className={`${panel} relative h-full overflow-hidden [@media(min-width:1024px)_and_(max-height:860px)]:py-3`}>
      <div className="flex items-start justify-between">
        <p className="text-sm text-neutral-500">{label}</p>
        <span className={`grid h-9 w-9 place-items-center rounded-full text-white shadow-sm ${iconClass}`}>{icon}</span>
      </div>
      <p className="mt-1 flex flex-wrap items-baseline gap-2">
        <span className="text-2xl font-semibold tabular-nums">{value}</span>
        {change != null && (
          <span className={`flex items-center gap-0.5 text-xs font-medium ${up ? "text-emerald-600" : "text-red-600"}`}>
            {up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {Math.abs(change).toFixed(0)}%
          </span>
        )}
      </p>
      <p className={`mt-1 text-sm text-neutral-500 ${veryShortScreenHidden}`}>{note}</p>
      <span className={`pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full opacity-[0.06] ${iconClass}`} />
    </div>
  );
  return href ? <Link href={href} className="block hover:opacity-90">{body}</Link> : body;
}

const activityIcons: Record<Activity["kind"], { icon: React.ElementType; cls: string }> = {
  pickup: { icon: ArrowDownLeft, cls: "bg-brand-50 text-brand-600" },
  issue: { icon: ArrowUpRight, cls: "bg-amber-50 text-amber-600" },
  return: { icon: Undo2, cls: "bg-sky-50 text-sky-600" },
  sale: { icon: ShoppingBag, cls: "bg-emerald-50 text-emerald-600" },
  cash: { icon: Banknote, cls: "bg-rose-50 text-rose-600" },
  count: { icon: ClipboardCheck, cls: "bg-violet-50 text-violet-600" },
  order: { icon: ShoppingCart, cls: "bg-brand-50 text-brand-600" },
};

function ActivityRow({ a }: { a: Activity }) {
  const { icon: Icon, cls } = activityIcons[a.kind];
  const at = new Date(a.at);
  const sameDay = a.at.slice(0, 10) === today();
  const time = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  const when = sameDay ? time : at.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <Link href={a.href} className="flex items-center gap-3 rounded-xl bg-neutral-50 p-2.5 hover:bg-neutral-100">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${cls}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{a.title}</p>
        <p className="truncate text-sm text-neutral-500">{a.detail}</p>
      </div>
      <span className="shrink-0 text-xs text-neutral-500">{when}</span>
    </Link>
  );
}

const alertTones = {
  red: { row: "bg-red-50/70", icon: "bg-red-100 text-red-600" },
  rose: { row: "bg-rose-50/70", icon: "bg-rose-100 text-rose-600" },
  amber: { row: "bg-amber-50/70", icon: "bg-amber-100 text-amber-600" },
  blue: { row: "bg-brand-50/70", icon: "bg-brand-100 text-brand-600" },
};

type AlertProps = {
  href: string;
  tone: keyof typeof alertTones;
  icon: React.ReactNode;
  title: string;
  detail: string;
  quiet?: boolean;
  className?: string;
};

function AlertRow({ href, tone, icon, title, detail, quiet, className = "" }: AlertProps) {
  const t = quiet ? { row: "bg-neutral-50", icon: "bg-neutral-100 text-neutral-400" } : alertTones[tone];
  return (
    <li className={className}>
      <Link href={href} className={`flex items-center gap-3 rounded-xl p-2.5 hover:brightness-[0.98] ${t.row}`}>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${t.icon}`}>{icon}</span>
        <div className="min-w-0 flex-1">
          <p className={`font-medium ${quiet ? "text-neutral-500" : ""}`}>{title}</p>
          <p className="truncate text-sm text-neutral-500">{detail}</p>
        </div>
        <ChevronRight className="h-4 w-4 text-neutral-400" />
      </Link>
    </li>
  );
}
