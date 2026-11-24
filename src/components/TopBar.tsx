import Link from "next/link";
import { Bell, Search } from "lucide-react";

export function TopBar({ email, openShortages }: { email: string; openShortages: number }) {
  const initial = (email[0] ?? "F").toUpperCase();
  return (
    <header className="no-print sticky top-0 z-10 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center gap-4 px-4 lg:px-6">
        <Link href="/" className="flex items-center gap-2 lg:hidden">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 font-bold text-white">F</span>
          <span className="font-semibold">Foslyn</span>
        </Link>
        <form action="/sunda" className="relative hidden max-w-md flex-1 lg:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            name="q"
            placeholder="Search Sunda orders"
            className="w-full rounded-lg border border-neutral-300 bg-white py-2 pl-9 pr-3 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          />
        </form>
        <div className="ml-auto flex items-center gap-3">
          <Link
            href="/cash"
            className="relative rounded-lg p-2 text-neutral-600 hover:bg-neutral-100"
            aria-label={`${openShortages} open cash shortages`}
          >
            <Bell className="h-5 w-5" strokeWidth={1.75} />
            {openShortages > 0 && (
              <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                {openShortages}
              </span>
            )}
          </Link>
          <div className="flex items-center gap-2 rounded-lg border border-neutral-200 py-1 pl-1 pr-3">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-brand-50 text-sm font-semibold text-brand-700">
              {initial}
            </span>
            <span className="hidden text-sm text-neutral-700 sm:block">{email}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
