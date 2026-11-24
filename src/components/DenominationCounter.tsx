"use client";

import { useState } from "react";
import { cedis } from "@/modules/core/format";
import { DENOMINATIONS, denominationLabel, totalOf } from "@/modules/cash/denominations";
import { inputClass } from "./ui";

export function DenominationCounter({ initial = {} }: { initial?: Record<string, number> }) {
  const [counts, setCounts] = useState<Record<string, number>>(initial);
  const [declared, setDeclared] = useState("");
  const total = totalOf(counts);
  const diff = declared === "" ? null : total - Number(declared);

  return (
    <div>
      <label className="mb-4 block">
        <span className="mb-1 block text-sm text-neutral-600">Cash the salesperson recorded (GH₵)</span>
        <input
          name="declared" type="number" inputMode="decimal" step="any" min={0} required
          value={declared} onChange={(e) => setDeclared(e.target.value)}
          className={inputClass}
        />
      </label>

      <span className="mb-2 block text-sm text-neutral-600">Your count</span>
      <div className="grid grid-cols-2 gap-2">
        {DENOMINATIONS.map((d) => {
          const n = counts[String(d)] || 0;
          return (
            <label key={d} className="flex items-center gap-2 rounded-lg bg-neutral-50 px-3 py-2">
              <span className="w-14 text-sm font-medium">{denominationLabel(d)}</span>
              <span className="text-neutral-400">×</span>
              <input
                name={`d_${d}`} type="number" inputMode="numeric" min={0} step={1} placeholder="0"
                value={n || ""}
                onChange={(e) => setCounts((c) => ({ ...c, [String(d)]: Number(e.target.value) }))}
                className="w-full min-w-0 rounded-md border border-neutral-300 bg-white px-2 py-1 text-right"
              />
            </label>
          );
        })}
      </div>

      <div className="mt-4 space-y-1 rounded-xl bg-neutral-50 p-3 tabular-nums">
        <div className="flex justify-between">
          <span>Counted</span>
          <span className="font-semibold">{cedis(total)}</span>
        </div>
        {diff !== null && (
          <div className={`flex justify-between font-semibold ${diff < 0 ? "text-red-600" : diff > 0 ? "text-amber-700" : "text-emerald-600"}`}>
            <span>{diff < 0 ? "Short" : diff > 0 ? "Over" : "Matches"}</span>
            <span>{diff === 0 ? "✓" : cedis(Math.abs(diff))}</span>
          </div>
        )}
      </div>
    </div>
  );
}
