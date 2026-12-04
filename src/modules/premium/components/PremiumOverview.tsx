"use client";

/* eslint-disable @next/next/no-img-element -- decorative art is pre-sized WebP in /public/premium, uploaded banners are already sized; next/image would add Vercel transfer for no gain (cost-check trap 3). */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Play, Users, ArrowRight, Clock, Crown, BellRing, BellOff, Check, CircleAlert, SlidersHorizontal, X, Lock, ExternalLink, Pin,
  Sparkles, Eye, EyeOff, CalendarClock, ChevronUp, ChevronDown, Plus, Trash2, Target, TrendingUp, TrendingDown,
} from "lucide-react";
import { useTickerPoll } from "@modules/markets/lib/useTickerPoll";
import type { PremiumOverview as Data, OverviewSession } from "../lib/overview";
import {
  usePremiumPrefs, setPremiumPrefs, CARDS, WATCHABLE, WATCH_MAX, GOALS_MAX, GOAL_TEXT_MAX, orderedCards, type CardId,
} from "../lib/prefs";
import { NARRATIVES, narrativesOf, rankByFocus } from "../lib/narratives";
import { useGlobalMarket } from "../lib/useGlobalMarket";
import { Icon3D } from "./Icon3D";
import { ChartThumb } from "./PremiumIcons";
import { PulseCard, Head } from "./InsightCards";

/** Stagger index for the entrance animation (CSS only: visible without JS). */
const st = (i: number) => ({ "--i": i }) as React.CSSProperties;
/** "Dec 05" in UTC, so server and browser agree (CLAUDE.md, #418). */
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", timeZone: "UTC" });
const money = (n: number) => `${n < 0 ? "-" : n > 0 ? "+" : ""}$${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0 })}`;
const cardMeta = (id: CardId) => CARDS.find((c) => c.id === id)!;

function Failed({ what }: { what: string }) {
  return <p className="pm-failed"><CircleAlert /> {what} could not load right now. It will be back on refresh.</p>;
}

// ── Watchlist ticker ───────────────────────────────────────────────────────
function Ticker({ onEdit }: { onEdit: () => void }) {
  const { coins } = useTickerPoll();
  const prefs = usePremiumPrefs();
  const g = useGlobalMarket();
  const fmtCap = (n: number) => (n >= 1e12 ? `$${(n / 1e12).toFixed(2)}T` : `$${(n / 1e9).toFixed(0)}B`);
  return (
    <section className="pm-card pm-ticker pm-enter" style={st(0)} aria-label="Your watchlist">
      <div className="pm-ticks">
        {prefs.watchlist.map((s) => {
          const c = coins?.find((x) => x.symbol.toUpperCase() === s);
          return (
            <span key={s} className="pm-tick">
              {c ? <img src={c.image} alt="" className="pm-coin" /> : <span className="pm-coin pm-coin-blank" />}
              <b>{s}</b>
              {c ? (
                <>
                  <b className="pm-tick-price">${c.price.toLocaleString("en-US", { maximumFractionDigits: c.price < 10 ? 4 : c.price < 1000 ? 2 : 0 })}</b>
                  <em className={c.change < 0 ? "is-down" : ""}>{c.change >= 0 ? "+" : ""}{c.change.toFixed(2)}%</em>
                </>
              ) : (
                <b className="pm-tick-wait">…</b>
              )}
            </span>
          );
        })}
      </div>
      <span className="pm-mcap">
        {g ? <>Market Cap {fmtCap(g.marketCap)} <em className={g.mcapChange24h < 0 ? "is-down" : ""}>{g.mcapChange24h >= 0 ? "+" : ""}{g.mcapChange24h.toFixed(2)}%</em></> : "Market Cap …"}
      </span>
      <button type="button" className="pm-tick-edit" onClick={onEdit} aria-label="Edit watchlist" title="Edit watchlist"><SlidersHorizontal /></button>
    </section>
  );
}

// ── Hero ──────────────────────────────────────────────────────────────────
function Hero({ banner, data, next, onCustomize }: { banner: { light: string | null; dark: string | null }; data: Data; next: OverviewSession | null; onCustomize: () => void }) {
  return (
    <section className="pm-hero pm-hero-member pm-enter" style={st(1)}>
      {banner.light ? <img src={banner.light} alt="" className="pm-only-light pm-hero-custom" /> : <img src="/premium/hero-light.webp" alt="" className="pm-only-light pm-hero-art" />}
      {banner.dark ? <img src={banner.dark} alt="" className="pm-only-dark pm-hero-custom" /> : <img src="/premium/hero-dark.webp" alt="" className="pm-only-dark pm-hero-art" />}
      {(banner.light || banner.dark) && <span className={`pm-hero-scrim${banner.light ? " has-light" : ""}${banner.dark ? " has-dark" : ""}`} aria-hidden />}
      <span className="pm-hero-sheen" aria-hidden />
      <div className="pm-hero-body">
        <div className="pm-eyebrow"><Crown fill="currentColor" strokeWidth={1.3} /> XYZ CRYPTO PREMIUM · MEMBER</div>
        <h2>Trade · Research · Learn · <span className="pm-gold-text">Grow</span></h2>
        <p className="pm-hero-lead">Your edge in one place: alpha from the desk, your trading journal, and the narratives you follow.</p>
        <ul className="pm-hero-facts">
          <li><Sparkles /> {data.researchThisWeek ? `${data.researchThisWeek} new ${data.researchThisWeek === 1 ? "post" : "posts"} this week` : "Latest research below"}</li>
          <li><CalendarClock /> {next ? (next.live ? "Live session on now" : `Next live ${next.month} ${next.day}`) : "Live sessions soon"}</li>
        </ul>
        <div className="pm-hero-cta">
          <a href="#alpha" className="pm-btn pm-btn-primary"><Sparkles strokeWidth={2.2} /> Latest Alpha</a>
          <button type="button" className="pm-btn pm-btn-outline" onClick={onCustomize}><SlidersHorizontal strokeWidth={2.2} /> Customize</button>
        </div>
      </div>
    </section>
  );
}

// ── Cards ─────────────────────────────────────────────────────────────────
function StatsCard({ data, upcoming }: { data: Data; upcoming: number }) {
  const j = data.journal;
  const items = [
    { icon: <Icon3D kind="research" tone="blue" anim="float" className="pm-stat-svg" />, label: "New alpha (7d)", value: String(data.researchThisWeek) },
    { icon: <Icon3D kind="journal" tone="amber" anim="float" className="pm-stat-svg" />, label: "Journal P&L (30d)", value: data.failed.includes("journal") ? "–" : j.closed ? money(j.pnl) : "–", tone: j.pnl > 0 ? "is-up" : j.pnl < 0 ? "is-down" : "" },
    { icon: <Icon3D kind="layers" tone="green" anim="float" className="pm-stat-svg pm-tone-swap" />, label: "Academy", value: `${data.academy.percent}%` },
    { icon: <Icon3D kind="live" tone="fire" anim="float" className="pm-stat-svg" />, label: "Live sessions", value: upcoming ? `${upcoming} upcoming` : "–" },
  ];
  return (
    <div className="pm-stats pm-stats-v4">
      {items.map((it, i) => (
        <section key={it.label} className={`pm-card pm-stat s${i + 1} pm-enter`} style={st(2 + i)}>
          {it.icon}
          <i className="pm-stat-div" />
          <div className="min-w-0">
            <div className="pm-stat-label">{it.label}</div>
            <div className={`pm-stat-value ${it.tone ?? ""}`}>{it.value}</div>
          </div>
        </section>
      ))}
    </div>
  );
}

function FocusCard({ data }: { data: Data }) {
  const prefs = usePremiumPrefs();
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of data.research) for (const n of narrativesOf(r)) m.set(n, (m.get(n) ?? 0) + 1);
    return m;
  }, [data.research]);
  const toggle = (id: string) => setPremiumPrefs((p) => ({ focus: p.focus.includes(id) ? p.focus.filter((x) => x !== id) : [...p.focus, id] }));
  return (
    <section className="pm-card pm-pad pm-enter" style={st(5)}>
      <Head icon={<Icon3D kind="paths" tone="gold" className="pm-head-art" />} title="My Focus" />
      <p className="pm-card-lead">Pick what you trade, research and learn. Matching research moves to the top, and the count shows how much the desk has published on each.</p>
      <div className="pm-focus" role="group" aria-label="Focus areas">
        {NARRATIVES.map((n) => {
          const on = prefs.focus.includes(n.id);
          const c = counts.get(n.id) ?? 0;
          return (
            <button key={n.id} type="button" aria-pressed={on} className={on ? "is-on" : ""} onClick={() => toggle(n.id)}>
              {on && <Check strokeWidth={3} />}
              {n.label}
              {c > 0 && <span className="pm-focus-count">{c}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function AlphaCard({ data }: { data: Data }) {
  const prefs = usePremiumPrefs();
  const list = useMemo(() => rankByFocus(data.research, prefs.focus).slice(0, 5), [data.research, prefs.focus]);
  return (
    <section className="pm-card pm-pad pm-alpha pm-enter" style={st(6)} id="alpha">
      <Head icon={<Icon3D kind="research" tone="blue" className="pm-head-art" />} title="Alpha & Research" />
      {data.failed.includes("research") ? (
        <Failed what="Research" />
      ) : list.length === 0 ? (
        <div className="pm-empty"><p>The first members-only reports land here.</p></div>
      ) : (
        <ul className="pm-alpha-list">
          {list.map((r, i) => {
            const tags = narrativesOf(r).filter((n) => prefs.focus.includes(n));
            return (
              <li key={r.slug} className={i === 0 ? "is-lead" : ""}>
                <a href={`/research/${r.slug}`} target="_blank" rel="noopener noreferrer">
                  <span className="pm-alpha-meta">
                    <span className={`pm-tag${r.premium ? " is-premium" : ""}`}>{r.premium ? <><Lock /> Premium</> : r.category}</span>
                    {tags.slice(0, 2).map((t) => <span key={t} className="pm-tag is-focus">{NARRATIVES.find((n) => n.id === t)?.label}</span>)}
                    <time dateTime={r.createdAt}>{shortDate(r.createdAt)}</time>
                  </span>
                  <b>{r.title}</b>
                  {i === 0 && r.excerpt && <small>{r.excerpt}</small>}
                </a>
                <ExternalLink className="pm-alpha-go" aria-hidden />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function DeskCard({ data }: { data: Data }) {
  return (
    <section className="pm-card pm-pad pm-desk pm-enter" style={st(7)} id="desk">
      <Head icon={<Icon3D kind="airdrops" tone="emerald" className="pm-head-art" />} title="Airdrop Desk" />
      {data.failed.includes("desk") ? (
        <Failed what="The airdrop desk" />
      ) : data.desk.length === 0 ? (
        <div className="pm-empty"><p>Airdrop and points updates from the team show up here.</p></div>
      ) : (
        <ul className="pm-desk-list">
          {data.desk.map((d) => {
            const inner = (
              <>
                <span className="pm-alpha-meta">
                  {d.pinned && <span className="pm-tag is-pin"><Pin /> Pinned</span>}
                  {d.program && <span className="pm-tag">{d.program}</span>}
                  <time dateTime={d.createdAt}>{shortDate(d.createdAt)}</time>
                </span>
                <b>{d.title}</b>
                <small>{d.body}</small>
              </>
            );
            return <li key={d.id}>{d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer">{inner}</a> : <div>{inner}</div>}</li>;
          })}
        </ul>
      )}
    </section>
  );
}

function JournalCard({ data }: { data: Data }) {
  const j = data.journal;
  return (
    <section className="pm-card pm-pad pm-enter" style={st(8)}>
      <Head icon={<Icon3D kind="journal" tone="amber" className="pm-head-art" />} title="Journal Snapshot" href="/premium/journal" link="Journal" />
      {data.failed.includes("journal") ? (
        <Failed what="Your journal" />
      ) : j.trades === 0 ? (
        <div className="pm-empty">
          <Icon3D kind="journal" tone="amber" anim="float" className="pm-empty-icon" />
          <p>No trades in the last 30 days. Log your trades to see P&amp;L and win rate here.</p>
        </div>
      ) : (
        <>
          <div className="pm-kpis">
            <div>
              <span>P&amp;L (30d)</span>
              <b className={j.pnl > 0 ? "is-up" : j.pnl < 0 ? "is-down" : ""}>{j.pnl > 0 ? <TrendingUp /> : j.pnl < 0 ? <TrendingDown /> : null}{j.closed ? money(j.pnl) : "–"}</b>
            </div>
            <div>
              <span>Win rate</span>
              <b>{j.winRate == null ? "–" : `${j.winRate}%`}</b>
            </div>
            <div>
              <span>Trades</span>
              <b>{j.trades}</b>
            </div>
            <div>
              <span>Open</span>
              <b>{j.open}</b>
            </div>
          </div>
          {j.winRate != null && (
            <span className="pm-bar pm-win-bar" role="progressbar" aria-label="Win rate" aria-valuenow={j.winRate} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${j.winRate}%` }} /></span>
          )}
          {j.best && <p className="pm-card-foot">Best trade: <b>{j.best.symbol}</b> <span className="is-up">{money(j.best.pnl)}</span></p>}
        </>
      )}
    </section>
  );
}

function GoalsCard() {
  const prefs = usePremiumPrefs();
  const [text, setText] = useState("");
  const done = prefs.goals.filter((g) => g.done).length;
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim().slice(0, GOAL_TEXT_MAX);
    if (!t || prefs.goals.length >= GOALS_MAX) return;
    setPremiumPrefs((p) => ({ goals: [...p.goals, { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, text: t, done: false }] }));
    setText("");
  };
  return (
    <section className="pm-card pm-pad pm-enter" style={st(9)}>
      <div className="pm-card-head">
        <h3><Icon3D kind="trophy" tone="gold" className="pm-head-art" /> My Goals</h3>
        {prefs.goals.length > 0 && <span className="pm-card-count">{done}/{prefs.goals.length}</span>}
      </div>
      {prefs.goals.length === 0 && <p className="pm-card-lead">Set your targets: capital growth, trading rules, what to learn next. Tick them off as you go.</p>}
      <ul className="pm-goals">
        {prefs.goals.map((g) => (
          <li key={g.id} className={g.done ? "is-done" : ""}>
            <button type="button" className="pm-goal-check" aria-pressed={g.done} aria-label={g.done ? "Mark not done" : "Mark done"} onClick={() => setPremiumPrefs((p) => ({ goals: p.goals.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)) }))}>
              {g.done ? <Check strokeWidth={3} /> : <Target />}
            </button>
            <span>{g.text}</span>
            <button type="button" className="pm-goal-del" aria-label="Delete goal" onClick={() => setPremiumPrefs((p) => ({ goals: p.goals.filter((x) => x.id !== g.id) }))}><Trash2 /></button>
          </li>
        ))}
      </ul>
      {prefs.goals.length < GOALS_MAX && (
        <form onSubmit={add} className="pm-goal-add">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={GOAL_TEXT_MAX} placeholder="Add a goal, e.g. Grow portfolio 20% by March" aria-label="New goal" className="pm-input" />
          <button type="submit" className="pm-btn pm-btn-gold pm-btn-sq" disabled={!text.trim()} aria-label="Add goal"><Plus /></button>
        </form>
      )}
    </section>
  );
}

function ReminderButton({ session }: { session: OverviewSession }) {
  const prefs = usePremiumPrefs();
  const on = prefs.reminders.includes(session.id);
  if (session.live) return <Link href="/premium/live" className="pm-btn pm-btn-gold">Join Now</Link>;
  return (
    <button type="button" className={`pm-btn pm-btn-gold${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => setPremiumPrefs((p) => ({ reminders: on ? p.reminders.filter((id) => id !== session.id) : [...p.reminders, session.id] }))}>
      {on ? <BellOff strokeWidth={2.2} /> : <BellRing strokeWidth={2.2} />}
      {on ? "Reminder Set" : "Set Reminder"}
    </button>
  );
}

function LearnCard({ data }: { data: Data }) {
  const lesson = data.continueLesson;
  const failed = data.failed.includes("catalog") || data.failed.includes("progress");
  return (
    <section className="pm-card pm-pad pm-enter" style={st(10)}>
      <Head icon={<Icon3D kind="book" tone="gold" className="pm-head-art" />} title="Continue Learning" href="/premium/academy" link="Academy" />
      {failed ? (
        <Failed what="Your lessons" />
      ) : lesson ? (
        <div className="pm-learn">
          <Link href="/premium/academy" aria-label={`Open ${lesson.moduleTitle}`} className="pm-thumb-link"><ChartThumb className="pm-thumb" label={lesson.categoryTitle} /></Link>
          <div className="min-w-0 flex-1">
            <div className="pm-learn-title truncate">{lesson.categoryTitle}</div>
            <div className="pm-learn-sub">Lesson {lesson.index} of {lesson.count} · {lesson.moduleTitle}</div>
            <div className="pm-learn-prog"><span className="pm-bar"><i style={{ width: `${lesson.percent}%` }} /></span><b>{lesson.percent}%</b></div>
            <Link href="/premium/academy" className="pm-btn pm-btn-gold"><Play strokeWidth={2.4} /> {lesson.index > 1 ? "Resume" : "Start"}</Link>
          </div>
        </div>
      ) : (
        <div className="pm-empty"><Icon3D kind="cert" tone="purple" anim="float" className="pm-empty-icon" /><p>{data.academy.total ? "Every lesson is complete. Great work." : "Lessons are on the way."}</p></div>
      )}
    </section>
  );
}

function LiveCard({ session }: { session: OverviewSession | null }) {
  return (
    <section className={`pm-card pm-pad pm-live pm-enter${session ? "" : " is-empty"}`} style={st(11)}>
      <img src="/premium/livewave-light.webp" alt="" className="pm-only-light pm-livewave-img" />
      <img src="/premium/mic-dark.webp" alt="" className="pm-only-dark pm-mic" />
      <Head icon={<Icon3D kind="live" tone="fire" anim="pulse" className="pm-head-art" />} title="Next Live Session" href="/premium/live" link="Schedule" />
      {session ? (
        <div className="pm-live-body">
          <div className="pm-date"><span>{session.month}</span><b>{session.day}</b></div>
          <div className="min-w-0 flex-1">
            <div className="pm-live-title">{session.title}</div>
            <div className="pm-live-meta"><Clock strokeWidth={2.2} /> {session.live ? <span className="pm-live-now">Live now</span> : session.when}</div>
            <div className="pm-live-meta"><Users strokeWidth={2.2} /> {session.attending} attending</div>
            <ReminderButton session={session} />
          </div>
        </div>
      ) : (
        <div className="pm-empty pm-empty-live"><p>No live session is scheduled yet. New ones show up here first, and you can set a reminder.</p></div>
      )}
    </section>
  );
}

function StreakCard({ data }: { data: Data }) {
  return (
    <section className="pm-card pm-pad-s pm-enter" style={st(4)}>
      <div className="pm-rail-head">
        <h3><Icon3D kind="flame" tone="fire" anim="flicker" className="pm-rail-art" /> Learning Streak</h3>
        <span className="pm-rail-best">{data.streak.days} {data.streak.days === 1 ? "day" : "days"}</span>
      </div>
      <div className="pm-week">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => {
          const s = data.streak.week[i];
          return (
            <div key={d}>
              <span>{d}</span>
              <i className={s === "done" ? "done" : s === "today" ? "today" : "todo"} title={s} style={st(i)}>{s === "done" && <Check strokeWidth={3.5} />}</i>
            </div>
          );
        })}
      </div>
      <p className="pm-card-foot">Best: {data.streak.best} {data.streak.best === 1 ? "day" : "days"}</p>
    </section>
  );
}

function EventsCard({ sessions }: { sessions: OverviewSession[] }) {
  return (
    <section className="pm-card pm-pad-s pm-events-card pm-enter" style={st(6)}>
      <div className="pm-rail-head">
        <h3><Icon3D kind="calendar" tone="green" className="pm-rail-art" /> Upcoming Events</h3>
        <Link href="/premium/live" className="pm-small">All <ArrowRight strokeWidth={2.4} /></Link>
      </div>
      {sessions.length ? (
        <ul className="pm-events">
          {sessions.slice(0, 4).map((e) => (
            <li key={e.id}>
              <span className="pm-event-icon"><Play strokeWidth={2} /></span>
              <Link href="/premium/live" className="min-w-0"><b className="truncate">{e.title}</b><span>{e.live ? "Live now" : e.when}</span></Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="pm-empty-text">No upcoming events yet. Live sessions and community calls appear here.</p>
      )}
    </section>
  );
}

// ── Customize ─────────────────────────────────────────────────────────────
function CustomizePanel({ open, onClose, focus }: { open: boolean; onClose: () => void; focus: "cards" | "watchlist" }) {
  const prefs = usePremiumPrefs();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLElement>(focus === "watchlist" ? "#pm-cz-watch button" : "#pm-cz-cards button")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, focus]);
  if (!open) return null;
  const order = orderedCards(prefs.order);
  const move = (id: CardId, dir: -1 | 1) => {
    const zone = cardMeta(id).zone;
    const same = order.filter((x) => cardMeta(x).zone === zone);
    const i = same.indexOf(id);
    const j = i + dir;
    if (j < 0 || j >= same.length) return;
    const swapped = [...same];
    [swapped[i], swapped[j]] = [swapped[j], swapped[i]];
    const other = order.filter((x) => cardMeta(x).zone !== zone);
    setPremiumPrefs({ order: zone === "main" ? [...swapped, ...other] : [...other, ...swapped] });
  };
  const toggleCard = (id: CardId) => setPremiumPrefs((p) => ({ hidden: p.hidden.includes(id) ? p.hidden.filter((x) => x !== id) : [...p.hidden, id] }));
  const toggleCoin = (s: string) =>
    setPremiumPrefs((p) => {
      if (p.watchlist.includes(s)) return p.watchlist.length > 1 ? { watchlist: p.watchlist.filter((x) => x !== s) } : {};
      return p.watchlist.length < WATCH_MAX ? { watchlist: [...p.watchlist, s] } : {};
    });
  const zones = [
    { zone: "main", title: "Main column" },
    { zone: "rail", title: "Side column" },
  ] as const;
  return (
    <div className="pm-cz-layer" role="dialog" aria-modal="true" aria-label="Customize your dashboard" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pm-cz" ref={ref}>
        <div className="pm-cz-head">
          <h2><SlidersHorizontal /> Customize dashboard</h2>
          <button type="button" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <h3>Watchlist <small>Up to {WATCH_MAX} coins for the top bar</small></h3>
        <div className="pm-cz-coins" id="pm-cz-watch">
          {WATCHABLE.map((s) => {
            const on = prefs.watchlist.includes(s);
            return (
              <button key={s} type="button" aria-pressed={on} disabled={!on && prefs.watchlist.length >= WATCH_MAX} className={on ? "is-on" : ""} onClick={() => toggleCoin(s)}>
                {on && <Check strokeWidth={3} />}{s}
              </button>
            );
          })}
        </div>
        <div id="pm-cz-cards">
          {zones.map(({ zone, title }) => {
            const ids = order.filter((x) => cardMeta(x).zone === zone);
            return (
              <div key={zone}>
                <h3>{title} <small>Show, hide and reorder</small></h3>
                <ul className="pm-cz-cards">
                  {ids.map((id, i) => {
                    const shown = !prefs.hidden.includes(id);
                    return (
                      <li key={id} className={shown ? "is-on" : ""}>
                        <button type="button" role="switch" aria-checked={shown} onClick={() => toggleCard(id)} className="pm-cz-toggle">
                          {shown ? <Eye /> : <EyeOff />}
                          <span>{cardMeta(id).label}</span>
                          <i className="pm-switch-mini" />
                        </button>
                        <span className="pm-cz-move">
                          <button type="button" aria-label={`Move ${cardMeta(id).label} up`} disabled={i === 0} onClick={() => move(id, -1)}><ChevronUp /></button>
                          <button type="button" aria-label={`Move ${cardMeta(id).label} down`} disabled={i === ids.length - 1} onClick={() => move(id, 1)}><ChevronDown /></button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="pm-cz-note">
          Saved on this device.{" "}
          <button type="button" className="pm-link-btn" onClick={() => setPremiumPrefs({ hidden: [], order: [], watchlist: ["BTC", "ETH", "SOL"] })}>Reset layout</button>
        </p>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
export function PremiumOverview({ data, sessions, banner }: { data: Data; sessions: OverviewSession[]; banner: { light: string | null; dark: string | null } }) {
  const prefs = usePremiumPrefs();
  const [cz, setCz] = useState<null | "cards" | "watchlist">(null);
  const next = sessions[0] ?? null;
  const visible = orderedCards(prefs.order).filter((id) => !prefs.hidden.includes(id));

  const render = (id: CardId) => {
    switch (id) {
      case "stats": return <StatsCard data={data} upcoming={sessions.length} />;
      case "focus": return <FocusCard data={data} />;
      case "alpha": return <AlphaCard data={data} />;
      case "desk": return <DeskCard data={data} />;
      case "journal": return <JournalCard data={data} />;
      case "goals": return <GoalsCard />;
      case "learn": return <LearnCard data={data} />;
      case "live": return <LiveCard session={next} />;
      case "pulse": return <PulseCard />;
      case "streak": return <StreakCard data={data} />;
      case "events": return <EventsCard sessions={sessions} />;
    }
  };
  const main = visible.filter((id) => cardMeta(id).zone === "main");
  const rail = visible.filter((id) => cardMeta(id).zone === "rail");

  return (
    <div className="pm-dgrid">
      <div className="pm-dcol">
        <Ticker onEdit={() => setCz("watchlist")} />
        <Hero banner={banner} data={data} next={next} onCustomize={() => setCz("cards")} />
        <div className="pm-cards">
          {main.map((id) => (
            <div key={id} className={`pm-slot${cardMeta(id).wide ? " is-wide" : ""}`} data-card={id}>{render(id)}</div>
          ))}
        </div>
      </div>
      <div className="pm-drail">
        {rail.map((id) => (
          <div key={id} className="pm-slot" data-card={id}>{render(id)}</div>
        ))}
        <button type="button" className="pm-cz-open" onClick={() => setCz("cards")}><SlidersHorizontal /> Customize dashboard</button>
      </div>
      <CustomizePanel open={cz !== null} focus={cz ?? "cards"} onClose={() => setCz(null)} />
    </div>
  );
}

