"use client";

import { Printer } from "lucide-react";
import { secondaryButtonClass } from "./ui";

export function PrintButton({ label = "Print / Save PDF", className = secondaryButtonClass }: { label?: string; className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`no-print ${className}`}>
      <Printer className="h-4 w-4" /> {label}
    </button>
  );
}
