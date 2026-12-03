// Vector icon set for the premium dashboard. Every colour comes from a CSS
// variable (see preview.css "Vector icons"), so one SVG serves both themes and
// stays sharp at any pixel density, from a phone to a 4K TV.
type P = { className?: string };

const stop = (v: string) => ({ stopColor: `var(${v})` });

function Lin({ id, a, b, x2 = "0", y2 = "1" }: { id: string; a: string; b: string; x2?: string; y2?: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
      <stop offset="0" style={stop(a)} />
      <stop offset="1" style={stop(b)} />
    </linearGradient>
  );
}

export function IcFlame({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <Lin id="pmFlO" a="--fl-1" b="--fl-2" />
        <radialGradient id="pmFlI" cx=".5" cy=".75" r=".6">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset=".55" style={stop("--fl-3")} />
          <stop offset="1" style={stop("--fl-2")} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill="url(#pmFlO)" d="M12.4 1.6c.6 3.3 4 5.1 5.1 8.6 1.3 3.9-.7 9.5-5.4 10.3-4.9.8-8.1-2.8-8.1-6.8 0-3 1.7-4.9 2.9-6.3.2 1.7 1 2.9 2.2 3.4-.4-3.5.7-6.8 3.3-9.2z" />
      <path fill="url(#pmFlI)" d="M12.5 10.8c2.1 2 3 4 2.4 6.1-.5 1.7-2 2.6-3.3 2.6-1.8 0-3.2-1.3-3.2-3.1 0-1.6 1.1-2.6 1.9-3.3.1 1 .6 1.6 1.2 1.9-.2-1.5.2-3.1 1-4.2z" />
    </svg>
  );
}

export function IcTrophy({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <Lin id="pmTr" a="--tr-1" b="--tr-2" />
      </defs>
      <path fill="none" stroke="url(#pmTr)" strokeWidth="1.9" strokeLinecap="round" d="M7 5.2H4.6c0 3 1.2 4.5 3.2 4.9M17 5.2h2.4c0 3-1.2 4.5-3.2 4.9" />
      <path fill="url(#pmTr)" d="M6.6 3h10.8v5.4a5.4 5.4 0 0 1-10.8 0V3z" />
      <path fill="url(#pmTr)" d="M10.7 13.4h2.6v3.4h-2.6zM8.2 17.6h7.6a1.2 1.2 0 0 1 1.2 1.2v1.6H7v-1.6a1.2 1.2 0 0 1 1.2-1.2z" />
      <path fill="var(--tr-star)" d="m12 4.9.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" />
      <path fill="#fff" opacity=".35" d="M7.8 3.6h1.6v4.6c0 1 .3 1.9.8 2.6-1.5-.5-2.4-1.7-2.4-3.4z" />
    </svg>
  );
}

export function IcCert({ className }: P) {
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return `${(12 + Math.cos(a) * 7.6).toFixed(2)},${(9.6 + Math.sin(a) * 7.6).toFixed(2)}`;
  });
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <Lin id="pmCe" a="--ce-1" b="--ce-2" />
        <Lin id="pmCeR" a="--ce-2" b="--ce-3" />
      </defs>
      <path fill="url(#pmCeR)" d="m8.2 14.6-2.6 7 2.7-.9 1.6 2.3 2.1-6.3zM15.8 14.6l2.6 7-2.7-.9-1.6 2.3-2.1-6.3z" />
      {petals.map((p, i) => {
        const [x, y] = p.split(",");
        return <circle key={i} cx={x} cy={y} r="2.3" fill="url(#pmCe)" />;
      })}
      <circle cx="12" cy="9.6" r="7.2" fill="url(#pmCe)" />
      <circle cx="12" cy="9.6" r="5" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" />
      <path fill="#fff" d="m12 6.3 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" />
    </svg>
  );
}

export function IcLayers({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <defs>
        <Lin id="pmLa" a="--la-1" b="--la-2" />
      </defs>
      <path stroke="url(#pmLa)" d="m12 3 9 4.6-9 4.6-9-4.6z" />
      <path stroke="url(#pmLa)" d="m3 12.1 9 4.6 9-4.6" />
      <path stroke="url(#pmLa)" d="m3 16.6 9 4.6 9-4.6" />
    </svg>
  );
}

export function IcBook({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" strokeWidth="2.1" strokeLinejoin="round" aria-hidden>
      <defs>
        <Lin id="pmBk" a="--hd-1" b="--hd-2" />
      </defs>
      <path stroke="url(#pmBk)" d="M12 6.4C10.3 4.9 7.9 4.2 3 4.3v14c4.9-.1 7.3.6 9 2.1 1.7-1.5 4.1-2.2 9-2.1v-14c-4.9-.1-7.3.6-9 2.1zM12 6.4v14" />
    </svg>
  );
}

export function IcLive({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" strokeWidth="2.1" strokeLinecap="round" aria-hidden>
      <defs>
        <Lin id="pmLv" a="--lv-1" b="--lv-2" />
      </defs>
      <circle cx="12" cy="12" r="2.4" fill="url(#pmLv)" stroke="none" />
      <path stroke="url(#pmLv)" d="M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 8.3a5.2 5.2 0 0 1 0 7.4M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4" />
    </svg>
  );
}

export function IcPaths({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <Lin id="pmPa" a="--pa-1" b="--pa-2" />
      </defs>
      <rect x="3" y="15" width="3.4" height="6" rx=".8" fill="url(#pmPa)" />
      <rect x="8.2" y="12" width="3.4" height="9" rx=".8" fill="url(#pmPa)" />
      <rect x="13.4" y="9.5" width="3.4" height="11.5" rx=".8" fill="url(#pmPa)" />
      <rect x="18.6" y="7" width="3.4" height="14" rx=".8" fill="url(#pmPa)" />
      <path fill="none" stroke="url(#pmPa)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="m3 11 5-3.6 4 1.6 6.6-6M15.2 3h3.4v3.4" />
    </svg>
  );
}

export function IcBolt({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <Lin id="pmBo" a="--bo-1" b="--bo-2" x2="1" />
      </defs>
      <path fill="url(#pmBo)" d="M13.6 1.8 4.4 13.6h6.3l-1.4 8.6 9.3-12.1h-6.4z" />
      <path fill="#fff" opacity=".35" d="M13.6 1.8 4.4 13.6h3z" />
    </svg>
  );
}

export function IcCalendar({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <defs>
        <Lin id="pmCa" a="--ca-1" b="--ca-2" />
      </defs>
      <rect x="3.2" y="4.6" width="17.6" height="16" rx="3" stroke="url(#pmCa)" />
      <path stroke="url(#pmCa)" d="M3.2 9.6h17.6M8 2.8v3.6M16 2.8v3.6" />
      <circle cx="8.4" cy="14.4" r="1.3" fill="url(#pmCa)" stroke="none" />
    </svg>
  );
}

export function IcRocket({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <Lin id="pmRk" a="--rk-1" b="--rk-2" x2="1" />
      </defs>
      <path fill="url(#pmRk)" d="M20.6 3.4c-4.6-.4-8.6 1.6-11.4 5.6L6.4 9l-3 3.2 3.8.6 4 4 .6 3.8L15 17.6l-.1-2.8c4-2.8 6-6.8 5.7-11.4z" />
      <circle cx="15.2" cy="8.8" r="1.9" fill="var(--rk-win)" />
      <path fill="var(--rk-fire)" d="M6.2 15.3c-1.7.4-2.7 1.9-3 5.5 3.6-.3 5.1-1.3 5.5-3z" />
    </svg>
  );
}

// Lesson thumbnail: a vector candlestick chart, sharp at any density.
const CANDLES = [30, 34, 31, 38, 35, 42, 39, 37, 45, 43, 50, 47, 55, 52, 60, 57, 63, 70, 66, 74, 72, 80, 78, 86];
export function ChartThumb({ className }: P) {
  const w = 200, h = 128, step = w / (CANDLES.length + 1);
  return (
    <div className={`pm-chart-thumb ${className ?? ""}`}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="pmCtBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={stop("--ct-1")} />
            <stop offset="1" style={stop("--ct-2")} />
          </linearGradient>
        </defs>
        <rect width={w} height={h} fill="url(#pmCtBg)" />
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
      <span className="pm-chart-tag">Perp Trading</span>
      <span className="pm-chart-play" aria-hidden>
        <svg viewBox="0 0 24 24"><path d="M9 7.2v9.6l7.6-4.8z" fill="currentColor" /></svg>
      </span>
    </div>
  );
}
