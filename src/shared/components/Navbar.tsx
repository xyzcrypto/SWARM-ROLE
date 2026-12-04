"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { useSession, signOut } from "next-auth/react";
import { Menu, X, LayoutDashboard, User, Settings, LogOut, ChevronDown, Search, MessageCircle, NotebookPen, SlidersHorizontal, Crown } from "lucide-react";
import { openCustomize } from "@shared/utils/site-prefs";
import { navLinks, railLinks, moreLinks } from "@/lib/site";
import { XYZ_CMDK_EVENT } from "@/lib/command-search";
import { XYZ_AI_OPEN_EVENT } from "@modules/ai/lib/events";
import { RobotIcon } from "@/components/RobotIcon";
import { cn, maskEmail } from "@/lib/utils";
import { Avatar } from "@/components/Avatar";
import { ActionLink } from "@/components/ActionLink";
import { MagneticButton } from "@/components/MagneticButton";
import { isStaff } from "@/lib/permissions";
import { NavActivity } from "@/components/NavActivity";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DailyCheckIn } from "@/components/DailyCheckIn";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
  const { data: session } = useSession();
  const user = session?.user as any;
  // Show the Dashboard link to any staff member - Super Admin OR anyone granted
  // at least one capability - not just role === "ADMIN".
  const canSeeDashboard = isStaff(user);
  const isPremium = user?.membership === "Premium";
  // /premium is in no public menu: it is shared by direct link (the waitlist).
  // Members, and Super Admins who run it, get this button instead.
  const canOpenPremium = isPremium || Boolean(user?.isSuperAdmin);
  const username = user?.username as string | undefined;
  const masked = maskEmail(session?.user?.email);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  // Robust sign-out: clear the session via the API (no server redirect that
  // depends on NEXTAUTH_URL), then hard-navigate home so the UI always updates.
  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut({ redirect: false });
    } finally {
      window.location.href = "/";
    }
  }

  // "Scrolled past the top?" without a scroll listener. Reading
  // `window.scrollY` inside a scroll handler forces a synchronous layout on
  // every scroll event whenever the page has pending DOM changes; profiled on
  // /news that handler was ~600 ms of main-thread time in 6 s of scrolling, on
  // every page since the Navbar is everywhere. A 1px sentinel 12px down the
  // document and an IntersectionObserver give the same answer off the scroll
  // path.
  useEffect(() => {
    const probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;top:12px;left:0;width:1px;height:1px;pointer-events:none;visibility:hidden";
    document.body.appendChild(probe);
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    io.observe(probe);
    return () => {
      io.disconnect();
      probe.remove();
    };
  }, []);

  // Flag the open mobile drawer on <html> so the floating XYZ AI launcher can
  // get out of the way in CSS. It is `fixed` at z-[60] - above this menu - so
  // while the drawer was open it sat on top of the check-in row. A DOM flag
  // rather than shared state because the launcher is a sibling widget mounted
  // by the layout, with no component relationship to the navbar.
  useEffect(() => {
    const el = document.documentElement;
    if (open) el.setAttribute("data-nav-open", "");
    else el.removeAttribute("data-nav-open");
    return () => el.removeAttribute("data-nav-open");
  }, [open]);

  // Same outside-click / Escape contract as the account dropdown below. Kept as
  // its own effect rather than a shared one so neither menu can close the other.
  useEffect(() => {
    if (!more) return;
    const onClick = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMore(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [more]);

  // Close the account dropdown on outside click / Escape.
  useEffect(() => {
    if (!menu) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  // Always resolve to a real profile: /u/<handle> when known, else /profile
  // (a server route that mints a handle and redirects). Never Settings.
  const profileHref = username ? `/u/${username}` : "/profile";

  /**
   * Closing the drawer is all this does now.
   *
   * It used to also scroll to the top when you tapped the route you were
   * already on - because a same-route navigation does not reset scroll in Next,
   * so "Home" from halfway down the page left you where you were. That fix was
   * correct but it lived here, on this one link list, and the desktop rail, the
   * footer and the logo never got it. Measured while parked at the bottom of
   * the homepage: the drawer's Home went 13237px -> 0, while the footer's and
   * the rail's did not move at all.
   *
   * It is handled once at the document now (`SameRouteTopScroll`, mounted in
   * app/layout.tsx), so every link gets it including ones added later.
   */
  const closeMenu = () => setOpen(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <nav
        className={cn(
          "mx-auto flex h-14 max-w-[75rem] items-center justify-between rounded-2xl px-3 transition-all duration-300 sm:px-4 xl:max-w-[82.5rem] 2xl:max-w-[92.5rem]",
          scrolled
            ? // backdrop-blur-lg (not -xl) - the bar is fixed/sticky, so a full 24px
              // blur repaints on every scroll frame, site-wide, on every page. 16px
              // still reads as glassy at a fraction of the compositing cost. Mobile
              // gets a further reduction to 8px via .nav-shell in globals.css.
              "nav-shell border border-line bg-ink-900/80 shadow-elevate ring-1 ring-gold-500/10 backdrop-blur-lg"
            : "border border-transparent"
        )}
      >
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          {/* The coin carries its own gold rim, so no ring and no rounded clip -
              both fought the artwork. object-contain keeps it whole. */}
          <span className="relative inline-flex h-9 w-9 transition-transform group-hover:scale-105 group-active:scale-105">
            <Image src="/logo.png" alt="XYZ Crypto" fill className="object-contain" sizes="36px" />
          </span>
          {/* Signed in, the bar also carries three activity buttons, and on a
              phone narrower than 360px (iPhone SE 1st gen, small Androids) the
              row needed ~350px against 272: the Menu button was pushed past the
              screen edge and could not be tapped at all (measured 2026-11-28,
              31px off-screen at 320). The coin stays; the words step aside
              there, still read out to screen readers. */}
          <span className={cn("whitespace-nowrap font-display text-[0.9375rem] font-semibold tracking-tight", session && "max-[359px]:sr-only")}>
            <span className="text-gold-gradient">XYZ</span>{" "}
            <span className="text-zinc-100">Crypto</span>
          </span>
        </Link>

        {/* The desktop rail switches at `xl` (1280), and this is the SECOND
            time it has moved up for the same reason.

            It was `md` (768) while needing 1025px, so an iPad in portrait
            overflowed by 257px. Moving it to `lg` fixed that, and the per-link
            padding was then held back to `xl:` because at exactly 1024 (iPad
            landscape) the rail still needed 1089px - eight links x 8px was what
            bought those 65px back.

            Adding a ninth link (Points) spent them again: measured at 1024,
            the rail needed 1071px against 998px available, hanging 60px past
            the viewport. There was no padding left to trim - the previous fix
            had already taken it.

            So the rail now appears only from 1280 up, where nine links fit
            without being cramped, and 1024-1279 uses the mobile menu, which
            already carries every link. Nothing is hidden from anyone; the
            threshold for "wide enough for a rail" just moved with the rail's
            contents. If a TENTH link is ever added, measure again - this
            comment is the record of what happens when nobody does. */}
        <div className="hidden items-center gap-0.5 xl:flex">
          {railLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              prefetch={false}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={cn(
                // Padding steps up with the width: eight rail links (Academy and
                // Creators joined) must fit at 1280 with a signed-in header.
                // Measured slack is pinned in nav-rail-width.test.ts.
                "group relative whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium transition-colors min-[1366px]:px-2.5 2xl:px-3",
                isActive(l.href) ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-100"
              )}
            >
              {l.label}
              <span
                className={cn(
                  "absolute inset-x-2 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent transition-transform duration-300 min-[1366px]:inset-x-2.5 2xl:inset-x-3",
                  isActive(l.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100 group-active:scale-x-100"
                )}
              />
            </Link>
          ))}
          {/* Secondary destinations. They are still in `navLinks`, so the footer
              and the mobile drawer render them exactly as before - this only
              changes how the desktop rail presents them. */}
          {moreLinks.length > 0 && (
            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMore((v) => !v)}
                aria-expanded={more}
                aria-haspopup="menu"
                className={cn(
                  "group relative inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium transition-colors min-[1366px]:px-2.5 2xl:px-3",
                  moreLinks.some((l) => isActive(l.href)) || more
                    ? "text-zinc-50"
                    : "text-zinc-400 hover:text-zinc-100"
                )}
              >
                More
                <ChevronDown
                  className={cn("h-3.5 w-3.5 transition-transform", more && "rotate-180")}
                  strokeWidth={1.7}
                />
                <span
                  className={cn(
                    "absolute inset-x-3.5 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent transition-transform duration-300",
                    moreLinks.some((l) => isActive(l.href)) ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </button>
              {more && (
                <div
                  role="menu"
                  className="absolute left-0 top-11 z-50 w-44 overflow-hidden rounded-xl border border-line bg-ink-900/95 py-1 shadow-elevate backdrop-blur-xl"
                >
                  {moreLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      prefetch={false}
                      role="menuitem"
                      onClick={() => setMore(false)}
                      aria-current={isActive(l.href) ? "page" : undefined}
                      className={cn(
                        "block px-3.5 py-2.5 text-sm font-medium transition-colors",
                        isActive(l.href)
                          ? "bg-white/5 text-gold-200"
                          : "text-zinc-300 hover:bg-white/5 hover:text-zinc-100"
                      )}
                    >
                      {l.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Dedicated XYZ AI launcher - transparent glass, live green pulse, 3D robot. */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(XYZ_AI_OPEN_EVENT))}
            className="ai-nav-btn ml-1 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-mint-500/50 bg-transparent px-3 py-1.5 text-sm font-semibold text-mint-700 transition-transform dark:border-mint-400/40 dark:text-mint-100"
          >
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <RobotIcon className="ai-bot h-5 w-5" />
              XYZ AI
            </span>
          </button>
        </div>

        {/* Single mounted instance, shared between the desktop and mobile
            layouts below via flex order - Tailwind's hidden/lg:hidden only
            toggles CSS display, so two separate <NavActivity /> elements (one
            per breakpoint wrapper) used to double-mount it, doubling its
            60s-interval polling + realtime subscription at every viewport size. */}
        {session && <NavActivity />}

        <div className="hidden items-center gap-2 xl:flex">
          <button
            onClick={() => window.dispatchEvent(new Event(XYZ_CMDK_EVENT))}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white/5 text-zinc-400 transition-colors hover:border-gold-500/30 hover:text-zinc-200"
            aria-label="Search (⌘K)"
            title="Search - ⌘K"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={openCustomize}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white/5 text-zinc-400 transition-colors hover:border-gold-500/30 hover:text-zinc-200"
            aria-label="Customize website"
            title="Customize website"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          {canOpenPremium && (
            <Link
              href="/premium"
              prefetch={false}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-gradient-to-b from-gold-200 to-gold-400 px-3.5 text-sm font-semibold text-[#1c1305] shadow-gold-sm transition-transform hover:-translate-y-px"
            >
              <Crown className="h-4 w-4" fill="currentColor" strokeWidth={1.5} />
              Premium
            </Link>
          )}
          <ThemeToggle />
          {session ? (
            <div className="relative" ref={menuRef}>
              {/* Account button - avatar + membership, opens a dropdown */}
              <motion.button
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                onClick={() => setMenu((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-line bg-white/5 py-1.5 pl-1.5 pr-2.5 transition-colors hover:border-gold-500/30 hover:bg-white/[0.07]"
              >
                {/* Avatar with a gentle gold ring pulse (active presence cue). */}
                <span className="relative inline-flex">
                  <span className="pointer-events-none absolute -inset-0.5 rounded-full ring-1 ring-gold-500/40 [animation:ping-soft_3s_ease-in-out_infinite]" />
                  <Avatar name={session.user?.name} image={session.user?.image} email={session.user?.email} size="sm" premium={isPremium} />
                </span>
                {/* Email + plan only from 2xl: below that the rail needs the room
                    (the avatar's ring already shows Premium, and the dropdown
                    shows the account). */}
                <span className="hidden flex-col items-start leading-tight 2xl:flex">
                  <span className="mono text-[0.75rem] text-zinc-200">{masked}</span>
                  <span className={cn("text-[0.625rem] font-semibold uppercase tracking-wide", isPremium ? "text-gold-300" : "text-zinc-500")}>
                    {isPremium ? "Premium" : "Free"}
                  </span>
                </span>
                <ChevronDown className={cn("h-3.5 w-3.5 text-zinc-500 transition-transform", menu && "rotate-180")} />
              </motion.button>

              <AnimatePresence>
                {menu && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-line bg-ink-900/95 p-1.5 shadow-elevate backdrop-blur-xl"
                  >
                    <MenuItem href={profileHref} icon={<User className="h-4 w-4" />} onClick={() => setMenu(false)}>
                      Profile
                    </MenuItem>
                    <MenuItem href="/messages" icon={<MessageCircle className="h-4 w-4" />} onClick={() => setMenu(false)}>
                      Messages
                    </MenuItem>
                    <MenuItem href="/journal" icon={<NotebookPen className="h-4 w-4" />} onClick={() => setMenu(false)}>
                      Journal
                    </MenuItem>
                    <MenuItem href="/settings" icon={<Settings className="h-4 w-4" />} onClick={() => setMenu(false)}>
                      Settings
                    </MenuItem>
                    {canSeeDashboard && (
                      <MenuItem href="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />} onClick={() => setMenu(false)}>
                        Dashboard
                      </MenuItem>
                    )}
                    <DailyCheckIn />
                    <div className="my-1 h-px bg-white/5" />
                    <button
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/5 hover:text-zinc-100 disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" />
                      {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                prefetch={false}
                className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:text-zinc-100"
              >
                Log in
              </Link>
              <MagneticButton>
                <ActionLink href="/signup" className="btn-primary !px-4 !py-2 text-[0.8125rem]">
                  Get Started
                </ActionLink>
              </MagneticButton>
            </>
          )}
        </div>

        <div className="flex items-center xl:hidden">
          <button
            onClick={() => window.dispatchEvent(new Event(XYZ_CMDK_EVENT))}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-zinc-300"
            aria-label="Search"
          >
            <Search className="h-5 w-5" />
          </button>
          <button
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-zinc-300"
            aria-label="Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open && (
        // The drawer has to end ABOVE the fixed bottom nav, not behind it.
        // `100dvh - 6rem` only reserved room for the header, so the last rows -
        // the check-in line and Sign out - sat underneath the bar and could not
        // be reached at all. The bar is 3.5rem plus the safe-area inset (see
        // BottomNav), so both come off the height, and the same amount is added
        // back as padding so the final row can still scroll clear of it.
        <div
          className="mx-auto mt-2 max-h-[calc(100dvh-6rem-3.5rem-env(safe-area-inset-bottom))] max-w-container overflow-y-auto overscroll-contain rounded-2xl border border-line bg-ink-900/95 p-3 backdrop-blur-xl lg:max-h-[calc(100dvh-6rem)] xl:hidden"
          style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
        >
          <div className="flex flex-col gap-0.5">
            {canOpenPremium && (
              <Link
                href="/premium"
                prefetch={false}
                onClick={closeMenu}
                className="mb-1 flex items-center gap-2 rounded-lg bg-gradient-to-b from-gold-200 to-gold-400 px-3 py-2.5 text-sm font-semibold text-[#1c1305]"
              >
                <Crown className="h-4 w-4" fill="currentColor" strokeWidth={1.5} />
                Open Premium
              </Link>
            )}
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                prefetch={false}
                onClick={closeMenu}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(l.href)
                    ? "bg-white/5 text-gold-200"
                    : "text-zinc-300 hover:bg-white/5 hover:text-zinc-100"
                )}
              >
                {l.label}
              </Link>
            ))}
            {/* Dedicated XYZ AI launcher (mobile) - transparent glass, live green pulse, 3D robot. */}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(new Event(XYZ_AI_OPEN_EVENT));
              }}
              className="ai-nav-btn mt-0.5 inline-flex items-center gap-2 rounded-lg border border-mint-500/50 bg-transparent px-3 py-2.5 text-sm font-semibold text-mint-700 dark:border-mint-400/40 dark:text-mint-100"
            >
              <span className="relative z-10 inline-flex items-center gap-2">
                <RobotIcon className="ai-bot h-5 w-5" />
                XYZ AI
              </span>
            </button>
            <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
              <div className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
                <span className="text-sm font-medium text-zinc-300">Theme</span>
                <ThemeToggle />
              </div>
              <button
                type="button"
                onClick={() => { setOpen(false); openCustomize(); }}
                className="flex items-center gap-2.5 rounded-lg bg-gold-500/10 px-3 py-2.5 text-left text-sm font-semibold text-gold-100 ring-1 ring-gold-500/25"
              >
                <SlidersHorizontal className="h-4 w-4 text-gold-300" />
                Customize website
                <span className="ml-auto text-[0.6875rem] font-normal text-zinc-500">animations, text, haptics…</span>
              </button>
              {session ? (
                <>
                  <div className="flex items-center gap-2.5 rounded-lg bg-white/5 px-3 py-2">
                    <Avatar name={session.user?.name} image={session.user?.image} email={session.user?.email} size="sm" premium={isPremium} />
                    <span className="flex flex-col leading-tight">
                      <span className="mono text-[0.75rem] text-zinc-200">{masked}</span>
                      <span className={cn("text-[0.625rem] font-semibold uppercase tracking-wide", isPremium ? "text-gold-300" : "text-zinc-500")}>
                        {isPremium ? "Premium" : "Free"}
                      </span>
                    </span>
                  </div>
                  <Link href={profileHref} prefetch={false} onClick={() => setOpen(false)} className="btn-ghost">
                    Profile
                  </Link>
                  <Link href="/messages" prefetch={false} onClick={() => setOpen(false)} className="btn-ghost">
                    Messages
                  </Link>
                  <Link href="/journal" prefetch={false} onClick={() => setOpen(false)} className="btn-ghost">
                    Journal
                  </Link>
                  <Link href="/settings" prefetch={false} onClick={() => setOpen(false)} className="btn-ghost">
                    Settings
                  </Link>
                  {canSeeDashboard && (
                    <Link href="/dashboard" prefetch={false} onClick={() => setOpen(false)} className="btn-ghost">
                      Dashboard
                    </Link>
                  )}
                  <DailyCheckIn variant="mobile" />
                  <button onClick={handleSignOut} disabled={signingOut} className="btn-ghost disabled:opacity-60">
                    {signingOut ? "Signing out…" : "Sign out"}
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" prefetch={false} onClick={() => setOpen(false)} className="btn-ghost">
                    Log in
                  </Link>
                  <ActionLink href="/signup" onClick={() => setOpen(false)} className="btn-primary">
                    Get Started
                  </ActionLink>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function MenuItem({
  href,
  icon,
  children,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/5 hover:text-gold-100"
    >
      {icon}
      {children}
    </Link>
  );
}
