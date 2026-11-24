import Link from "next/link";
import { HandCoins, Plus, Search } from "lucide-react";
import { listCustomers } from "@/modules/customers/data";
import { getSalespeople } from "@/modules/core/data";
import { cedis } from "@/modules/core/format";
import { Empty, Pagination, Tabs, buttonClass, inputClass, secondaryButtonClass } from "@/components/ui";
import { PhoneLinks } from "@/components/PhoneLinks";

const PER_PAGE = [25, 50, 100];

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string; sp?: string; page?: string; per?: string }>;
}) {
  const { q = "", tab = "all", sp = "", page: rawPage, per: rawPer } = await searchParams;
  const [customers, salespeople] = await Promise.all([listCustomers(), getSalespeople()]);

  const needle = q.trim().toLowerCase();
  const digits = needle.replace(/\D/g, "").replace(/^0/, "");
  const matching = customers.filter(
    (c) =>
      (!sp || (sp === "none" ? !c.salesperson_id : c.salesperson_id === sp)) &&
      (!needle ||
        c.name.toLowerCase().includes(needle) ||
        (c.code ?? "").toLowerCase().includes(needle) ||
        (c.area ?? "").toLowerCase().includes(needle) ||
        (digits.length >= 4 && `${c.phone ?? ""} ${c.phone2 ?? ""}`.includes(digits))),
  );
  const owing = matching.filter((c) => c.balance > 0.004);
  const filtered = tab === "owing" ? owing : matching;
  const totalOwed = owing.reduce((s, c) => s + c.balance, 0);

  const per = PER_PAGE.includes(Number(rawPer)) ? Number(rawPer) : 25;
  const pages = Math.max(Math.ceil(filtered.length / per), 1);
  const page = Math.min(Math.max(Number(rawPage) || 1, 1), pages);
  const shown = filtered.slice((page - 1) * per, page * per);
  const url = (o: { tab?: string; page?: number; per?: number }) => {
    const p = new URLSearchParams();
    if ((o.tab ?? tab) !== "all") p.set("tab", o.tab ?? tab);
    if (q) p.set("q", q);
    if (sp) p.set("sp", sp);
    if ((o.page ?? 1) > 1) p.set("page", String(o.page));
    if ((o.per ?? per) !== 25) p.set("per", String(o.per ?? per));
    return `/customers${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <header className="mb-4 flex flex-wrap items-start gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Customers</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {customers.length} shops · {cedis(customers.reduce((s, c) => s + Math.max(c.balance, 0), 0))} owed in total
          </p>
        </div>
        <Link href="/debtors" className={secondaryButtonClass}>
          <HandCoins className="h-4 w-4" /> Debtors list
        </Link>
        <Link href="/customers/new" className={buttonClass}>
          <Plus className="h-4 w-4" /> Add customer
        </Link>
      </header>

      <Tabs
        active={tab === "owing" ? "owing" : "all"}
        tabs={[
          { key: "all", label: "All", count: matching.length, tone: "info", href: url({ tab: "all" }) },
          { key: "owing", label: "Owing money", count: owing.length, tone: "bad", href: url({ tab: "owing" }) },
        ]}
      />
      <form className="mb-4 flex flex-wrap items-center gap-3 rounded-b-xl border border-t-0 border-neutral-200/80 bg-white p-4 lg:px-6">
        {tab === "owing" && <input type="hidden" name="tab" value="owing" />}
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input name="q" defaultValue={q} placeholder="Search name, visit code, area or phone" className={`${inputClass} pl-9`} />
        </div>
        <select name="sp" defaultValue={sp} className={`${inputClass.replace("w-full", "")} w-auto`} aria-label="Salesperson">
          <option value="">All salespeople</option>
          <option value="none">Not assigned</option>
          {salespeople.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <button className={secondaryButtonClass}>Filter</button>
        {tab === "owing" && <span className="ml-auto text-sm font-medium text-red-600">{cedis(totalOwed)} owed</span>}
      </form>

      <section className="overflow-hidden rounded-xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="hidden grid-cols-[2fr_1.4fr_1fr_1fr_8rem] gap-4 border-b border-neutral-100 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 md:grid">
          <span>Shop</span>
          <span>Phone</span>
          <span>Area</span>
          <span>Salesperson</span>
          <span className="text-right">Owes</span>
        </div>
        {shown.length === 0 && <Empty>{needle || sp ? "No customers match." : "No customers yet."}</Empty>}
        {shown.map((c) => (
          <div
            key={c.id}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-neutral-100 px-5 py-3 last:border-0 md:grid-cols-[2fr_1.4fr_1fr_1fr_8rem]"
          >
            <Link href={`/customers/${c.id}`} className="col-start-1 row-start-1 min-w-0 hover:text-brand-700 md:col-auto md:row-auto">
              <span className={`block truncate font-medium ${c.active ? "" : "text-neutral-400 line-through"}`}>{c.name}</span>
              <span className="block text-xs text-neutral-500">{c.code ?? "No visit code"}</span>
            </Link>
            <span className="col-span-2 md:col-span-1">
              <PhoneLinks phone={c.phone} />
            </span>
            <span className="hidden truncate text-sm text-neutral-600 md:block">{c.area ?? "—"}</span>
            <span className="hidden truncate text-sm text-neutral-600 md:block">{c.salesperson ?? "—"}</span>
            <span className={`col-start-2 row-start-1 text-right font-semibold tabular-nums md:col-auto md:row-auto ${c.balance > 0.004 ? "text-red-600" : "text-neutral-400"}`}>
              {c.balance > 0.004 ? cedis(c.balance) : "—"}
            </span>
          </div>
        ))}
      </section>
      {filtered.length > 0 && (
        <Pagination page={page} pages={pages} perPage={per} perPageOptions={PER_PAGE} href={(p) => url({ page: p })} perPageHref={(n) => url({ per: n })} />
      )}
    </>
  );
}
