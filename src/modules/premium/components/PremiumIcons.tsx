import { useId } from "react";

// The lesson thumbnail on the Overview: a vector candlestick chart, sharp at any
// density. (The 3D icon set lives in Icon3D.tsx.)
type P = { className?: string };

const stop = (v: string) => ({ stopColor: `var(${v})` });

// Lesson thumbnail: a vector candlestick chart, sharp at any density.
const CANDLES = [30, 34, 31, 38, 35, 42, 39, 37, 45, 43, 50, 47, 55, 52, 60, 57, 63, 70, 66, 74, 72, 80, 78, 86];
export function ChartThumb({ className, label }: P & { label: string }) {
  // Unique per instance: a gradient defined inside a hidden copy (display:none)
  // does not paint for the visible copies that reference it.
  const u = useId().replace(/:/g, "");
  const w = 200, h = 128, step = w / (CANDLES.length + 1);
  return (
    <div className={`pm-chart-thumb ${className ?? ""}`}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id={u + "CtBg"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={stop("--ct-1")} />
            <stop offset="1" style={stop("--ct-2")} />
          </linearGradient>
        </defs>
        <rect width={w} height={h} fill={`url(#${u}CtBg)`} />
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={w} y1={h * f} y2={h * f} stroke="var(--ct-grid)" strokeWidth="0.6" />
        ))}
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={`v${f}`} y1="0" y2={h} x1={w * f} x2={w * f} stroke="var(--ct-grid)" strokeWidth="0.6" />
        ))}
        {CANDLES.map((v, i) => {
          const up = i === 0 || v >= CANDLES[i - 1];
          const x = step * (i + 0.6);
          const top = h - v * 1.25 - 6;
          return (
            <g key={i} fill={up ? "var(--ct-up)" : "var(--ct-down)"} stroke={up ? "var(--ct-up)" : "var(--ct-down)"}>
              <line x1={x + 2} x2={x + 2} y1={top - 6} y2={top + 16} strokeWidth="0.9" />
              <rect x={x} y={top} width="4" height="10" rx="0.8" stroke="none" />
            </g>
          );
        })}
      </svg>
      <span className="pm-chart-tag">{label}</span>
      <span className="pm-chart-play" aria-hidden>
        <svg viewBox="0 0 24 24"><path d="M9 7.2v9.6l7.6-4.8z" fill="currentColor" /></svg>
      </span>
    </div>
  );
}
