import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { weekDays, weekDots, pickContinue, formatIst, dateTile, canOpenPremium } from "@modules/premium/lib/overview-shared";
import { SECTIONS, sectionBySlug } from "@modules/premium/lib/sections";
import { buildNotices } from "@modules/premium/lib/notifications";
import { PREMIUM_JOIN_URL, navLinks } from "@shared/utils/site";
import { isBottomHidden } from "@/lib/bottom-nav";

const root = resolve(__dirname, "../../..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");
const walk = (dir: string): string[] =>
  readdirSync(resolve(root, dir)).flatMap((n) => {
    const p = join(dir, n);
    return statSync(resolve(root, p)).isDirectory() ? walk(p) : [p];
  });
// The members-only app. PremiumLock and PremiumBadge also live in the module
// but are PUBLIC-site components (the research paywall, the name badge).
const SITE_PARTS = /PremiumLock|PremiumBadge|WaitlistAdmin|PremiumBannerAdmin|modules\/premium\/index\.ts/;
const premiumFiles = [...walk("src/app/premium"), ...walk("src/modules/premium")].filter((f) => /\.tsx?$/.test(f) && !SITE_PARTS.test(f));

describe("who can open /premium", () => {
  it("Premium members and Super Admins only", () => {
    expect(canOpenPremium({ membership: "Premium" })).toBe(true);
    expect(canOpenPremium({ membership: "Free", isSuperAdmin: true })).toBe(true);
    expect(canOpenPremium({ membership: "Free" })).toBe(false);
    expect(canOpenPremium({ membership: "Free", isSuperAdmin: false })).toBe(false);
    expect(canOpenPremium(null)).toBe(false);
  });

  it("every premium route checks membership on the server before rendering", () => {
    const pages = premiumFiles.filter((f) => /src\/app\/premium\/.*(page|layout)\.tsx$/.test(f));
    expect(pages.length).toBeGreaterThanOrEqual(5); // layout, overview, member layout, [section], settings
    for (const f of pages) {
      const src = read(f);
      expect(src, f).toMatch(/getPremiumMember\(\)/);
      expect(src, f).not.toMatch(/^"use client"/m);
    }
    // Sub-pages are members-only; /premium itself shows non-members the waitlist.
    for (const f of pages.filter((f) => f.includes("(member)"))) expect(read(f), f).toMatch(/notFound\(\)/);
    // The member-only layout sits outside its loading boundary, so the 404 is a
    // real status and not a streamed soft 404.
    expect(read("src/app/premium/(member)/layout.tsx")).toMatch(/if \(!\(await getPremiumMember\(\)\)\) notFound\(\);/);
    const overview = read("src/app/premium/(home)/page.tsx");
    expect(overview).toMatch(/if \(!me\) return <Waitlist \/>/);
    const layout = read("src/app/premium/layout.tsx");
    expect(layout).toMatch(/if \(!me\) return <div className=\{fonts\}>\{children\}<\/div>;/);
    expect(layout.indexOf("if (!me) return")).toBeLessThan(layout.indexOf("getShellData("));
  });

  it("the session is read once per request (React cache), not per caller", () => {
    expect(read("src/modules/premium/lib/overview.ts")).toMatch(/export const getPremiumMember = cache\(/);
  });

  it("metadata: the waitlist title only on /premium, the app manifest only for members", () => {
    const layout = read("src/app/premium/layout.tsx");
    expect(layout).not.toMatch(/export const metadata/);
    expect(layout).toMatch(/if \(!\(await getPremiumMember\(\)\)\) return \{ robots \};/);
    expect(layout).toMatch(/manifest: "\/premium\/manifest\.webmanifest"/);
    expect(read("src/app/premium/(home)/page.tsx")).toMatch(/Join the Premium waitlist/);
    const loading = read("src/app/premium/(member)/loading.tsx");
    expect(loading).toMatch(/<RouteSkeleton \/>/);
    expect(loading).not.toMatch(/pm-|Premium"/);
  });

  it("is kept out of search engines, the sitemap and every public menu", () => {
    expect(read("src/app/premium/layout.tsx")).toMatch(/index:\s*false/);
    expect(read("src/app/sitemap.ts")).not.toMatch(/\/premium/);
    expect(navLinks.some((l) => l.href === "/premium")).toBe(false);
  });

  it("pages are never cached: personal data per request", () => {
    for (const f of premiumFiles.filter((f) => f.endsWith("page.tsx"))) expect(read(f), f).toMatch(/dynamic = "force-dynamic"/);
  });
});

describe("premium is its own app: no site chrome inside it", () => {
  it("does not import site navigation, notifications, search or AI", () => {
    for (const f of premiumFiles) {
      const src = read(f);
      expect(src, f).not.toMatch(/NavActivity|CommandPalette|XYZ_CMDK_EVENT|XyzAi|components\/Navbar|components\/Footer/);
    }
  });

  it("never links out to the public site", () => {
    for (const f of premiumFiles.filter((f) => f.includes("components"))) {
      const hrefs = [...read(f).matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1]);
      for (const h of hrefs) expect(h.startsWith("/premium") || h === "/logo.png", `${f}: ${h}`).toBe(true);
    }
  });

  it("the site's bottom bar, ⌘K palette and AI launcher stand down on /premium", () => {
    expect(isBottomHidden("/premium")).toBe(true);
    expect(isBottomHidden("/premium/settings")).toBe(true);
    expect(read("src/shared/components/CommandPalette.tsx")).toMatch(/pathname\.startsWith\("\/premium"\)\) return;/);
    expect(read("src/modules/ai/components/XyzAiWidget.tsx")).toMatch(/pathname\?\.startsWith\("\/premium"\)/);
  });

  it("every section has a route, a title and planned features; unknown slugs 404", () => {
    expect(new Set(SECTIONS.map((s) => s.slug)).size).toBe(SECTIONS.length);
    for (const s of SECTIONS) {
      expect(s.title.length).toBeGreaterThan(2);
      expect(s.planned.length).toBeGreaterThanOrEqual(2);
      expect(s.blurb).not.toMatch(/—/); // site copy rule: no em dashes
    }
    expect(sectionBySlug("academy")?.label).toBe("Academy");
    expect(sectionBySlug("nope")).toBeUndefined();
    expect(read("src/app/premium/(member)/[section]/page.tsx")).toMatch(/if \(!section\) notFound\(\)/);
  });
});

describe("upgrade links never send a non-member to a 404", () => {
  it("point at the join chat on Telegram", () => {
    expect(PREMIUM_JOIN_URL).toMatch(/^https:\/\/t\.me\//);
    for (const f of [
      "src/modules/ai/components/XyzAiWidget.tsx",
      "src/modules/journal/components/PremiumGate.tsx",
      "src/modules/journal/components/ChallengesPanel.tsx",
      "src/modules/settings/components/SettingsClient.tsx",
      "src/modules/premium/components/PremiumLock.tsx",
      "src/app/about/page.tsx",
    ]) {
      expect(read(f), f).not.toMatch(/href="\/premium"/);
      expect(read(f), f).toMatch(/PREMIUM_JOIN_URL/);
    }
  });
});

describe("a failing data source blanks one card, not the dashboard", () => {
  const src = read("src/modules/premium/lib/overview.ts");
  it("every query is settled on its own", () => {
    const calls = src.match(/settle\(/g)?.length ?? 0;
    expect(calls).toBeGreaterThanOrEqual(11);
    expect(src).toMatch(/failed\.push\(name\)/);
  });
  it("shared data is cached across members", () => {
    expect(src).toMatch(/unstable_cache\([\s\S]*?premium-catalog-v1[\s\S]*?revalidate: 300/);
    expect(src).toMatch(/unstable_cache\([\s\S]*?premium-sessions-v1[\s\S]*?revalidate: 60/);
  });
});

describe("streak week", () => {
  it("Monday-first days of the current UTC week", () => {
    expect(weekDays("2026-12-03")).toEqual(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(weekDays("2026-12-06")[0]).toBe("2026-11-30");
  });
  it("marks done, missed, today and future days", () => {
    expect(weekDots(new Set(["2026-11-30", "2026-12-02"]), "2026-12-03")).toEqual(["done", "missed", "done", "today", "todo", "todo", "todo"]);
    expect(weekDots(new Set(["2026-12-03"]), "2026-12-03")[3]).toBe("done");
  });
});

describe("continue learning", () => {
  const catalog = [
    { slug: "basics", title: "Crypto Basics", modules: [{ id: "a1", slug: "one", title: "One", minutes: 5 }, { id: "a2", slug: "two", title: "Two", minutes: 6 }] },
    { slug: "perps", title: "Perp Trading", modules: [{ id: "b1", slug: "intro", title: "Intro", minutes: 5 }, { id: "b2", slug: "risk", title: "Risk", minutes: 8 }, { id: "b3", slug: "size", title: "Sizing", minutes: 7 }] },
  ];
  it("a new member starts at the first lesson", () => {
    expect(pickContinue(catalog, new Map())).toMatchObject({ categoryTitle: "Crypto Basics", moduleTitle: "One", index: 1, count: 2, percent: 0 });
  });
  it("resumes the path touched most recently", () => {
    expect(pickContinue(catalog, new Map([["a1", 100], ["b1", 500]]))).toMatchObject({ categoryTitle: "Perp Trading", moduleTitle: "Risk", index: 2, percent: 33 });
  });
  it("moves on when a path is finished, null when everything is", () => {
    expect(pickContinue(catalog, new Map([["b1", 1], ["b2", 2], ["b3", 3]]))?.categoryTitle).toBe("Crypto Basics");
    expect(pickContinue(catalog, new Map(["a1", "a2", "b1", "b2", "b3"].map((id, i) => [id, i + 1] as [string, number])))).toBeNull();
  });
});

describe("notifications are built from real data", () => {
  const now = Date.parse("2026-12-04T10:00:00Z");
  const sessions = [
    { id: "s1", title: "Funding Rates", iso: "2026-12-04T14:30:00Z", when: "Dec 04, 8:00 PM IST", live: false },
    { id: "s2", title: "Community Call", iso: "2026-12-09T14:30:00Z", when: "Dec 09, 8:00 PM IST", live: false },
    { id: "s3", title: "AMA", iso: "2026-12-04T09:30:00Z", when: "", live: true },
  ];
  const prefs = { notifyLive: true, notifyStreak: true, reminders: [] as string[] };
  it("live now, sessions within 48h, and reminders; nothing further out", () => {
    const ids = buildNotices({ sessions, streak: { days: 3, learnedToday: true }, prefs, now }).map((n) => n.id);
    expect(ids).toEqual(["soon:s1", "live:s3"]);
    const withReminder = buildNotices({ sessions, streak: { days: 3, learnedToday: true }, prefs: { ...prefs, reminders: ["s2"] }, now });
    expect(withReminder.map((n) => n.id)).toContain("rem:s2");
  });
  it("streak nudge only on days not yet learned, and settings switch each kind off", () => {
    expect(buildNotices({ sessions: [], streak: { days: 3, learnedToday: false }, prefs, now })[0].title).toBe("Keep your 3-day streak");
    expect(buildNotices({ sessions: [], streak: { days: 0, learnedToday: false }, prefs, now })[0].id).toBe("streak:start");
    expect(buildNotices({ sessions, streak: { days: 3, learnedToday: false }, prefs: { ...prefs, notifyLive: false, notifyStreak: false }, now })).toEqual([]);
  });
  it("every notice stays inside /premium", () => {
    for (const n of buildNotices({ sessions, streak: { days: 0, learnedToday: false }, prefs: { ...prefs, reminders: ["s2"] }, now })) expect(n.href.startsWith("/premium")).toBe(true);
  });
});

describe("session dates are pinned to India time", () => {
  it("formats in IST regardless of the server's zone", () => {
    expect(formatIst("2026-12-05T14:30:00.000Z")).toBe("Dec 05, 8:00 PM IST");
    expect(dateTile("2026-12-05T14:30:00.000Z")).toEqual({ month: "DEC", day: "05" });
    expect(dateTile("2026-12-05T20:00:00.000Z").day).toBe("06");
  });
});

describe("only real data, and hydration-safe", () => {
  const ui = premiumFiles.filter((f) => f.includes("components")).map(read).join("\n");
  it("contains none of the reference's sample numbers", () => {
    for (const fake of ["Aarav", "103,420", "2,480", "18 attending", "Lesson 7 of 12", "12 Days", "+320", "$3.52T"]) expect(ui, fake).not.toContain(fake);
  });
  it("the reader's hour and stored preferences are read only after hydration", () => {
    expect(read("src/modules/premium/components/PremiumShell.tsx")).toMatch(/if \(hydrated\)/);
    expect(read("src/modules/premium/lib/prefs.ts")).toMatch(/useSyncExternalStore\(subscribe, load, \(\) => PREF_DEFAULTS\)/);
  });
  it("entrance motion is CSS with a backwards fill, so content never waits on JS to appear", () => {
    const css = read("src/app/premium/premium.css");
    expect(css).toMatch(/\.pm-enter \{[\s\S]*?animation: pm-rise[^;]*backwards/);
    expect(css).toMatch(/\.pm-root\[data-motion="reduced"\]/);
  });
});

// ── Waitlist, member button, installable app ───────────────────────────────
import { waitlistSchema, normaliseTelegram, isWaitlistOpen, daysLeft, WAITLIST_CLOSES_AT, PLANS } from "@modules/premium/lib/waitlist";

describe("waitlist form", () => {
  const ok = { name: "Riya Sharma", email: "Riya@Example.com ", telegram: "@riya_s", country: "", experience: "beginner", interests: ["academy"], source: "", about: "Trading perps for two years, mostly on Hyperliquid. I also research new protocols.", plan: "year", reason: "", website: "" };
  it("accepts a valid entry and normalises email and Telegram", () => {
    const r = waitlistSchema.safeParse(ok);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("riya@example.com");
      expect(r.data.telegram).toBe("riya_s");
    }
    expect(normaliseTelegram("https://t.me/riya_s")).toBe("riya_s");
    expect(normaliseTelegram("  @Riya_S ")).toBe("Riya_S");
  });
  it("rejects missing or bad required fields with a readable message", () => {
    for (const bad of [{ name: "" }, { email: "nope" }, { telegram: "ab" }, { experience: "guru" }, { interests: [] }, { reason: "x".repeat(501) }, { about: "too short" }, { about: "x".repeat(1501) }, { plan: "" }, { plan: "monthly" }]) {
      const r = waitlistSchema.safeParse({ ...ok, ...bad });
      expect(r.success, JSON.stringify(bad)).toBe(false);
      if (!r.success) expect(r.error.issues[0].message.length).toBeGreaterThan(5);
    }
  });
  it("the honeypot must stay empty", () => {
    expect(waitlistSchema.safeParse({ ...ok, website: "http://spam" }).success).toBe(false);
  });
  it("the API is rate limited per IP and per email, and never reveals a repeat", () => {
    const api = read("src/app/api/premium/waitlist/route.ts");
    expect(api).toMatch(/const \{ success \} = await rateLimit\("waitlistIp", ip\);\s*if \(!success\) return/);
    expect(api).toMatch(/rateLimit\("waitlistEmail", d\.email\)/);
    expect(api).toMatch(/premiumWaitlist\.upsert\(\{\s*where: \{ email: d\.email \}/);
    expect(api).toMatch(/if \(d\.website\) return ok/);
  });
  it("only staff with users:manage can read or change it", () => {
    const admin = read("src/app/api/admin/premium-waitlist/route.ts");
    expect(admin.match(/requirePermission\("users:manage"\)/g)?.length).toBe(2);
    expect(admin).toMatch(/"Cache-Control": "private, no-store"/);
    expect(admin).toMatch(/recordAudit\(actor, "waitlist\.status"/);
    expect(read("src/modules/dashboard/components/DashboardClient.tsx")).toMatch(/\{ id: "waitlist", label: "Waitlist", perm: "users:manage" \}/);
  });
});

describe("the site shows Premium only to members", () => {
  it("navbar, mobile drawer and app menu link /premium only for members and Super Admins", () => {
    const nav = read("src/shared/components/Navbar.tsx");
    expect(nav).toMatch(/const canOpenPremium = isPremium \|\| Boolean\(user\?\.isSuperAdmin\);/);
    expect(nav.match(/\{canOpenPremium && \(/g)?.length).toBe(2);
    expect(read("src/shared/components/AppMenu.tsx")).toMatch(/\(user\?\.membership === "Premium" \|\| user\?\.isSuperAdmin\) && row\("\/premium"/);
  });
});

describe("the installable Premium app", () => {
  const manifest = JSON.parse(read("public/premium/manifest.webmanifest"));
  it("is its own app, scoped to /premium only", () => {
    expect(manifest.id).toBe("/premium");
    expect(manifest.scope).toBe("/premium");
    expect(manifest.start_url.startsWith("/premium")).toBe(true);
    expect(manifest.display).toBe("standalone");
    for (const s of manifest.shortcuts ?? []) expect(s.url.startsWith("/premium")).toBe(true);
  });
  it("has the icons a home screen needs, and they exist", () => {
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
    for (const i of manifest.icons) expect(statSync(resolve(root, "public", i.src.replace(/^\//, ""))).size).toBeGreaterThan(1000);
  });
  it("the site's install banner stands down on /premium", () => {
    expect(read("src/modules/notifications/components/PwaSetup.tsx")).toMatch(/if \(window\.location\.pathname\.startsWith\("\/premium"\)\) return;\s*e\.preventDefault\(\)/);
  });
});

describe("this batch: deadline, pricing, and who contacts applicants", () => {
  it("closes at the end of 31 December 2026, India time", () => {
    expect(new Date(WAITLIST_CLOSES_AT).toISOString()).toBe("2026-12-31T18:29:59.000Z");
    expect(isWaitlistOpen(Date.parse("2026-12-31T18:00:00Z"))).toBe(true);
    expect(isWaitlistOpen(Date.parse("2026-12-31T18:30:00Z"))).toBe(false);
    expect(daysLeft(Date.parse("2026-12-30T18:30:00Z"))).toBe(1);
    expect(daysLeft(Date.parse("2027-01-01T00:00:00Z"))).toBe(0);
  });
  it("the server refuses applications after the deadline", () => {
    expect(read("src/app/api/premium/waitlist/route.ts")).toMatch(/if \(!isWaitlistOpen\(Date\.now\(\)\)\) return fail\([^)]*410\)/);
  });
  it("shows the agreed prices", () => {
    expect(PLANS.map((p) => [p.label, p.price])).toEqual([["3 months", "$149"], ["1 year", "$499"], ["Lifetime", "Ask us"]]);
  });
  it("tells applicants that only @AneQueM contacts them, on the page and after sending", () => {
    const ui = read("src/modules/premium/components/WaitlistForm.tsx");
    expect(ui).toMatch(/CONTACT_HANDLE = "AneQueM"/);
    expect(ui).toMatch(/never pay anyone else/);
    expect(ui.match(/<SafetyNote/g)?.length).toBeGreaterThanOrEqual(4);
  });
  it("stores 'about yourself' and the plan, and exports them", () => {
    expect(read("prisma/schema.prisma")).toMatch(/model PremiumWaitlist \{[\s\S]*?about\s+String[\s\S]*?plan\s+String\?/);
    expect(read("src/app/api/admin/premium-waitlist/route.ts")).toMatch(/r\.about/);
  });
});

import { BANNER_SPEC } from "@modules/premium/lib/banner";

describe("hero banner upload (Admin → Premium)", () => {
  it("documents the size to design for", () => {
    expect([BANNER_SPEC.width, BANNER_SPEC.height, BANNER_SPEC.ratio]).toEqual([2400, 600, "4:1"]);
  });
  it("only premium:manage staff can change it, every handler rate limited and audited", () => {
    const api = read("src/app/api/admin/premium-banner/route.ts");
    expect(api.match(/requirePermission\("premium:manage"\)/g)?.length).toBe(3);
    expect(api.match(/if \(!success\) return/g)?.length).toBe(3);
    expect(api).toMatch(/uploadImage\(/); // shared type sniffing, 5 MB cap, metadata stripping
    expect(api).toMatch(/recordAudit\(actor, "premium\.banner\.upload"/);
    expect(api).toMatch(/revalidateTag\(BANNER_TAG/);
  });
  it("members see the uploaded image, otherwise the built-in art", () => {
    const ui = read("src/modules/premium/components/PremiumOverview.tsx");
    expect(ui).toMatch(/banner\.light \?/);
    expect(ui).toMatch(/banner\.dark \?/);
    expect(ui).toMatch(/hero-light\.webp/);
  });
});


describe("member dashboard: useful, real, and member-managed", () => {
  const ui = read("src/modules/premium/components/PremiumOverview.tsx");
  it("no waitlist-era extras for members (promo card, Learning Paths, Quick Access, Labs)", () => {
    expect(ui).not.toMatch(/pm-row-2|pm-labs|Quick Access|Your Learning Paths/);
    expect(read("src/modules/premium/components/PremiumShell.tsx")).not.toMatch(/pm-promo|pm-swoosh/);
  });
  it("the hero is a member briefing, not the waitlist pitch", () => {
    expect(ui).toMatch(/XYZ CRYPTO PREMIUM · MEMBER/);
    expect(ui).toMatch(/pm-hero-facts/);
  });
  it("shows the team's work: research/alpha and the airdrop desk, from the database", () => {
    const src = read("src/modules/premium/lib/overview.ts");
    expect(src).toMatch(/prisma\.post[\s\S]*?published: true, deletedAt: null/);
    expect(src).toMatch(/prisma\.pointsUpdate[\s\S]*?pinned: "desc"/);
    expect(ui).toMatch(/Alpha & Research/);
    expect(ui).toMatch(/Airdrop Desk/);
  });
  it("members manage it themselves: watchlist, which cards show and in what order", () => {
    expect(ui).toMatch(/Customize dashboard/);
    expect(ui).toMatch(/orderedCards\(prefs\.order\)\.filter\(\(id\) => !prefs\.hidden\.includes\(id\)\)/);
    expect(ui).toMatch(/aria-label=\{`Move \$\{cardMeta\(id\)\.label\} up`\}/);
  });
  it("watchlist, cards, order, focus and goals are sanitised", async () => {
    const { WATCHABLE, WATCH_MAX, CARDS, orderedCards, GOALS_MAX } = await import("@modules/premium/lib/prefs");
    expect(WATCH_MAX).toBe(4);
    expect(GOALS_MAX).toBe(8);
    expect(WATCHABLE).toContain("HYPE");
    expect(CARDS.map((c) => c.id)).toEqual(["stats", "focus", "alpha", "desk", "journal", "goals", "learn", "live", "pulse", "streak", "events"]);
    // unknown ids dropped, missing ids appended in default order
    expect(orderedCards(["events", "nope", "alpha"]).slice(0, 3)).toEqual(["events", "alpha", "stats"]);
    expect(orderedCards([]).length).toBe(CARDS.length);
  });
  it("phones get an app-style tab bar", () => {
    expect(read("src/modules/premium/components/PremiumShell.tsx")).toMatch(/className="pm-tabbar"/);
  });
  it("one-shot entrances are never left paused (invisible) by the site's offscreen pauser", () => {
    expect(read("src/app/premium/premium.css")).toMatch(/\.pm-root \.pm-enter,[\s\S]*?animation-play-state: running !important;/);
  });
  it("market data is one shared read of the cached global route, not a poller", () => {
    const hook = read("src/modules/premium/lib/useGlobalMarket.ts");
    expect(hook).toMatch(/inflight \?\?= fetch\("\/api\/markets\/global"\)/);
    expect(hook).not.toMatch(/setInterval/);
  });
});

describe("no XP system on the member dashboard (owner, 2026-12-04)", () => {
  it("no XP, level or XP goal anywhere in the dashboard", () => {
    const ui = read("src/modules/premium/components/PremiumOverview.tsx") + read("src/modules/premium/components/InsightCards.tsx");
    expect(ui).not.toMatch(/Community XP|Level \{|XP earned|Today's Goal|dailyGoal/);
    expect(read("src/modules/premium/lib/overview.ts")).not.toMatch(/levelFor|xp: \{ community/);
  });
});

import { narrativesOf, rankByFocus } from "@modules/premium/lib/narratives";
import { journalSnapshot } from "@modules/premium/lib/overview";

describe("My Focus: narratives matching", () => {
  it("finds the narratives a post is about, on word boundaries", () => {
    expect(narrativesOf({ title: "Don't Use CEX, Use PerpDex", tags: "perp,hyperliquid" })).toContain("perp");
    expect(narrativesOf({ title: "Polymarket odds on the election" })).toContain("prediction");
    expect(narrativesOf({ title: "Agentic trading bots are here" })).toEqual(expect.arrayContaining(["agentic", "trading"]));
    expect(narrativesOf({ title: "Said nothing" })).toEqual([]); // "ai" inside a word does not count
  });
  it("puts posts in the member's focus first, keeping the rest", () => {
    const posts = [{ title: "Bitcoin layer 2s" }, { title: "Polymarket explained" }, { title: "ZK privacy" }];
    expect(rankByFocus(posts, ["privacy"]).map((p) => p.title)).toEqual(["ZK privacy", "Bitcoin layer 2s", "Polymarket explained"]);
    expect(rankByFocus(posts, [])).toBe(posts);
  });
});

describe("Journal snapshot", () => {
  const f = (kind: string, price: number, size: number, fee = 0) => ({ kind, price, size, fee });
  it("realized P&L net of fees, win rate over closed trades, open count", () => {
    const s = journalSnapshot([
      { symbol: "BTC", side: "long", status: "closed", fills: [f("entry", 100, 1, 1), f("exit", 110, 1, 1)] },
      { symbol: "ETH", side: "short", status: "closed", fills: [f("entry", 100, 1), f("exit", 105, 1)] },
      { symbol: "SOL", side: "long", status: "open", fills: [f("entry", 10, 5)] },
      { symbol: "X", side: "long", status: "canceled", fills: [] },
    ]);
    expect(s).toEqual({ trades: 3, open: 1, closed: 2, winRate: 50, pnl: 3, best: { symbol: "BTC", pnl: 8 } });
  });
  it("no closed trades: no win rate, no best trade", () => {
    expect(journalSnapshot([])).toMatchObject({ trades: 0, winRate: null, pnl: 0, best: null });
  });
});
