"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Banknote, Boxes, Home, Menu, Truck } from "lucide-react";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/sunda", label: "Sunda", icon: Truck },
  { href: "/stock", label: "Stock", icon: Boxes },
  { href: "/cash", label: "Cash", icon: Banknote },
  { href: "/more", label: "More", icon: Menu },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-10 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-2xl">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={`flex flex-col items-center gap-0.5 py-2 text-xs ${active ? "text-brand-600" : "text-neutral-500"}`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
