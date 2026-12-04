"use client";

/* eslint-disable @next/next/no-img-element -- decorative art is pre-sized WebP in /public/premium; next/image would add Vercel transfer for no gain (cost-check trap 3). */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Home,
  GraduationCap,
  Users,
  Radio,
  ChartNoAxesColumnIncreasing,
  Gem,
  Gift,
  FlaskConical,
  MessageSquare,
  Search,
  Bell,
  CalendarDays,
  ChevronDown,
  Settings,
  Crown,
  Check,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  CornerDownLeft,
  CandlestickChart,
  NotebookPen,
  Trophy,
} from "lucide-react";
import { useHydrated } from "@shared/hooks/useClientFlag";
import type { PremiumShellData } from "../lib/overview";
import { SECTIONS, sectionHref, type PremiumSection } from "../lib/sections";
import { usePremiumPrefs, setPremiumPrefs } from "../lib/prefs";
import { buildNotices, type PremiumNotice } from "../lib/notifications";
import { Icon3D } from "./Icon3D";
import { InstallMenuItem } from "./InstallApp";

const NAV_ICON: Record<string, React.ElementType> = {
  academy: GraduationCap,
  community: Users,
  live: Radio,
  research: ChartNoAxesColumnIncreasing,
  airdrops: Gem,
  rewards: Gift,
  labs: FlaskConical,
  feedback: MessageSquare,
  members: Users,
  market: CandlestickChart,
  journal: NotebookPen,
  competition: Trophy,
};

export function Avatar({
  name,
  image,
  className = "",
}: {
  name: string;
  image: string | null;
  className?: string;
}) {
  return (
    <span className={`pm-avatar ${className}`}>
      {image ? (
        <img src={image} alt="" />
      ) : (
        <b>{name.slice(0, 1).toUpperCase()}</b>
      )}
    </span>
  );
}

function useIsDark() {
  const hydrated = useHydrated();
  const [, setFlip] = useState(0);
  const dark = hydrated
    ? document.documentElement.classList.contains("dark")
    : true;
  const toggle = useCallback(() => {
    const next = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* storage blocked: the class still flips for this visit */
    }
    setFlip((n) => n + 1);
  }, []);
  return { dark, toggle };
}

/**
 * The current minute, as a store: 0 on the server and through hydration, the
 * real time after, refreshed once a minute so "starts in" and "live now"
 * notices stay current without a re-render on every tick.
 */
const minute = () => Math.floor(Date.now() / 60_000) * 60_000;
function subscribeMinute(cb: () => void) {
  const id = setInterval(cb, 60_000);
  return () => clearInterval(id);
}
function useMinuteClock(): number {
  return useSyncExternalStore(subscribeMinute, minute, () => 0);
}

/** Close a popover on outside click and Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

// ── Sidebar ────────────────────────────────────────────────────────────────
function Sidebar({
  data,
  open,
  onClose,
  pathname,
}: {
  data: PremiumShellData;
  open: boolean;
  onClose: () => void;
  pathname: string;
}) {
  const [academyOpen, setAcademyOpen] = useState(false);
  const liveNow = data.sessions.some((s) => s.live);
  const item = (s: PremiumSection) => {
    const Icon = NAV_ICON[s.slug] ?? Home;
    const href = sectionHref(s.slug);
    const active = pathname === href;
    return (
      <div key={s.slug} className="pm-nav-row">
        <Link
          href={href}
          onClick={onClose}
          className={`pm-nav-item${active ? " is-active" : ""}`}
          aria-current={active ? "page" : undefined}
        >
          <Icon className="pm-nav-icon" strokeWidth={1.8} />
          <span className="flex-1">{s.label}</span>
          {s.badge === "live" && liveNow && (
            <span className="pm-nav-dot" title="Live now" />
          )}
          {s.badge === "new" && <span className="pm-nav-new">New</span>}
        </Link>
        {s.slug === "academy" && data.paths.length > 0 && (
          <button
            type="button"
            className={`pm-nav-chev${academyOpen ? " is-open" : ""}`}
            aria-label={
              academyOpen ? "Hide learning paths" : "Show learning paths"
            }
            aria-expanded={academyOpen}
            onClick={() => setAcademyOpen((v) => !v)}
          >
            <ChevronDown strokeWidth={2.2} />
          </button>
        )}
        {s.slug === "academy" && academyOpen && (
          <div className="pm-subnav">
            {data.paths.map((p) => (
              <Link key={p.slug} href={href} onClick={onClose}>
                {p.title}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className={`pm-side${open ? " pm-side-open" : ""}`}
      aria-label="Premium navigation"
    >
      <div className="pm-brand">
        <img src="/logo.png" alt="XYZ Crypto" className="pm-brand-logo" />
        <div className="flex-1">
          <div className="pm-brand-name">XYZ Crypto</div>
          <div className="pm-brand-sub">
            PREMIUM{" "}
            <Crown
              className="h-[1.375rem] w-[1.375rem]"
              fill="currentColor"
              strokeWidth={1.5}
            />
          </div>
        </div>
        <button
          type="button"
          className="pm-drawer-close"
          onClick={onClose}
          aria-label="Close menu"
        >
          <X />
        </button>
      </div>

      <nav className="pm-nav">
        <Link
          href="/premium"
          onClick={onClose}
          className={`pm-nav-item${pathname === "/premium" ? " is-active" : ""}`}
          aria-current={pathname === "/premium" ? "page" : undefined}
        >
          <Home className="pm-nav-icon" strokeWidth={1.8} />
          <span className="flex-1">Overview</span>
        </Link>
        {SECTIONS.map(item)}
      </nav>



      <div className="pm-me">
        <span className="pm-me-avatar">
          <Avatar
            name={data.user.name}
            image={data.user.image}
            className="h-full w-full"
          />
          <i />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="pm-me-name truncate">{data.user.firstName}</div>
          <div className="pm-me-role">
            {data.user.membership === "Premium"
              ? "Premium Member"
              : "Super Admin"}{" "}
            <Crown className="h-4 w-4 text-[#e8b23a]" fill="currentColor" />
          </div>
        </div>
        <Link
          href="/premium/settings"
          onClick={onClose}
          aria-label="Settings"
          className="pm-me-settings"
        >
          <Settings className="h-[1.625rem] w-[1.625rem]" strokeWidth={1.8} />
        </Link>
      </div>
    </aside>
  );
}

// ── Header pieces ─────────────────────────────────────────────────────────
function Greeting({
  firstName,
  title,
}: {
  firstName: string;
  title: string | null;
}) {
  // The reader's hour is a client-only signal: a neutral word through
  // hydration, the time-of-day greeting after (CLAUDE.md, #418).
  const hydrated = useHydrated();
  if (title) {
    return (
      <div className="pm-greet">
        <h1>{title}</h1>
        <p>XYZ Crypto Premium</p>
      </div>
    );
  }
  let word = "Welcome";
  if (hydrated) {
    const h = new Date().getHours();
    word = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  }
  return (
    <div className="pm-greet">
      <h1>
        {word}, <span className="pm-gold-text">{firstName}</span> 👋
      </h1>
      <p>Welcome back to XYZ Crypto Premium.</p>
    </div>
  );
}

function Notifications({ data }: { data: PremiumShellData }) {
  const now = useMinuteClock();
  const prefs = usePremiumPrefs();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  // Time-dependent, so only computed once the client clock is known.
  const notices: PremiumNotice[] = now
    ? buildNotices({ sessions: data.sessions, streak: data.streak, prefs, now })
    : [];
  const unseen = notices.filter((n) => !prefs.seen.includes(n.id));
  const toggle = () => {
    setOpen((v) => !v);
    if (!open && unseen.length)
      setPremiumPrefs((p) => ({
        seen: [...p.seen, ...unseen.map((n) => n.id)],
      }));
  };
  return (
    <div className="pm-pop-wrap" ref={ref}>
      <button
        type="button"
        className="pm-icon-btn"
        onClick={toggle}
        aria-label={`Notifications${unseen.length ? ` (${unseen.length} new)` : ""}`}
        aria-expanded={open}
      >
        <Bell strokeWidth={1.9} />
        {unseen.length > 0 && <i />}
      </button>
      {open && (
        <div
          className="pm-pop pm-notices"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="pm-pop-head">Notifications</div>
          {notices.length === 0 ? (
            <p className="pm-pop-empty">You are all caught up.</p>
          ) : (
            <ul>
              {notices.map((n) => (
                <li key={n.id}>
                  <Link href={n.href} onClick={close}>
                    <Icon3D
                      kind={
                        n.kind === "streak"
                          ? "flame"
                          : n.kind === "reminder"
                            ? "calendar"
                            : "live"
                      }
                      tone={
                        n.kind === "streak"
                          ? "fire"
                          : n.kind === "reminder"
                            ? "green"
                            : "gold"
                      }
                      className="pm-pop-icon"
                    />
                    <span>
                      <b>{n.title}</b>
                      <small>{n.body}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/premium/settings#notifications"
            onClick={close}
            className="pm-pop-foot"
          >
            Notification settings
          </Link>
        </div>
      )}
    </div>
  );
}

function AccountMenu({ data }: { data: PremiumShellData }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const { dark, toggle } = useIsDark();
  return (
    <div className="pm-pop-wrap" ref={ref}>
      <button
        type="button"
        className="pm-top-account"
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        aria-expanded={open}
      >
        <span className="pm-top-me">
          <Avatar
            name={data.user.name}
            image={data.user.image}
            className="h-full w-full"
          />
        </span>
        <ChevronDown className="pm-top-chev" strokeWidth={2.4} />
      </button>
      {open && (
        <div className="pm-pop pm-menu" role="menu">
          <div className="pm-menu-who">
            <Avatar
              name={data.user.name}
              image={data.user.image}
              className="pm-menu-avatar"
            />
            <span>
              <b>{data.user.name}</b>
              <small>
                {data.user.membership === "Premium"
                  ? "Premium Member"
                  : "Super Admin"}
              </small>
            </span>
          </div>
          <Link href="/premium/settings" role="menuitem" onClick={close}>
            <Settings /> Settings
          </Link>
          <button type="button" role="menuitem" onClick={toggle}>
            {dark ? <Sun /> : <Moon />} {dark ? "Light theme" : "Dark theme"}
          </button>
          <InstallMenuItem onDone={close} />
          <button
            type="button"
            role="menuitem"
            onClick={() => signOut({ callbackUrl: "/" })}
          >
            <LogOut /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

// ── Search (⌘K) ────────────────────────────────────────────────────────────
type SearchItem = {
  label: string;
  hint: string;
  href: string;
  icon: React.ReactNode;
};

function SearchDialog({
  data,
  open,
  onClose,
}: {
  data: PremiumShellData;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const items = useMemo<SearchItem[]>(() => {
    const all: SearchItem[] = [
      {
        label: "Overview",
        hint: "Dashboard",
        href: "/premium",
        icon: <Icon3D kind="home" tone="gold" className="pm-search-icon" />,
      },
      ...SECTIONS.map((s) => ({
        label: s.label,
        hint: s.title,
        href: sectionHref(s.slug),
        icon: <Icon3D kind={s.icon} tone={s.tone} className="pm-search-icon" />,
      })),
      ...data.paths.map((p) => ({
        label: p.title,
        hint: "Learning path",
        href: "/premium/academy",
        icon: <Icon3D kind="paths" tone="amber" className="pm-search-icon" />,
      })),
      ...data.sessions.map((s) => ({
        label: s.title,
        hint: s.live ? "Live now" : s.when,
        href: "/premium/live",
        icon: <Icon3D kind="live" tone="fire" className="pm-search-icon" />,
      })),
      {
        label: "Settings",
        hint: "Profile, theme, notifications",
        href: "/premium/settings",
        icon: (
          <Icon3D kind="settings" tone="slate" className="pm-search-icon" />
        ),
      },
    ];
    const t = q.trim().toLowerCase();
    return t
      ? all.filter((i) => `${i.label} ${i.hint}`.toLowerCase().includes(t))
      : all;
  }, [q, data]);

  if (!open) return null;
  const go = (i: SearchItem | undefined) => {
    if (!i) return;
    onClose();
    router.push(i.href);
  };
  return (
    <div
      className="pm-search-layer"
      role="dialog"
      aria-modal="true"
      aria-label="Search Premium"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="pm-search-box">
        <div className="pm-search-input">
          <Search strokeWidth={2.2} />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(items.length - 1, a + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === "Enter") {
                go(items[active]);
              } else if (e.key === "Escape") {
                onClose();
              }
            }}
            placeholder="Search Premium: sections, paths, sessions…"
            aria-label="Search Premium"
          />
          <kbd>Esc</kbd>
        </div>
        <ul className="pm-search-list">
          {items.length === 0 && (
            <li className="pm-search-none">Nothing matches “{q}”.</li>
          )}
          {items.map((i, n) => (
            <li key={`${i.href}:${i.label}`}>
              <button
                type="button"
                className={n === active ? "is-active" : ""}
                onMouseEnter={() => setActive(n)}
                onClick={() => go(i)}
              >
                {i.icon}
                <span>
                  <b>{i.label}</b>
                  <small>{i.hint}</small>
                </span>
                {n === active && <CornerDownLeft className="pm-search-enter" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ── Shell ──────────────────────────────────────────────────────────────────
export function PremiumShell({
  data,
  children,
}: {
  data: PremiumShellData;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/premium";
  const prefs = usePremiumPrefs();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const overview = pathname === "/premium";
  const section = SECTIONS.find((s) => pathname === sectionHref(s.slug));
  const title = overview
    ? null
    : pathname.startsWith("/premium/settings")
      ? "Settings"
      : (section?.label ?? "Premium");

  // Premium's own ⌘K / Ctrl+K and "/" (the site palette stands down on /premium).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        /^(input|textarea|select)$/i.test(el?.tagName || "") ||
        !!el?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        setSearch(true);
      }
    };
    const onOpen = () => setSearch(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pm:search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pm:search", onOpen);
    };
  }, []);

  return (
    <div
      className="pm-root pm-page pm-dash"
      data-motion={prefs.motion}
    >
      <Sidebar
        data={data}
        open={menu}
        onClose={() => setMenu(false)}
        pathname={pathname}
      />
      {menu && (
        <button
          type="button"
          className="pm-scrim"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}

      <div className="pm-main">
        <header className="pm-top">
          <button
            type="button"
            className="pm-menu-btn"
            onClick={() => setMenu(true)}
            aria-label="Open menu"
          >
            <Menu />
          </button>
          <Greeting firstName={data.user.firstName} title={title} />
          <button
            type="button"
            className="pm-search"
            onClick={() => setSearch(true)}
          >
            <Search className="h-6 w-6" strokeWidth={2.2} />
            <span>Search lessons, discussions, projects, traders...</span>
            <kbd>⌘ K</kbd>
          </button>
          <Link
            href="/premium/academy"
            className="pm-chip"
            title="Learning streak"
          >
            <Icon3D
              kind="flame"
              tone="fire"
              anim="flicker"
              className="pm-chip-icon"
            />{" "}
            {data.streak.days} {data.streak.days === 1 ? "Day" : "Days"}
          </Link>
          <Notifications data={data} />
          <Link
            href="/premium/live"
            className="pm-icon-btn"
            aria-label="Live schedule"
          >
            <CalendarDays strokeWidth={1.9} />
          </Link>
          <AccountMenu data={data} />
        </header>
        {children}
      </div>

      {/* Phones: an app-style tab bar (the installed Premium app feels native). */}
      <nav className="pm-tabbar" aria-label="Premium">
        {[
          { href: "/premium", label: "Home", Icon: Home },
          { href: "/premium/academy", label: "Academy", Icon: GraduationCap },
          { href: "/premium/live", label: "Live", Icon: Radio },
          { href: "/premium/research", label: "Research", Icon: ChartNoAxesColumnIncreasing },
        ].map(({ href, label, Icon }) => (
          <Link key={href} href={href} className={pathname === href ? "is-active" : ""} aria-current={pathname === href ? "page" : undefined}>
            <Icon strokeWidth={1.9} />
            <span>{label}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setMenu(true)}>
          <Menu strokeWidth={1.9} />
          <span>More</span>
        </button>
      </nav>

      <SearchDialog
        data={data}
        open={search}
        onClose={() => setSearch(false)}
      />
    </div>
  );
}
