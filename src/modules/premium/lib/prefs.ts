"use client";

import { useSyncExternalStore } from "react";
import { NARRATIVES } from "./narratives";

// Premium's own per-device preferences: animation level, which notifications
// to show, session reminders, and which notifications have been seen.
//
// Stored in localStorage (this device only; the Settings page says so) and read
// through useSyncExternalStore with a server snapshot, so the server and the
// hydrating client render the same defaults and switch to the saved values
// right after: no hydration mismatch (CLAUDE.md, #418).

export type PremiumPrefs = {
  motion: "full" | "reduced";
  notifyLive: boolean;
  notifyStreak: boolean;
  reminders: string[]; // live session ids
  seen: string[]; // notification ids already opened
  watchlist: string[]; // coin symbols on the ticker, in order (max 4)
  hidden: string[]; // dashboard cards the member switched off
  order: string[]; // dashboard card order (CARDS ids); missing ids keep their default slot
  focus: string[]; // narratives the member follows (lib/narratives.ts)
  goals: { id: string; text: string; done: boolean }[]; // "My Goals", max 8
};

/** Coins the shared ticker carries (api/ticker COINS). */
export const WATCHABLE = ["BTC", "ETH", "SOL", "SUI", "HYPE", "BNB", "XRP", "DOGE", "AVAX", "LINK"] as const;
export const WATCH_MAX = 4;

/**
 * Dashboard cards, in their default order. `zone` is where a card lives
 * (main column or right rail on desktop); `wide` cards span the main column,
 * the rest pair up two by two. Members can hide, show and reorder all of them.
 */
export const CARDS = [
  { id: "stats", label: "Overview stats", zone: "main", wide: true },
  { id: "focus", label: "My Focus", zone: "main", wide: true },
  { id: "alpha", label: "Alpha & Research", zone: "main", wide: false },
  { id: "desk", label: "Airdrop Desk", zone: "main", wide: false },
  { id: "journal", label: "Journal Snapshot", zone: "main", wide: false },
  { id: "goals", label: "My Goals", zone: "main", wide: false },
  { id: "learn", label: "Continue Learning", zone: "main", wide: false },
  { id: "live", label: "Next Live Session", zone: "main", wide: false },
  { id: "pulse", label: "Market Pulse", zone: "rail", wide: false },
  { id: "streak", label: "Learning Streak", zone: "rail", wide: false },
  { id: "events", label: "Upcoming Events", zone: "rail", wide: false },
] as const;
export type CardId = (typeof CARDS)[number]["id"];

export const GOALS_MAX = 8;
export const GOAL_TEXT_MAX = 90;
const NARRATIVE_IDS: string[] = NARRATIVES.map((n) => n.id);

const KEY = "xyz.premium.v1";
export const PREF_DEFAULTS: PremiumPrefs = {
  motion: "full",
  notifyLive: true,
  notifyStreak: true,
  reminders: [],
  seen: [],
  watchlist: ["BTC", "ETH", "SOL"],
  hidden: [],
  order: [],
  focus: [],
  goals: [],
};

/** Card ids in display order: the member's order first, then any not in it, in default order. */
export function orderedCards(order: string[]): CardId[] {
  const ids = CARDS.map((c) => c.id) as CardId[];
  const known = order.filter((x): x is CardId => (ids as string[]).includes(x));
  return [...new Set([...known, ...ids])];
}

let current: PremiumPrefs | null = null;
const listeners = new Set<() => void>();

function sanitize(raw: unknown): PremiumPrefs {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<PremiumPrefs>;
  const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(-50) : []);
  return {
    motion: r.motion === "reduced" ? "reduced" : "full",
    notifyLive: r.notifyLive !== false,
    notifyStreak: r.notifyStreak !== false,
    reminders: ids(r.reminders),
    seen: ids(r.seen),
    watchlist: (() => {
      const w = Array.isArray(r.watchlist) ? r.watchlist.filter((x): x is string => (WATCHABLE as readonly string[]).includes(x as string)) : [];
      const uniq = [...new Set(w)].slice(0, WATCH_MAX);
      return uniq.length ? uniq : [...PREF_DEFAULTS.watchlist];
    })(),
    hidden: Array.isArray(r.hidden) ? r.hidden.filter((x): x is string => CARDS.some((c) => c.id === x)) : [],
    order: Array.isArray(r.order) ? [...new Set(r.order.filter((x): x is string => CARDS.some((c) => c.id === x)))] : [],
    focus: Array.isArray(r.focus) ? [...new Set(r.focus.filter((x): x is string => NARRATIVE_IDS.includes(x as string)))] : [],
    goals: Array.isArray(r.goals)
      ? r.goals
          .filter((g): g is { id: string; text: string; done: boolean } => !!g && typeof g.id === "string" && typeof g.text === "string")
          .slice(0, GOALS_MAX)
          .map((g) => ({ id: g.id.slice(0, 40), text: g.text.trim().slice(0, GOAL_TEXT_MAX), done: g.done === true }))
          .filter((g) => g.text.length > 0)
      : [],
  };
}

function load(): PremiumPrefs {
  if (current) return current;
  try {
    current = sanitize(JSON.parse(localStorage.getItem(KEY) || "{}"));
  } catch {
    current = { ...PREF_DEFAULTS };
  }
  return current;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      current = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePremiumPrefs(): PremiumPrefs {
  return useSyncExternalStore(subscribe, load, () => PREF_DEFAULTS);
}

export function setPremiumPrefs(patch: Partial<PremiumPrefs> | ((p: PremiumPrefs) => Partial<PremiumPrefs>)) {
  const prev = load();
  current = sanitize({ ...prev, ...(typeof patch === "function" ? patch(prev) : patch) });
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage blocked: the change still applies for this visit */
  }
  listeners.forEach((l) => l());
}
