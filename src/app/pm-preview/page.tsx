// TEMPORARY local preview of the full premium Overview. Not committed.
import "../premium/premium-tokens.css";
import "./preview.css";
import Image from "next/image";
import {
  Home, GraduationCap, Users, Radio, BarChart3, Gem, Gift, FlaskConical, MessageSquare, ChevronDown,
  Search, Bell, CalendarDays, Flame, Layers, Trophy, Award, BookOpen, ArrowRight, Play, Clock, Mic,
  Link2, BarChart2, Zap, LayoutGrid, Rocket, Settings, Crown, Check, ExternalLink, TrendingUp, ArrowUp, BellRing,
} from "lucide-react";

const nav = [
  [Home, "Overview", ""], [GraduationCap, "Academy", "chev"], [Users, "Community", "badge"], [Radio, "Live Rooms", "dot"],
  [BarChart3, "Research", ""], [Gem, "Airdrops", ""], [Gift, "Rewards", ""], [FlaskConical, "XYZ Labs", "new"],
  [MessageSquare, "Feedback", ""], [Users, "Members", ""],
] as const;

function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <section className={`pm-card rounded-2xl border border-pm-border bg-pm-surface ${className}`}>{children}</section>;
}

function Head({ icon: Icon, title, link }: { icon: any; title: string; link?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 text-[1.0625rem] font-bold tracking-tight text-pm-text">
        <Icon className="h-5 w-5 text-pm-gold" strokeWidth={1.8} /> {title}
      </h3>
      {link && (
        <a className="flex items-center gap-1 text-xs font-semibold text-pm-text-muted hover:text-pm-text">
          {link} <ArrowRight className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

function Candles() {
  const c = [40, 46, 38, 52, 48, 60, 55, 66, 58, 72, 64, 78, 70, 84, 80, 92];
  return (
    <svg viewBox="0 0 160 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden>
      {c.map((v, i) => {
        const up = i === 0 || v >= c[i - 1];
        const x = 8 + i * 9.4;
        return (
          <g key={i} stroke={up ? "#22d692" : "#f87171"} fill={up ? "#22d692" : "#f87171"}>
            <line x1={x + 2} x2={x + 2} y1={100 - v - 8} y2={100 - v + 14} strokeWidth="0.8" />
            <rect x={x} y={100 - v} width="4" height="9" rx="0.6" />
          </g>
        );
      })}
    </svg>
  );
}

const paths = [
  [TrendingUp, "Perp Trading", "12 Lessons", "path-purple"],
  [Link2, "On-chain Research", "10 Lessons", "path-sky"],
  [Gem, "Airdrop Systems", "8 Lessons", "path-teal"],
  [BarChart2, "Market Analysis", "10 Lessons", "path-green"],
] as const;

const quick = [
  [GraduationCap, "Academy", "q-purple"], [MessageSquare, "Community", "q-sky"], [Gem, "Airdrops", "q-green"],
  [Gift, "Rewards", "q-gold"], [FlaskConical, "XYZ Labs", "q-violet"], [LayoutGrid, "More", "q-plain"],
] as const;

const events = [
  [Play, "Funding Rates Deep Dive", "Dec 05, 8:00 PM IST"],
  [Users, "Community Call", "Dec 08, 7:00 PM IST"],
  [FlaskConical, "XYZ Labs Update", "Dec 10, 8:30 PM IST"],
] as const;

export default function Preview() {
  return (
    <div className="pm-root fixed inset-0 z-[100] flex overflow-hidden">
      {/* ── Sidebar ─────────────────────────────── */}
      <aside className="pm-sidebar hidden w-[15.5rem] shrink-0 flex-col overflow-y-auto px-3 pb-4 pt-5 lg:flex">
        <div className="mb-6 flex items-center gap-3 px-2">
          <Image src="/logo.png" alt="XYZ Crypto" width={52} height={52} priority />
          <div className="leading-tight">
            <div className="text-[1.25rem] font-bold tracking-tight text-pm-sidebar-text">XYZ Crypto</div>
            <div className="flex items-center gap-1 text-sm font-bold tracking-wide text-pm-sidebar-active">
              PREMIUM <Crown className="h-4 w-4" />
            </div>
          </div>
        </div>
        <nav className="flex flex-col gap-0.5">
          {nav.map(([Icon, label, extra], i) => (
            <a key={label} className={i === 0 ? "pm-nav-active" : "pm-nav"}>
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.7} />
              <span className="flex-1">{label}</span>
              {extra === "chev" && <ChevronDown className="h-4 w-4 opacity-70" />}
              {extra === "badge" && <span className="rounded-full bg-[#0bbb7c] px-2 text-[0.6875rem] font-bold text-white">12</span>}
              {extra === "dot" && <span className="h-2 w-2 rounded-full bg-[#22d692] ring-4 ring-[#22d692]/20" />}
              {extra === "new" && <span className="rounded-full bg-[#ebbd52] px-2 py-0.5 text-[0.625rem] font-bold text-[#1c1305]">New</span>}
            </a>
          ))}
        </nav>
        <div className="pm-promo mt-6 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-[1.0625rem] font-bold text-pm-sidebar-active">
            <Crown className="h-5 w-5" /> XYZ Premium
          </div>
          <ul className="mt-3 space-y-1.5 text-[0.8125rem] text-pm-sidebar-text">
            {["Full Academy Access", "Exclusive Rewards", "Early Product Access", "Partner Benefits"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-pm-emerald-fill" strokeWidth={2.5} /> {t}
              </li>
            ))}
          </ul>
          <svg viewBox="0 0 200 40" className="mt-3 h-8 w-full" aria-hidden>
            <path d="M0 40 L40 22 L62 30 L98 8 L130 26 L156 16 L200 34 L200 40Z" className="pm-mountain" />
          </svg>
        </div>
        <div className="mt-auto flex items-center gap-3 border-t border-white/10 px-2 pt-4">
          <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 text-base font-bold text-[#1c1305]">
            A<span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-pm-sidebar bg-pm-emerald-fill" />
          </span>
          <div className="flex-1 leading-tight">
            <div className="font-semibold text-pm-sidebar-text">Aarav</div>
            <div className="flex items-center gap-1 text-xs text-pm-sidebar-muted">
              Premium Member <Crown className="h-3.5 w-3.5 text-pm-sidebar-active" />
            </div>
          </div>
          <Settings className="h-5 w-5 text-pm-sidebar-muted" />
        </div>
      </aside>

      {/* ── Main ────────────────────────────────── */}
      <div className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[90rem] px-4 pb-10 pt-4 sm:px-6">
          {/* Top bar */}
          <header className="flex flex-wrap items-center gap-3">
            <div className="mr-auto">
              <h1 className="text-[1.375rem] font-extrabold tracking-tight text-pm-text sm:text-[1.625rem]">
                Good evening, <span className="text-pm-gold">Aarav</span> 👋
              </h1>
              <p className="text-sm font-medium text-pm-text-muted">Welcome back to XYZ Crypto Premium.</p>
            </div>
            <label className="order-last flex w-full items-center gap-2 rounded-full border border-pm-border bg-pm-surface px-4 py-2.5 shadow-pm-1 md:order-none md:w-[26rem]">
              <Search className="h-4 w-4 text-pm-text-muted" />
              <span className="flex-1 truncate text-sm text-pm-text-subtle">Search lessons, discussions, projects, traders…</span>
              <kbd className="rounded-md bg-pm-surface-2 px-1.5 py-0.5 font-mono text-[0.6875rem] text-pm-text-muted ring-1 ring-pm-border">⌘ K</kbd>
            </label>
            <span className="pm-chip-gold flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold">
              <Flame className="h-4 w-4" /> 12 Days
            </span>
            <button className="relative rounded-full p-2 text-pm-text-muted"><Bell className="h-5 w-5" /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-gold-400" /></button>
            <button className="rounded-full p-2 text-pm-text-muted"><CalendarDays className="h-5 w-5" /></button>
            <span className="flex items-center gap-1">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 font-bold text-[#1c1305]">A</span>
              <ChevronDown className="h-4 w-4 text-pm-text-muted" />
            </span>
          </header>

          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_17.5rem]">
            {/* ── Centre column ── */}
            <div className="flex min-w-0 flex-col gap-4">
              {/* Ticker */}
              <Card className="flex items-center gap-5 overflow-x-auto px-4 py-2.5 text-sm">
                {[["₿", "BTC", "$103,420", "+1.82%", "bg-[#f7931a]"], ["Ξ", "ETH", "$3,742", "+2.41%", "bg-[#627eea]"], ["◎", "SOL", "$171.20", "+1.96%", "bg-gradient-to-br from-[#9945ff] to-[#14f195]"]].map(([s, n, p, c, bg]) => (
                  <span key={n} className="flex shrink-0 items-center gap-2">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white ${bg}`}>{s}</span>
                    <b className="font-bold text-pm-text">{n}</b>
                    <span className="font-semibold text-pm-text">{p}</span>
                    <span className="font-semibold text-pm-emerald">{c}</span>
                  </span>
                ))}
                <span className="ml-auto flex shrink-0 items-center gap-1.5 text-xs font-medium text-pm-text-muted">
                  Market Cap: <b className="text-pm-text">$3.52T</b> <span className="text-pm-emerald">+1.78%</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </Card>

              {/* Hero */}
              <section className="pm-hero relative overflow-hidden rounded-2xl border border-pm-border p-5 sm:p-7">
                <svg viewBox="0 0 600 200" preserveAspectRatio="none" className="pm-hero-art absolute bottom-0 right-0 h-[70%] w-[62%]" aria-hidden>
                  <path d="M0 200 L90 120 L150 150 L240 60 L310 130 L380 90 L450 140 L520 70 L600 120 L600 200Z" />
                </svg>
                <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
                  <div>
                    <div className="flex items-center gap-2 text-[0.8125rem] font-bold tracking-wide text-pm-gold">
                      <Crown className="h-4 w-4" /> XYZ CRYPTO PREMIUM
                    </div>
                    <h2 className="pm-hero-title mt-2 text-[1.625rem] font-extrabold leading-tight tracking-tight text-pm-text sm:text-[2.125rem] xl:whitespace-nowrap">
                      Learn · Research · Trade · <span className="text-pm-gold">Earn</span>
                    </h2>
                    <p className="mt-2 max-w-[34rem] text-[0.9375rem] font-medium text-pm-text-muted">
                      A complete Web3 hub to level up your trading, on-chain research and airdrop journey, with a premium community.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <a className="pm-btn-primary"><Play className="h-4 w-4" /> Continue Learning</a>
                      <a className="pm-btn-outline"><Users className="h-4 w-4" /> Explore Community</a>
                    </div>
                  </div>
                  <div className="relative mx-auto hidden h-36 w-36 md:block lg:h-40 lg:w-40">
                    <div className="pm-logo-halo absolute inset-0 rounded-full" />
                    <Image src="/logo.png" alt="" fill sizes="208px" className="relative object-contain" />
                  </div>
                </div>
              </section>

              {/* Stats */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="pm-stat-gold flex items-center gap-3 px-4 py-3.5">
                  <Flame className="h-8 w-8 shrink-0 text-orange-500" fill="currentColor" strokeWidth={1.2} />
                  <div>
                    <div className="text-[0.8125rem] font-semibold text-pm-text-muted">Learning Streak</div>
                    <div className="flex items-center gap-2 text-[1.25rem] font-extrabold whitespace-nowrap text-pm-text">12 Days <span className="pm-delta"><ArrowUp className="h-3 w-3" />3</span></div>
                  </div>
                </Card>
                <Card className="pm-stat-emerald flex items-center gap-3 px-4 py-3.5">
                  <Layers className="h-8 w-8 shrink-0 text-pm-accent" strokeWidth={1.6} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.8125rem] font-semibold text-pm-text-muted">Academy Progress</div>
                    <div className="flex items-center gap-2 text-[1.25rem] font-extrabold whitespace-nowrap text-pm-text">
                      68% <span className="h-2 flex-1 rounded-full bg-pm-track"><span className="block h-2 w-[68%] rounded-full bg-pm-accent" /></span>
                    </div>
                  </div>
                </Card>
                <Card className="pm-stat-gold flex items-center gap-3 px-4 py-3.5">
                  <Trophy className="h-8 w-8 shrink-0 text-gold-400" strokeWidth={1.6} />
                  <div>
                    <div className="text-[0.8125rem] font-semibold text-pm-text-muted">Community XP</div>
                    <div className="flex items-center gap-2 text-[1.25rem] font-extrabold whitespace-nowrap text-pm-text">2,480 XP <span className="pm-delta"><ArrowUp className="h-3 w-3" />320</span></div>
                  </div>
                </Card>
                <Card className="pm-stat-purple flex items-center gap-3 px-4 py-3.5">
                  <Award className="h-8 w-8 shrink-0 text-pm-purple" strokeWidth={1.6} />
                  <div>
                    <div className="text-[0.8125rem] font-semibold text-pm-text-muted">Certificates</div>
                    <div className="text-[1.25rem] font-extrabold whitespace-nowrap text-pm-text">04</div>
                  </div>
                </Card>
              </div>

              {/* Continue learning + Next live */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card className="p-4">
                  <Head icon={BookOpen} title="Continue Learning" link="View all" />
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="relative h-28 shrink-0 overflow-hidden rounded-xl bg-[#07110d] sm:w-40">
                      <Candles />
                      <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-gold-200 ring-1 ring-gold-400/40">Perp Trading</span>
                      <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black"><Play className="ml-0.5 h-5 w-5" fill="currentColor" /></span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.9375rem] font-bold text-pm-text">Perpetual Trading Pro</div>
                      <div className="mt-0.5 text-xs font-medium text-pm-text-muted">Lesson 7 of 12 · Risk Management &amp; Sizing</div>
                      <div className="mt-3 flex items-center gap-2">
                        <span className="h-2 flex-1 rounded-full bg-pm-track"><span className="block h-2 w-[58%] rounded-full bg-pm-accent" /></span>
                        <span className="text-xs font-bold text-pm-text">58%</span>
                      </div>
                      <a className="pm-btn-gold mt-3"><Play className="h-4 w-4" /> Resume Lesson</a>
                    </div>
                  </div>
                </Card>
                <Card className="pm-live relative overflow-hidden p-4">
                  <Head icon={Radio} title="Next Live Session" link="View schedule" />
                  <Mic className="pm-mic absolute right-28 top-14 h-20 w-20 max-sm:hidden" strokeWidth={1} aria-hidden />
                  <div className="relative flex items-center gap-4">
                    <div className="pm-date flex h-[4.5rem] w-[4.5rem] shrink-0 flex-col items-center justify-center rounded-xl">
                      <span className="text-sm font-bold">DEC</span>
                      <span className="text-[1.75rem] font-extrabold leading-none">05</span>
                    </div>
                    <div>
                      <div className="text-[1.0625rem] font-bold text-pm-text">Reading Funding Rates</div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] font-medium text-pm-text-muted">
                        <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> Today, 8:00 PM IST</span>
                        <span className="flex items-center gap-1.5"><Users className="h-4 w-4" /> 18 attending</span>
                      </div>
                    </div>
                  </div>
                  <div className="relative -mt-2 flex justify-end">
                    <a className="pm-btn-gold"><BellRing className="h-4 w-4" /> Set Reminder</a>
                  </div>
                </Card>
              </div>

              {/* Paths + Quick access */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card className="p-4">
                  <Head icon={Layers} title="Your Learning Paths" link="View all" />
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {paths.map(([Icon, t, n, cls]) => (
                      <div key={t} className={`pm-path ${cls} flex flex-col items-center rounded-xl px-2 py-3 text-center`}>
                        <Icon className="h-7 w-7" strokeWidth={1.8} />
                        <div className="mt-2 text-[0.8125rem] font-bold leading-tight text-pm-text">{t}</div>
                        <div className="mt-1 text-[0.6875rem] font-medium text-pm-text-muted">{n}</div>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card className="p-4">
                  <Head icon={Zap} title="Quick Access" />
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                    {quick.map(([Icon, t, cls]) => (
                      <div key={t} className={`pm-quick ${cls} flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-0.5 py-3`}>
                        <Icon className="h-6 w-6" strokeWidth={1.7} />
                        <span className="w-full truncate text-center text-[0.625rem] font-semibold text-pm-text">{t}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>

            {/* ── Right rail ── */}
            <aside className="flex flex-col gap-4">
              <Card className="pm-profile p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 text-xl font-bold text-[#1c1305] ring-2 ring-gold-400/60">A</span>
                  <div>
                    <div className="flex items-center gap-1 text-lg font-bold text-pm-text">Aarav <Crown className="h-4 w-4 text-gold-400" /></div>
                    <div className="text-[0.8125rem] font-medium text-pm-text-muted">Premium Member</div>
                  </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="font-bold text-pm-text">Level 12</span>
                  <span className="text-xs font-semibold text-pm-text-muted">2,480 / 3,000 XP</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-pm-track"><div className="h-2 w-[83%] rounded-full bg-pm-accent" /></div>
              </Card>

              <Card className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-bold text-pm-text"><Flame className="h-5 w-5 text-orange-500" fill="currentColor" /> Your Streak</h3>
                  <a className="flex items-center gap-1 text-xs font-semibold text-pm-text-muted">View <ArrowRight className="h-3.5 w-3.5" /></a>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                    <div key={d} className="flex flex-col items-center gap-1.5">
                      <span className="text-[0.6875rem] font-semibold text-pm-text-muted">{d}</span>
                      {i < 4 ? (
                        <span className="pm-day-done flex h-7 w-7 items-center justify-center rounded-full"><Check className="h-4 w-4" strokeWidth={3} /></span>
                      ) : i === 4 ? (
                        <span className="pm-day-today h-7 w-7 rounded-full" />
                      ) : (
                        <span className="h-7 w-7 rounded-full bg-pm-track" />
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-bold text-pm-text"><CalendarDays className="h-5 w-5 text-pm-accent" /> Upcoming Events</h3>
                  <a className="flex items-center gap-1 text-xs font-semibold text-pm-text-muted">View all <ArrowRight className="h-3.5 w-3.5" /></a>
                </div>
                <ul className="space-y-3">
                  {events.map(([Icon, t, d]) => (
                    <li key={t} className="flex items-center gap-3">
                      <span className="pm-event-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"><Icon className="h-5 w-5" /></span>
                      <div>
                        <div className="text-sm font-bold text-pm-text">{t}</div>
                        <div className="text-xs font-medium text-pm-text-muted">{d}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>

              <section className="pm-labs relative overflow-hidden rounded-2xl p-5">
                <svg viewBox="0 0 300 80" preserveAspectRatio="none" className="pm-labs-art absolute bottom-0 left-0 h-16 w-full" aria-hidden>
                  <path d="M0 80 L60 50 L110 62 L170 24 L220 48 L260 30 L300 52 L300 80Z" />
                </svg>
                <div className="relative">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Rocket className="h-5 w-5 text-gold-300" /> XYZ Labs · <span className="pm-labs-accent">Early Access</span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-white/85">Be the first to try our upcoming products and features.</p>
                  <a className="pm-labs-btn mt-4">Explore Roadmap <ArrowRight className="h-4 w-4" /></a>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
