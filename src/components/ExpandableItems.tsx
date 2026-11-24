"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

/** Shows `children` always and `more` behind a "More N items" / "Show less items" toggle. */
export function ExpandableItems({ count, more, children }: { count: number; more: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      {children}
      {open && more}
      {count > 0 && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1 text-sm font-medium text-neutral-600 hover:text-neutral-900"
        >
          {open ? (
            <>Show less items <ChevronUp className="h-4 w-4" /></>
          ) : (
            <>More {count} item{count > 1 ? "s" : ""} <ChevronDown className="h-4 w-4" /></>
          )}
        </button>
      )}
    </div>
  );
}
