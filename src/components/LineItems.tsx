"use client";

import { useState } from "react";
import { cedis, qty as fmtQty } from "@/modules/core/format";
import type { Line } from "@/modules/core/types";
import { inputClass } from "./ui";

type ProductOption = { id: string; name: string; unit: string; price: number };

type Props = {
  products: ProductOption[];
  /** qty: just quantities · price: quantity × unit price · waybill: waybill qty vs qty received */
  mode?: "qty" | "price" | "waybill";
  /** Shown next to each product, e.g. warehouse stock or balance still at Sunda */
  available?: Record<string, number>;
  availableLabel?: string;
  initial?: Line[];
};

const blank = (): Line => ({ product_id: "", qty: 0 });

/** Editable list of product lines, submitted as JSON in a hidden "lines" field. */
export function LineItems({ products, mode = "qty", available, availableLabel = "in stock", initial }: Props) {
  const [lines, setLines] = useState<Line[]>(initial?.length ? initial : [blank()]);
  const byId = new Map(products.map((p) => [p.id, p]));

  const update = (i: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const pick = (i: number, product_id: string) => {
    const p = byId.get(product_id);
    update(i, { product_id, unit_price: mode === "price" ? p?.price : undefined });
  };

  const total = lines.reduce((s, l) => s + (l.qty || 0) * (l.unit_price || 0), 0);

  return (
    <div>
      <input type="hidden" name="lines" value={JSON.stringify(lines)} />
      {lines.map((l, i) => {
        const p = byId.get(l.product_id);
        const avail = l.product_id && available ? (available[l.product_id] ?? 0) : null;
        const over = mode !== "waybill" && avail !== null && l.qty > avail;
        return (
          <div key={i} className="mb-3 rounded-xl border border-neutral-200 p-3 sm:flex sm:flex-wrap sm:items-end sm:gap-3">
            <div className="flex gap-2 sm:min-w-56 sm:flex-[2]">
              <select value={l.product_id} onChange={(e) => pick(i, e.target.value)} className={inputClass}>
                <option value="">Choose product…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {lines.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                  className="rounded-lg px-3 text-neutral-400 hover:bg-neutral-100 hover:text-red-600"
                  aria-label="Remove line"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-end gap-2 sm:mt-0 sm:flex-[1.5]">
              {mode === "waybill" && (
                <label className="flex-1">
                  <span className="text-xs text-neutral-500">On waybill</span>
                  <input
                    type="number" inputMode="decimal" min={0} step="any" className={inputClass}
                    value={l.qty_waybill || ""}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      // Received defaults to the waybill figure until changed.
                      update(i, { qty_waybill: v, qty: l.qty === (l.qty_waybill ?? 0) ? v : l.qty });
                    }}
                  />
                </label>
              )}
              <label className="flex-1">
                <span className="text-xs text-neutral-500">{mode === "waybill" ? "Received" : `Qty${p ? ` (${p.unit})` : ""}`}</span>
                <input
                  type="number" inputMode="decimal" min={0} step="any" className={inputClass}
                  value={l.qty || ""}
                  onChange={(e) => update(i, { qty: Number(e.target.value) })}
                />
              </label>
              {mode === "price" && (
                <label className="flex-1">
                  <span className="text-xs text-neutral-500">Unit price</span>
                  <input
                    type="number" inputMode="decimal" min={0} step="any" className={inputClass}
                    value={l.unit_price ?? ""}
                    onChange={(e) => update(i, { unit_price: Number(e.target.value) })}
                  />
                </label>
              )}
            </div>

            <div className="mt-1 flex justify-between text-xs sm:mt-0 sm:basis-full">
              <span className={over ? "font-medium text-red-600" : "text-neutral-500"}>
                {avail !== null && `${fmtQty(avail)} ${availableLabel}${over ? " — not enough" : ""}`}
              </span>
              {mode === "waybill" && l.qty_waybill !== undefined && l.qty !== l.qty_waybill && (
                <span className="font-medium text-amber-700">Short by {fmtQty((l.qty_waybill ?? 0) - l.qty)}</span>
              )}
              {mode === "price" && l.qty > 0 && <span>{cedis(l.qty * (l.unit_price || 0))}</span>}
            </div>
          </div>
        );
      })}

      <div className="mb-4 flex items-center justify-between">
        <button type="button" onClick={() => setLines((ls) => [...ls, blank()])} className="text-sm font-medium text-brand-700">
          + Add product
        </button>
        {mode === "price" && <span className="font-semibold">Total {cedis(total)}</span>}
      </div>
    </div>
  );
}
