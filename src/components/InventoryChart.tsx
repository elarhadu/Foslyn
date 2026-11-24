"use client";

import { useEffect, useRef, useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import { qty } from "@/modules/core/format";
import type { Period } from "@/modules/dashboard/data";

// Validated pair (light surface): blue / amber. Amber is under 3:1 contrast,
// so every value is also reachable as text via the tooltip and the table view.
const SERIES = [
  { key: "stockIn", label: "Stock in", color: "#4c6ef5" },
  { key: "stockOut", label: "Stock out", color: "#e8a200" },
] as const;

const PAD = { top: 12, right: 8, bottom: 26, left: 44 };

function niceMax(v: number) {
  if (v <= 0) return 10;
  const exp = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * exp * 4 >= v)! * exp;
  return step * 4;
}

/** Bar with 4px rounded top, square at the baseline. */
function barPath(x: number, y: number, w: number, h: number) {
  if (h <= 0) return "";
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/** Fills its parent: give the parent a height (flex-1 or fixed) and the chart sizes to it. */
export function InventoryChart({ monthly, weekly }: { monthly: Period[]; weekly: Period[] }) {
  const [view, setView] = useState<"monthly" | "weekly">("monthly");
  const [asTable, setAsTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [size, setSize] = useState({ w: 640, h: 240 });
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: Math.max(e.contentRect.width, 280), h: Math.max(e.contentRect.height, 100) }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = view === "monthly" ? monthly : weekly;
  const { w: width, h: H } = size;
  const max = niceMax(Math.max(...data.flatMap((d) => [d.stockIn, d.stockOut])));
  const plotW = width - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / data.length;
  const barW = Math.max(Math.min(slot * 0.28, 18), 3);
  const gap = 2;
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const ticks = (plotH < 140 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map((f) => f * max);
  const labelEvery = width < 480 && data.length > 6 ? 2 : 1;
  const h = hover !== null ? data[hover] : null;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="flex-1 text-lg font-semibold">Inventory statistics</h2>
        <ul className="flex gap-4 text-sm text-neutral-600">
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
              {s.label}
            </li>
          ))}
        </ul>
        <select
          value={view}
          onChange={(e) => {
            setView(e.target.value as "monthly" | "weekly");
            setHover(null);
          }}
          className="rounded-full border border-neutral-300 bg-white px-3 py-1 text-sm text-neutral-600"
          aria-label="Period"
        >
          <option value="monthly">Monthly</option>
          <option value="weekly">Weekly</option>
        </select>
        <button
          type="button"
          onClick={() => setAsTable((t) => !t)}
          className="rounded-full border border-neutral-300 p-1.5 text-neutral-600 hover:bg-neutral-50"
          aria-label={asTable ? "Show as chart" : "Show as table"}
          title={asTable ? "Show as chart" : "Show as table"}
        >
          {asTable ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}
        </button>
      </div>

      {/* The plot is absolutely positioned so it never sets the box's size, only fills it. */}
      <div ref={box} className="relative h-60 overflow-hidden lg:h-auto lg:min-h-0 lg:flex-1" onMouseLeave={() => setHover(null)}>
        {asTable ? (
          <div className="absolute inset-0 overflow-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left text-neutral-500">
                  <th className="py-1 font-normal">{view === "monthly" ? "Month" : "Week of"}</th>
                  <th className="py-1 text-right font-normal">Stock in</th>
                  <th className="py-1 text-right font-normal">Stock out</th>
                </tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={d.label} className="border-t border-neutral-100">
                    <td className="py-1">{d.label}</td>
                    <td className="py-1 text-right">{qty(d.stockIn)}</td>
                    <td className="py-1 text-right">{qty(d.stockOut)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <svg width={width} height={H} role="img" aria-label={`Stock in and stock out, ${view}`} className="absolute inset-0 block">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="#e5e7eb" strokeDasharray={t ? "3 4" : undefined} />
                <text x={PAD.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="fill-neutral-500 text-[11px] tabular-nums">
                  {t >= 1000 ? `${t / 1000}k` : t}
                </text>
              </g>
            ))}
            {data.map((d, i) => {
              const cx = PAD.left + slot * i + slot / 2;
              const on = hover === i;
              return (
                <g key={d.label}>
                  {on && <rect x={cx - slot / 2 + 2} y={PAD.top} width={slot - 4} height={plotH} rx={6} fill="#4c6ef5" opacity={0.06} />}
                  {SERIES.map((s, j) => {
                    const v = d[s.key];
                    const x = cx - barW - gap / 2 + j * (barW + gap);
                    return <path key={s.key} d={barPath(x, y(v), barW, y(0) - y(v))} fill={s.color} opacity={hover === null || on ? 1 : 0.45} />;
                  })}
                  {i % labelEvery === 0 && (
                    <text x={cx} y={H - 6} textAnchor="middle" className="fill-neutral-500 text-[11px]">
                      {d.label}
                    </text>
                  )}
                  {/* Hit target: the whole column, much bigger than the bars */}
                  <rect
                    x={cx - slot / 2}
                    y={PAD.top}
                    width={slot}
                    height={plotH}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                    onClick={() => setHover(i)}
                  />
                </g>
              );
            })}
          </svg>
        )}

        {!asTable && h && hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm shadow-lg"
            style={{ left: Math.min(Math.max(PAD.left + slot * hover + slot / 2 - 72, 0), width - 150) }}
          >
            <p className="mb-1 font-medium">{h.label}</p>
            {SERIES.map((s) => (
              <p key={s.key} className="flex items-center justify-between gap-4 text-neutral-600">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="font-semibold tabular-nums text-neutral-900">{qty(h[s.key])}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
