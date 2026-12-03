/* eslint-disable @next/next/no-img-element */
// Reference-only preview of the premium Overview (branch claude/premium-overview-preview).
// Every size is measured from the owner's 1672px light reference (px / 16 = rem).
// Decorative art in /public/pm-preview is cropped from the owner's own references.
import "../premium/premium-tokens.css";
import "./preview.css";
import {
  Home, GraduationCap, Users, Radio, BarChart3, Gem, Gift, FlaskConical, MessageSquare, ChevronDown, Search, Bell,
  CalendarDays, Layers, BookOpen, ArrowRight, Play, Clock, Link2, Zap, LayoutGrid, Settings, Crown, Check,
  ExternalLink, ArrowUp, BellRing, ChartNoAxesColumnIncreasing, Award, Trophy, 
} from "lucide-react";

const nav = [
  [Home, "Overview", ""], [GraduationCap, "Academy", "chev"], [Users, "Community", "badge"], [Radio, "Live Rooms", "dot"],
  [ChartNoAxesColumnIncreasing, "Research", ""], [Gem, "Airdrops", ""], [Gift, "Rewards", ""], [FlaskConical, "XYZ Labs", "new"],
  [MessageSquare, "Feedback", ""], [Users, "Members", ""],
] as const;

/** Theme-specific art: both are in the DOM, CSS shows the right one. */
function Art({ name, className = "", alt = "" }: { name: string; className?: string; alt?: string }) {
  return (
    <>
      <img src={`/pm-preview/${name}-light.png`} alt={alt} className={`pm-only-light ${className}`} />
      <img src={`/pm-preview/${name}-dark.png`} alt={alt} className={`pm-only-dark ${className}`} />
    </>
  );
}

function Flame3D({ className }: { className: string }) {
  return (
    <>
      <img src="/pm-preview/flame-light.png" alt="" className={`pm-only-light ${className}`} />
      <img src="/pm-preview/flame-dark.png" alt="" className={`pm-only-dark ${className}`} />
    </>
  );
}

function Spark() {
  return (
    <svg viewBox="0 0 42 18" className="pm-spark" aria-hidden>
      <path d="M1 15 L7 11 L12 13 L18 7 L23 9 L29 4 L34 6 L41 1" />
    </svg>
  );
}

function CardHead({ icon: Icon, art, title, link }: { icon: React.ElementType; art: string; title: string; link?: string }) {
  return (
    <div className="pm-card-head">
      <h3>
        <img src={`/pm-preview/ico-${art}.png`} alt="" className="pm-only-light pm-head-art" />
        <img src={`/pm-preview/ico-${art}-dark.png`} alt="" className="pm-only-dark pm-head-art" /> {title}
      </h3>
      {link && <a>{link} <ArrowRight className="h-[1.0625rem] w-[1.0625rem]" strokeWidth={2.4} /></a>}
    </div>
  );
}

const coins = [
  ["BTC", "$103,420", "+1.82%", "pm-coin-btc", "₿"],
  ["ETH", "$3,742", "+2.41%", "pm-coin-eth", "Ξ"],
  ["SOL", "$171.20", "+1.96%", "pm-coin-sol", "≡"],
] as const;

const paths = [
  [ChartNoAxesColumnIncreasing, "Perp Trading", "12 Lessons", "p1"],
  [Link2, "On-chain Research", "10 Lessons", "p2"],
  [Gem, "Airdrop Systems", "8 Lessons", "p3"],
  [BarChart3, "Market Analysis", "10 Lessons", "p4"],
] as const;

const quick = [
  [GraduationCap, "Academy", "q1"], [Users, "Community", "q2"], [Gem, "Airdrops", "q3"],
  [Gift, "Rewards", "q4"], [FlaskConical, "XYZ Labs", "q5"], [LayoutGrid, "More", "q6"],
] as const;

const events = [
  [Play, "Funding Rates Deep Dive", "Dec 05, 8:00 PM IST"],
  [Users, "Community Call", "Dec 08, 7:00 PM IST"],
  [FlaskConical, "XYZ Labs Update", "Dec 10, 8:30 PM IST"],
] as const;

export default function Preview() {
  return (
    <div className="pm-root pm-page">
      {/* ───────── Sidebar ───────── */}
      <aside className="pm-side">
        <div className="pm-brand">
          <img src="/logo.png" alt="XYZ Crypto" className="pm-brand-logo" />
          <div>
            <div className="pm-brand-name">XYZ Crypto</div>
            <div className="pm-brand-sub">PREMIUM <Crown className="h-[1.375rem] w-[1.375rem]" fill="currentColor" strokeWidth={1.5} /></div>
          </div>
        </div>

        <nav className="pm-nav">
          <span className="pm-side-streak" aria-hidden />
          <img src="/pm-preview/swoosh-light.png" alt="" className="pm-only-light pm-swoosh" />
          {nav.map(([Icon, label, extra], i) => (
            <a key={label} className={i === 0 ? "pm-nav-item is-active" : "pm-nav-item"}>
              <Icon className="pm-nav-icon" strokeWidth={1.8} />
              <span className="flex-1">{label}</span>
              {extra === "chev" && <ChevronDown className="h-5 w-5" strokeWidth={2.2} />}
              {extra === "badge" && <span className="pm-nav-badge">12</span>}
              {extra === "dot" && <span className="pm-nav-dot" />}
              {extra === "new" && <span className="pm-nav-new">New</span>}
            </a>
          ))}
        </nav>

        <div className="pm-promo">
          <div className="pm-promo-title"><Crown className="h-7 w-7" fill="currentColor" strokeWidth={1.5} /> XYZ Premium</div>
          <ul className="pm-only-light-block">
            {["Full Academy Access", "Exclusive Rewards", "Early Product Access", "Partner Benefits."].map((t) => (
              <li key={t}><Check className="pm-promo-check" strokeWidth={3.4} />{t}</li>
            ))}
          </ul>
          <p className="pm-only-dark-block pm-promo-text">Full access to Academy, Research, Rewards, Early Access and more.</p>
          <img src="/pm-preview/promo-light.png" alt="" className="pm-only-light pm-promo-img" />
          <img src="/pm-preview/promo-dark.png" alt="" className="pm-only-dark pm-promo-img-dark" />
          <svg viewBox="0 0 260 80" preserveAspectRatio="none" className="pm-promo-mtn" aria-hidden>
            <defs>
              <linearGradient id="pmGoldA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2b8" /><stop offset=".45" stopColor="#f2bf45" /><stop offset="1" stopColor="#9a6410" /></linearGradient>
              <linearGradient id="pmGoldB" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9a0" /><stop offset="1" stopColor="#b77a14" /></linearGradient>
            </defs>
            <g className="pm-mtn-light">
              <path d="M150 80 L205 18 L232 50 L260 30 L260 80Z" fill="url(#pmGoldA)" />
              <path d="M205 18 L232 50 L214 80 L190 80Z" fill="url(#pmGoldB)" opacity=".75" />
            </g>
            <g className="pm-mtn-dark">
              <path d="M0 80 L60 66 L120 58 L170 40 L205 12 L232 34 L260 26 L260 80Z" fill="url(#pmGoldA)" opacity=".55" />
              <path d="M40 80 L110 64 L170 52 L205 12 L220 46 L260 40 L260 80Z" fill="url(#pmGoldB)" opacity=".8" />
              <path d="M0 74 C 60 70, 130 62, 205 14" stroke="#ffe6a0" strokeWidth="1.2" fill="none" opacity=".9" />
            </g>
          </svg>
        </div>

        <div className="pm-me">
          <span className="pm-me-avatar"><Art name="avatar" className="h-full w-full rounded-full object-cover" /><i /></span>
          <div className="flex-1 leading-tight">
            <div className="pm-me-name">Aarav</div>
            <div className="pm-me-role">Premium Member <Crown className="h-4 w-4 text-[#e8b23a]" fill="currentColor" /></div>
          </div>
          <Settings className="h-[1.625rem] w-[1.625rem]" strokeWidth={1.8} />
        </div>
      </aside>

      {/* ───────── Main ───────── */}
      <div className="pm-main">
        <header className="pm-top">
          <div className="pm-greet">
            <h1>Good evening, <span className="pm-gold-text">Aarav</span> 👋</h1>
            <p>Welcome back to XYZ Crypto Premium.</p>
          </div>
          <label className="pm-search">
            <Search className="h-6 w-6" strokeWidth={2.2} />
            <span>Search lessons, discussions, projects, traders...</span>
            <kbd>⌘ K</kbd>
          </label>
          <span className="pm-chip"><Flame3D className="h-6 w-6 object-contain" /> 12 Days</span>
          <span className="pm-icon-btn"><Bell strokeWidth={1.9} /><i /></span>
          <span className="pm-icon-btn"><CalendarDays strokeWidth={1.9} /></span>
          <span className="pm-top-me"><Art name="avatar" className="h-full w-full rounded-full object-cover" /></span>
          <ChevronDown className="pm-top-chev" strokeWidth={2.4} />
        </header>

        <div className="pm-grid">
          <div className="pm-col">
            {/* Ticker */}
            <section className="pm-card pm-ticker">
              {coins.map(([s, p, c, cls, g]) => (
                <span key={s} className="pm-tick">
                  <span className={`pm-coin ${cls}`}>{g}</span>
                  <b>{s}</b><b>{p}</b><em>{c}</em><Spark /><i className="pm-tsep" />
                </span>
              ))}
              <span className="pm-mcap">Market Cap: $3.52T <em>+1.78%</em> <ExternalLink className="h-[1.125rem] w-[1.125rem]" strokeWidth={2.2} /></span>
            </section>

            {/* Hero */}
            <section className="pm-hero">
              <Art name="hero" className="pm-hero-art" />
              <div className="pm-hero-body">
                <div className="pm-eyebrow"><Crown className="h-[1.625rem] w-[1.625rem]" fill="currentColor" strokeWidth={1.3} /> XYZ CRYPTO PREMIUM</div>
                <h2>Learn · Research · Trade · <span className="pm-gold-text">Earn</span></h2>
                <p>A complete Web3 hub to level up your trading, on-chain research and airdrop journey, with a premium community.</p>
                <div className="pm-hero-cta">
                  <a className="pm-btn pm-btn-primary"><Play className="h-[1.375rem] w-[1.375rem]" strokeWidth={2.2} /> Continue Learning</a>
                  <a className="pm-btn pm-btn-outline"><Users className="h-[1.375rem] w-[1.375rem]" strokeWidth={2.2} /> Explore Community</a>
                </div>
              </div>
            </section>

            {/* Stats */}
            <div className="pm-stats">
              <section className="pm-card pm-stat s1">
                <Flame3D className="pm-stat-img" /><i className="pm-stat-div" />
                <div><div className="pm-stat-label">Learning Streak</div><div className="pm-stat-value">12 Days <span className="pm-delta"><ArrowUp strokeWidth={3} />+3</span></div></div>
              </section>
              <section className="pm-card pm-stat s2">
                <Layers className="pm-only-light pm-stat-icon" strokeWidth={1.9} /><img src="/pm-preview/layers-dark.png" alt="" className="pm-only-dark pm-stat-img" /><i className="pm-stat-div" />
                <div className="min-w-0 flex-1"><div className="pm-stat-label">Academy Progress</div><div className="pm-stat-value">68% <span className="pm-bar pm-bar-sm"><i style={{ width: "68%" }} /></span></div></div>
              </section>
              <section className="pm-card pm-stat s3">
                <span className="pm-only-light"><img src="/pm-preview/trophy-light.png" alt="" className="pm-stat-img" /></span>
                <img src="/pm-preview/trophy-dark.png" alt="" className="pm-only-dark pm-stat-img" /><i className="pm-stat-div" />
                <div><div className="pm-stat-label">Community XP</div><div className="pm-stat-value">2,480 XP <span className="pm-delta"><ArrowUp strokeWidth={3} />+320</span></div></div>
              </section>
              <section className="pm-card pm-stat s4">
                <span className="pm-only-light"><img src="/pm-preview/cert-light.png" alt="" className="pm-stat-img" /></span>
                <img src="/pm-preview/cert-dark.png" alt="" className="pm-only-dark pm-stat-img" /><i className="pm-stat-div" />
                <div><div className="pm-stat-label">Certificates</div><div className="pm-stat-value">04</div></div>
              </section>
            </div>

            {/* Continue learning + Live */}
            <div className="pm-row pm-row-1">
              <section className="pm-card pm-pad">
                <CardHead icon={BookOpen} art="book" title="Continue Learning" link="View All" />
                <div className="pm-learn">
                  <Art name="thumb" className="pm-thumb" />
                  <div className="min-w-0 flex-1">
                    <div className="pm-learn-title">Perpetual Trading Pro</div>
                    <div className="pm-learn-sub">Lesson 7 of 12 &nbsp;•&nbsp; Risk Management &amp; Sizing</div>
                    <div className="pm-learn-prog"><span className="pm-bar"><i style={{ width: "58%" }} /></span><b>58%</b></div>
                    <a className="pm-btn pm-btn-gold"><Play className="h-5 w-5" strokeWidth={2.4} /> Resume Lesson</a>
                  </div>
                </div>
              </section>
              <section className="pm-card pm-pad pm-live">
                <img src="/pm-preview/livewave-light.png" alt="" className="pm-only-light pm-livewave-img" />
                <svg viewBox="0 0 300 200" preserveAspectRatio="none" className="pm-live-wave" aria-hidden>
                  <path d="M0 200 C 120 170, 170 60, 300 20 L300 200 Z" />
                  <path d="M60 200 C 160 165, 200 95, 300 70 L300 200 Z" />
                </svg>
                <img src="/pm-preview/mic-dark.png" alt="" className="pm-only-dark pm-mic" />
                <CardHead icon={Radio} art="live" title="Next Live Session" link="View Schedule" />
                <div className="pm-live-body">
                  <div className="pm-date"><span>DEC</span><b>05</b></div>
                  <div className="min-w-0 flex-1">
                    <div className="pm-live-title">Reading Funding Rates</div>
                    <div className="pm-live-meta"><Clock strokeWidth={2.2} /> Today, 8:00 PM IST</div>
                    <div className="pm-live-meta-row">
                      <span className="pm-live-meta"><Users strokeWidth={2.2} /> 18 attending</span>
                      <a className="pm-btn pm-btn-gold pm-only-light-flex"><BellRing className="h-5 w-5" strokeWidth={2.2} /> Set Reminder</a>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Paths + Quick */}
            <div className="pm-row pm-row-2">
              <section className="pm-card pm-pad">
                <CardHead icon={BarChart3} art="paths" title="Your Learning Paths" link="View All" />
                <div className="pm-paths">
                  {paths.map(([Icon, t, n, c]) => (
                    <div key={t} className={`pm-path ${c}`}>
                      <Icon className="pm-path-icon" strokeWidth={2.4} />
                      <div className="pm-path-title">{t}</div>
                      <div className="pm-path-sub">{n}</div>
                    </div>
                  ))}
                </div>
              </section>
              <section className="pm-card pm-pad">
                <CardHead icon={Zap} art="bolt" title="Quick Access" />
                <div className="pm-quick">
                  {quick.map(([Icon, t, c]) => (
                    <div key={t} className={`pm-q ${c}`}>
                      <Icon className="pm-q-icon" strokeWidth={2} />
                      <span>{t}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>

          {/* ───────── Right rail ───────── */}
          <div className="pm-rail">
            <section className="pm-card pm-profile">
              <img src="/pm-preview/profilecorner-light.png" alt="" className="pm-only-light pm-profile-img" />
              <svg viewBox="0 0 120 80" className="pm-profile-wave" aria-hidden><path d="M20 0 C 60 30, 80 50, 120 50 L120 0 Z" /></svg>
              <div className="flex items-center gap-[0.875rem]">
                <span className="pm-profile-avatar"><Art name="avatar" className="h-full w-full rounded-full object-cover" /></span>
                <div>
                  <div className="pm-profile-name">Aarav <Crown className="pm-only-light h-[1.5rem] w-[1.5rem] text-[#e8b23a]" fill="currentColor" strokeWidth={1.3} /></div>
                  <div className="pm-profile-role">Premium Member <Crown className="pm-only-dark h-4 w-4 text-[#e8b23a]" fill="currentColor" strokeWidth={1.3} /></div>
                </div>
              </div>
              <div className="pm-level"><b>Level 12</b><span>2,480 / 3,000 XP</span></div>
              <span className="pm-bar pm-bar-lg"><i style={{ width: "83%" }} /></span>
            </section>

            <section className="pm-card pm-pad-s">
              <div className="pm-rail-head">
                <h3><Flame3D className="h-[1.75rem] w-[1.5rem] object-contain" /> Your Streak</h3>
                <a>View <ArrowRight className="h-[1.125rem] w-[1.125rem]" strokeWidth={2.4} /></a>
              </div>
              <div className="pm-week">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                  <div key={d}>
                    <span>{d}</span>
                    {i < 4 ? <i className="done"><Check strokeWidth={3.5} /></i> : i === 4 ? <i className="today" /> : <i className="todo" />}
                  </div>
                ))}
              </div>
            </section>

            <section className="pm-card pm-pad-s pm-events-card">
              <div className="pm-rail-head">
                <h3><img src="/pm-preview/ico-cal.png" alt="" className="pm-only-light pm-rail-art" /><img src="/pm-preview/ico-cal-dark.png" alt="" className="pm-only-dark pm-rail-art" /> Upcoming Events</h3>
                <a className="pm-small">View All <ArrowRight className="h-4 w-4" strokeWidth={2.4} /></a>
              </div>
              <ul className="pm-events">
                {events.map(([Icon, t, d]) => (
                  <li key={t}>
                    <span className="pm-event-icon"><Icon strokeWidth={2} /></span>
                    <div><b>{t}</b><span>{d}</span></div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="pm-labs">
              <img src="/pm-preview/labs-light.png" alt="" className="pm-only-light pm-labs-img" />
              <img src="/pm-preview/labs-dark.png" alt="" className="pm-only-dark pm-labs-img-dark" />
              <svg viewBox="0 0 300 120" preserveAspectRatio="none" className="pm-labs-deco" aria-hidden>
                <g className="pm-labs-waves">
                  <path d="M0 120 C 80 95, 150 70, 300 40 L300 120Z" fill="rgba(30,160,100,.35)" />
                  <path d="M0 120 C 100 100, 190 80, 300 62 L300 120Z" fill="rgba(10,120,70,.55)" />
                  {Array.from({ length: 14 }).map((_, i) => (
                    <path key={i} d={`M${-20 + i * 6} 120 C ${90 + i * 4} ${100 - i * 2}, ${180 + i * 3} ${78 - i * 2}, 300 ${48 + i * 2}`} stroke="rgba(190,240,200,.18)" strokeWidth=".8" fill="none" />
                  ))}
                  <path d="M60 120 C 150 92, 220 70, 300 52" stroke="rgba(255,225,140,.6)" strokeWidth="1.4" fill="none" />
                </g>
                <g className="pm-labs-peaks">
                  <defs><linearGradient id="pmPurp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6b8ff" /><stop offset=".5" stopColor="#9b4dff" /><stop offset="1" stopColor="#3a137a" /></linearGradient></defs>
                  <path d="M110 120 L190 78 L215 92 L262 46 L300 70 L300 120Z" fill="url(#pmPurp)" opacity=".85" />
                  <path d="M150 120 L215 92 L262 46 L280 120Z" fill="#5d22b8" opacity=".55" />
                  <path d="M110 120 L190 78 L215 92 L262 46 L300 70" stroke="#f0d2ff" strokeWidth="1.3" fill="none" />
                </g>
              </svg>
              <div className="pm-labs-head">
                <span className="pm-only-light"><img src="/pm-preview/rocket-light.png" alt="" className="pm-labs-rocket" /></span>
                <img src="/pm-preview/rocket-dark.png" alt="" className="pm-only-dark pm-labs-rocket" />
                <span>XYZ Labs · <em>Early Access</em></span>
              </div>
              <p>Be the first to try our upcoming products and features.</p>
              <a className="pm-labs-btn">Explore Roadmap <ArrowRight className="h-[1.375rem] w-[1.375rem]" strokeWidth={2.6} /></a>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

