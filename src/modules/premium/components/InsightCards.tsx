"use client";

import Link from "next/link";
import { ArrowRight, Fuel, PieChart, TrendingUp, TrendingDown } from "lucide-react";
import { useGlobalMarket } from "../lib/useGlobalMarket";
import { Icon3D } from "./Icon3D";

// The row that replaces Learning Paths and Quick Access once onboarding has
// started: three cards built only from real data - the member's own goal and
// week, and the market's mood.

const st = (i: number) => ({ "--i": i }) as React.CSSProperties;

export function Head({ icon, title, href, link }: { icon: React.ReactNode; title: string; href?: string; link?: string }) {
  return (
    <div className="pm-card-head">
      <h3>{icon} {title}</h3>
      {href && link && (
        <Link href={href}>
          {link} <ArrowRight className="h-[1.0625rem] w-[1.0625rem]" strokeWidth={2.4} />
        </Link>
      )}
    </div>
  );
}

function fgTone(v: number) {
  return v < 25 ? "extreme-fear" : v < 45 ? "fear" : v <= 55 ? "neutral" : v <= 75 ? "greed" : "extreme-greed";
}

export function PulseCard() {
  const m = useGlobalMarket();
  const fg = m?.fearGreed ?? null;
  // Needle angle for a 180deg gauge: -90 (fear) to +90 (greed).
  const angle = fg ? -90 + (Math.max(0, Math.min(100, fg.value)) / 100) * 180 : -90;
  return (
    <section className="pm-card pm-pad pm-insight pm-enter" style={st(9)} id="pulse">
      <Head icon={<Icon3D kind="live" tone="fire" className="pm-head-art" />} title="Market Pulse" />
      <div className="pm-pulse">
        <div className="pm-fg">
          <svg viewBox="0 0 120 70" className="pm-fg-gauge" role="img" aria-label={fg ? `Fear and Greed ${fg.value}, ${fg.label}` : "Fear and Greed loading"}>
            <defs>
              <linearGradient id="pmFgGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#e5484d" />
                <stop offset=".35" stopColor="#f5a524" />
                <stop offset=".5" stopColor="#e8c547" />
                <stop offset=".7" stopColor="#8bd46a" />
                <stop offset="1" stopColor="#17b26a" />
              </linearGradient>
            </defs>
            <path d="M10 62 A50 50 0 0 1 110 62" fill="none" stroke="url(#pmFgGrad)" strokeWidth="10" strokeLinecap="round" />
            <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "60px 62px" }} className="pm-fg-needle">
              <line x1="60" y1="62" x2="60" y2="22" strokeWidth="3" strokeLinecap="round" />
              <circle cx="60" cy="62" r="5" />
            </g>
          </svg>
          <div className={`pm-fg-value ${fg ? fgTone(fg.value) : ""}`}>
            <b>{fg ? fg.value : "–"}</b>
            <span>{fg ? fg.label : "Fear & Greed"}</span>
          </div>
        </div>
        <ul className="pm-pulse-stats">
          <li>
            {m && m.mcapChange24h < 0 ? <TrendingDown className="is-down" /> : <TrendingUp />}
            <span>Market 24h</span>
            <b className={m && m.mcapChange24h < 0 ? "is-down" : "is-up"}>{m ? `${m.mcapChange24h >= 0 ? "+" : ""}${m.mcapChange24h.toFixed(2)}%` : "…"}</b>
          </li>
          <li>
            <PieChart />
            <span>BTC dom.</span>
            <b>{m ? `${m.btcDominance.toFixed(1)}%` : "…"}</b>
          </li>
          <li>
            <Fuel />
            <span>ETH gas</span>
            <b>{m?.gasGwei != null ? `${m.gasGwei < 1 ? m.gasGwei.toFixed(2) : Math.round(m.gasGwei)} gwei` : m ? "–" : "…"}</b>
          </li>
        </ul>
      </div>
    </section>
  );
}

