import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, Home, Pencil, Search } from "lucide-react";

export function PageHeader({ title, back, action }: { title: string; back?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center gap-3">
      {back && (
        <Link href={back} className="no-print -ml-1 rounded-lg px-2 py-1 text-xl text-neutral-500 hover:bg-neutral-200" aria-label="Back">
          ←
        </Link>
      )}
      <h1 className="flex-1 text-2xl font-semibold tracking-tight">{title}</h1>
      {action}
    </header>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`mb-4 rounded-xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:p-6 ${className}`}>
      {children}
    </section>
  );
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">{children}</h2>;
}

export const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 outline-none placeholder:text-neutral-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100";

export const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 font-medium text-white shadow-sm hover:bg-brand-700 disabled:opacity-50";

export const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 font-medium text-neutral-800 hover:bg-neutral-50";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-sm text-neutral-600">{label}</span>
      {children}
    </label>
  );
}

export function LinkButton({ href, children, secondary }: { href: string; children: React.ReactNode; secondary?: boolean }) {
  return (
    <Link href={href} className={secondary ? secondaryButtonClass : buttonClass}>
      {children}
    </Link>
  );
}

export function Notice({ error, ok }: { error?: string; ok?: string }) {
  if (!error && !ok) return null;
  return (
    <p className={`mb-4 rounded-lg px-3 py-2 text-sm ${error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
      {error ?? ok}
    </p>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "bad" | "good" }) {
  const color = tone === "bad" ? "text-red-600" : tone === "good" ? "text-emerald-600" : "";
  return (
    <div className="rounded-xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className={`mt-1 text-lg font-semibold tabular-nums lg:text-2xl ${color}`}>{value}</div>
      {hint && <div className="text-xs text-neutral-500">{hint}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-4 text-center text-sm text-neutral-500">{children}</p>;
}

export type Tone = "neutral" | "good" | "bad" | "warn" | "info" | "purple";

const softTones: Record<Tone, string> = {
  neutral: "bg-neutral-100 text-neutral-700",
  good: "bg-emerald-50 text-emerald-700",
  bad: "bg-red-50 text-red-700",
  warn: "bg-amber-50 text-amber-800",
  info: "bg-brand-50 text-brand-700",
  purple: "bg-violet-50 text-violet-700",
};

const solidTones: Record<Tone, string> = {
  neutral: "bg-neutral-500 text-white",
  good: "bg-emerald-500 text-white",
  bad: "bg-red-500 text-white",
  warn: "bg-amber-400 text-white",
  info: "bg-brand-600 text-white",
  purple: "bg-violet-500 text-white",
};

export function Badge({ children, tone = "neutral", solid }: { children: React.ReactNode; tone?: Tone; solid?: boolean }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${(solid ? solidTones : softTones)[tone]}`}>
      {children}
    </span>
  );
}

export function Row({ children, href }: { children: React.ReactNode; href?: string }) {
  const cls = "flex items-center justify-between gap-3 border-b border-neutral-100 py-2.5 last:border-0";
  return href ? (
    <Link href={href} className={`${cls} hover:bg-neutral-50`}>
      {children}
    </Link>
  ) : (
    <div className={cls}>{children}</div>
  );
}

/** Underlined tabs with a count pill, driven by a query-string value. */
export function Tabs({ tabs, active }: { tabs: { href: string; label: string; count: number; tone: Tone; key: string }[]; active: string }) {
  return (
    <nav className="-mx-4 mb-0 flex gap-1 overflow-x-auto border-b border-neutral-200 px-4 lg:mx-0 lg:px-0">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-[15px] ${
              on ? "border-brand-600 font-medium text-neutral-900" : "border-transparent text-neutral-600 hover:text-neutral-900"
            }`}
          >
            {t.label}
            <Badge tone={t.tone} solid>
              {t.count}
            </Badge>
          </Link>
        );
      })}
    </nav>
  );
}

/** GET search box; keeps other query params via hidden inputs. */
export function SearchBox({ name = "q", value, placeholder = "Search", keep = {} }: {
  name?: string;
  value?: string;
  placeholder?: string;
  keep?: Record<string, string | undefined>;
}) {
  return (
    <form className="relative w-full max-w-sm">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
      <input name={name} defaultValue={value} placeholder={placeholder} className={`${inputClass} pl-9`} />
    </form>
  );
}

const softButtonTones = {
  blue: "bg-brand-50 text-brand-700 hover:bg-brand-100",
  purple: "bg-violet-50 text-violet-700 hover:bg-violet-100",
  amber: "bg-amber-50 text-amber-700 hover:bg-amber-100",
  red: "bg-red-50 text-red-600 hover:bg-red-100",
};

/** Tinted button used for secondary header actions (Print, Request pickup…). */
export const softButtonClass = (tone: keyof typeof softButtonTones = "blue") =>
  `inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium ${softButtonTones[tone]}`;

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="no-print mb-2 flex flex-wrap items-center gap-1.5 text-sm text-neutral-500">
      <Link href="/" aria-label="Home" className="hover:text-neutral-800">
        <Home className="h-4 w-4" />
      </Link>
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1.5">
          <ChevronRight className="h-3.5 w-3.5 text-neutral-400" />
          {it.href ? (
            <Link href={it.href} className="hover:text-neutral-800">
              {it.label}
            </Link>
          ) : (
            <span className="text-brand-600">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/** Side-panel card with a title and an optional Edit link. */
export function InfoCard({ title, editHref, children }: { title: string; editHref?: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-neutral-100 p-5 last:border-0 lg:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        {editHref && (
          <Link href={editHref} className="no-print flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-800">
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 grid grid-cols-[8rem_1fr] gap-3 text-[15px] last:mb-0">
      <span className="text-neutral-500">{label}</span>
      <span>{children}</span>
    </div>
  );
}

/** Edit-page section: title and description on the left, form card on the right. */
export function FormSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="mb-6 grid gap-4 lg:grid-cols-[16rem_1fr] lg:gap-8">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-neutral-500">{description}</p>}
      </div>
      <div className="rounded-xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:p-6">
        {children}
      </div>
    </div>
  );
}

/** Save bar pinned to the bottom of edit pages (sits above the phone bottom nav). */
export function StickyFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="no-print fixed inset-x-0 bottom-[57px] z-10 border-t border-neutral-200 bg-white/95 backdrop-blur lg:bottom-0 lg:left-[272px]">
      <div className="mx-auto flex max-w-[1600px] justify-end gap-3 px-4 py-3 lg:px-6">{children}</div>
    </div>
  );
}

const tileColors = [
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-800",
  "bg-rose-100 text-rose-800",
  "bg-emerald-100 text-emerald-800",
  "bg-violet-100 text-violet-800",
];

/** Stand-in for a product photo: first two letters on a colour picked from the name. */
export function ProductTile({ name, size = "md" }: { name: string; size?: "xs" | "sm" | "md" }) {
  const color = tileColors[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % tileColors.length];
  const dims =
    size === "xs" ? "h-9 w-9 text-sm" : size === "sm" ? "h-12 w-12 text-base" : "h-16 w-16 text-xl lg:h-20 lg:w-20 lg:text-2xl";
  return (
    <div className={`grid shrink-0 place-items-center rounded-lg font-semibold ${dims} ${color}`}>
      {name.slice(0, 2).toUpperCase()}
    </div>
  );
}

/** Page numbers with ellipses: 1 2 3 … 8 9 10 */
function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set([1, 2, 3, page - 1, page, page + 1, pages - 2, pages - 1, pages].filter((p) => p >= 1 && p <= pages));
  const out: (number | "…")[] = [];
  [...keep].sort((a, b) => a - b).forEach((p, i, arr) => {
    if (i && p - arr[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

export function Pagination({ page, pages, href, perPage, perPageOptions = [6, 12, 24], perPageHref }: {
  page: number;
  pages: number;
  href: (page: number) => string;
  perPage: number;
  perPageOptions?: number[];
  perPageHref: (perPage: number) => string;
}) {
  const box = "grid h-10 min-w-10 place-items-center rounded-lg border px-3 text-sm";
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-2 text-sm text-neutral-600">
        Results per page:
        {perPageOptions.map((n) => (
          <Link key={n} href={perPageHref(n)} className={`${box} ${n === perPage ? "border-brand-600 text-brand-700" : "border-neutral-300 bg-white"}`}>
            {n}
          </Link>
        ))}
      </div>
      {pages > 1 && (
        <nav className="flex flex-wrap items-center gap-2">
          <Link
            href={href(Math.max(page - 1, 1))}
            aria-disabled={page === 1}
            className={`${box} gap-2 border-neutral-300 bg-white ${page === 1 ? "pointer-events-none opacity-40" : ""}`}
          >
            <span className="flex items-center gap-2"><ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Previous</span></span>
          </Link>
          {pageList(page, pages).map((p, i) =>
            p === "…" ? (
              <span key={`e${i}`} className={`${box} border-neutral-300 bg-white`}>…</span>
            ) : (
              <Link key={p} href={href(p)} className={`${box} ${p === page ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-300 bg-white"}`}>
                {p}
              </Link>
            ),
          )}
          <Link
            href={href(Math.min(page + 1, pages))}
            aria-disabled={page === pages}
            className={`${box} border-neutral-300 bg-white ${page === pages ? "pointer-events-none opacity-40" : ""}`}
          >
            <span className="flex items-center gap-2"><span className="hidden sm:inline">Next</span> <ArrowRight className="h-4 w-4" /></span>
          </Link>
        </nav>
      )}
    </div>
  );
}
