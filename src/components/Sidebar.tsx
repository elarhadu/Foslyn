"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote, Boxes, ChevronRight, ClipboardCheck, FileText, HandCoins, Home, LogOut, Package, ArrowLeftRight,
  ShoppingBag, Store, Truck, UserCog, Users,
} from "lucide-react";
import { signOut } from "@/modules/core/auth";

export type SidebarCounts = { openOrders: number; products: number; openShortages: number };

type Item = { href: string; label: string; icon: React.ElementType; count?: keyof SidebarCounts; alert?: boolean };

const main: Item[] = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/sunda", label: "Sunda orders", icon: Truck, count: "openOrders" },
  { href: "/stock", label: "Stock", icon: Boxes },
  { href: "/issue", label: "Issue / return", icon: ArrowLeftRight },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/shop", label: "Shop sales", icon: ShoppingBag },
  { href: "/customers", label: "Customers", icon: Store },
  { href: "/debtors", label: "Debtors", icon: HandCoins },
  { href: "/cash", label: "Cash-up", icon: Banknote, count: "openShortages", alert: true },
  { href: "/stock/count", label: "Stock count", icon: ClipboardCheck },
];

const settings: Item[] = [
  { href: "/products", label: "Products", icon: Package, count: "products" },
  { href: "/salespeople", label: "Salespeople", icon: Users },
];

const adminOnly: Item[] = [{ href: "/users", label: "Users", icon: UserCog }];

export function Sidebar({ counts, isAdmin }: { counts: SidebarCounts; isAdmin: boolean }) {
  const path = usePathname();
  const config = isAdmin ? [...settings, ...adminOnly] : settings;
  // Longest matching prefix wins, so /stock/count doesn't also light up /stock.
  const all = [...main, ...config];
  const active = all
    .filter((i) => (i.href === "/" ? path === "/" : path === i.href || path.startsWith(i.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const link = (i: Item) => {
    const on = i.href === active;
    const n = i.count ? counts[i.count] : 0;
    const Icon = i.icon;
    return (
      <li key={i.href}>
        <Link
          href={i.href}
          className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors ${
            on ? "bg-brand-600 text-white shadow-sm" : "text-neutral-300 hover:bg-white/5 hover:text-white"
          }`}
        >
          <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
          <span className="flex-1">{i.label}</span>
          {n > 0 && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                i.alert ? "bg-red-500 text-white" : on ? "bg-white/20 text-white" : "bg-emerald-500 text-white"
              }`}
            >
              {n}
            </span>
          )}
          <ChevronRight className={`h-4 w-4 ${on ? "text-white" : "text-neutral-500 group-hover:text-neutral-300"}`} />
        </Link>
      </li>
    );
  };

  return (
    <aside className="no-print fixed inset-y-0 left-0 z-20 hidden w-[272px] flex-col overflow-y-auto bg-navy-900 px-4 py-6 lg:flex">
      <Link href="/" className="mb-8 flex items-center gap-2.5 px-2">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-lg font-bold text-white">F</span>
        <span>
          <span className="block text-lg font-semibold leading-tight text-white">Foslyn</span>
          <span className="block text-xs text-neutral-400">Sunda distributor</span>
        </span>
      </Link>
      <ul className="space-y-1">{main.map(link)}</ul>
      <p className="mb-2 mt-8 px-3 text-xs font-medium uppercase tracking-widest text-neutral-400">Configuration</p>
      <ul className="space-y-1">{config.map(link)}</ul>
      <form action={signOut} className="mt-auto">
        <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] text-neutral-400 hover:bg-white/5 hover:text-white">
          <LogOut className="h-5 w-5" strokeWidth={1.75} /> Sign out
        </button>
      </form>
    </aside>
  );
}
