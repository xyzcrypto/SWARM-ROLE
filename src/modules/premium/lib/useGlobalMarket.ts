"use client";

import { useEffect, useState } from "react";

// One read of the shared, edge-cached market summary (/api/markets/global,
// s-maxage=200) per page view, shared by the ticker and Market Pulse. No
// polling: these numbers do not move enough to be worth a timer here.
export type GlobalSnapshot = {
  marketCap: number;
  mcapChange24h: number;
  btcDominance: number;
  ethDominance: number;
  fearGreed: { value: number; label: string } | null;
  gasGwei: number | null;
};

let inflight: Promise<GlobalSnapshot | null> | null = null;

function load(): Promise<GlobalSnapshot | null> {
  inflight ??= fetch("/api/markets/global")
    .then((r) => r.json())
    .then((j) =>
      j?.marketCap > 0
        ? {
            marketCap: Number(j.marketCap),
            mcapChange24h: Number(j.mcapChange24h) || 0,
            btcDominance: Number(j.btcDominance) || 0,
            ethDominance: Number(j.ethDominance) || 0,
            fearGreed: j.fearGreed && j.fearGreed.value > 0 ? { value: Number(j.fearGreed.value), label: String(j.fearGreed.label || "") } : null,
            gasGwei: typeof j.gasGwei === "number" ? j.gasGwei : null,
          }
        : null
    )
    .catch(() => {
      inflight = null; // a failed read may be retried on the next mount
      return null;
    });
  return inflight;
}

export function useGlobalMarket(): GlobalSnapshot | null {
  const [snap, setSnap] = useState<GlobalSnapshot | null>(null);
  useEffect(() => {
    let alive = true;
    load().then((s) => alive && setSnap(s));
    return () => {
      alive = false;
    };
  }, []);
  return snap;
}
