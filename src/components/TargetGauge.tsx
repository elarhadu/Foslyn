/** Half-circle of tick marks; the filled share is progress toward the target. */
export function TargetGauge({ pct, className = "mx-auto block w-full max-w-sm" }: { pct: number; className?: string }) {
  const TICKS = 64;
  const filled = Math.round((Math.min(Math.max(pct, 0), 100) / 100) * TICKS);
  const cx = 150, cy = 150, r1 = 100, r2 = 140;
  return (
    <svg viewBox="0 0 300 165" className={className} role="img" aria-label={`${pct.toFixed(1)}% of target`}>
      {Array.from({ length: TICKS }, (_, i) => {
        const a = Math.PI - (i / (TICKS - 1)) * Math.PI;
        const cos = Math.cos(a), sin = Math.sin(a);
        const on = i < filled;
        return (
          <line
            key={i}
            x1={cx + r1 * cos} y1={cy - r1 * sin} x2={cx + r2 * cos} y2={cy - r2 * sin}
            stroke={on ? "#4c6ef5" : "#e5e7eb"}
            strokeOpacity={on ? 0.45 + 0.55 * (i / Math.max(filled, 1)) : 1}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        );
      })}
      <text x={cx} y={cy - 28} textAnchor="middle" className="fill-neutral-900 text-[40px] font-bold tabular-nums">
        {pct.toFixed(1)}%
      </text>
      <text x={cx} y={cy + 2} textAnchor="middle" className="fill-neutral-500 text-[14px]">
        of Sunda target
      </text>
    </svg>
  );
}
