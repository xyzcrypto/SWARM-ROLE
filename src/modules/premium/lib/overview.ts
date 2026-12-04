import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/api";
import { publicImageUrl } from "@/lib/utils";
import { dayKey } from "@modules/academy/lib/engine";
import { realizedPnl } from "@modules/journal/lib/journal";
import { BANNER_TAG } from "./banner";
import {
  canOpenPremium, pickContinue, weekDays, weekDots, formatIst, dateTile,
  type CatalogLite, type ContinueLesson, type WeekDot,
} from "./overview-shared";

// ── Who is looking ──────────────────────────────────────────────────────────
// React `cache` scopes this to one request, so the layout, the metadata and
// the page share a single session read instead of three.
export const getPremiumMember = cache(async () => {
  const me = await getSessionUser();
  return me && canOpenPremium(me) ? me : null;
});

// ── Shared, member-independent data ────────────────────────────────────────
// The catalog is the same for every member, so it is cached for 5 minutes
// rather than read on every visit. A light select: only what the dashboard
// shows (the Academy's own getCatalog also counts every quiz question).
const getCatalogLite = unstable_cache(
  async (): Promise<CatalogLite> =>
    prisma.academyCategory.findMany({
      where: { published: true },
      orderBy: [{ order: "asc" }, { title: "asc" }],
      select: {
        slug: true,
        title: true,
        modules: { where: { published: true }, orderBy: { order: "asc" }, select: { id: true, slug: true, title: true, minutes: true } },
      },
    }),
  ["premium-catalog-v1"],
  { revalidate: 300 }
);

const SESSION_SELECT = {
  id: true, title: true, scheduledAt: true, status: true, _count: { select: { participants: true } },
} as const;

/** Upcoming and live sessions, shared by every member: cached for 60s. */
const getSessions = unstable_cache(
  async () =>
    prisma.academyLive
      .findMany({
        where: { status: { in: ["scheduled", "live"] }, scheduledAt: { gte: new Date(Date.now() - 3 * 3_600_000) } },
        orderBy: { scheduledAt: "asc" },
        take: 4,
        select: SESSION_SELECT,
      })
      .then((rows) => rows.map((s) => ({ ...s, scheduledAt: s.scheduledAt.toISOString() }))),
  ["premium-sessions-v1"],
  { revalidate: 60 }
);

/** Active hero images (Admin → Premium), shared by every member: cached until an upload or reset. */
const getBanners = unstable_cache(
  async () => {
    const rows = await prisma.premiumBanner.findMany({ where: { active: true }, orderBy: { createdAt: "desc" }, select: { theme: true, imageUrl: true } });
    return { light: rows.find((r) => r.theme === "light")?.imageUrl ?? null, dark: rows.find((r) => r.theme === "dark")?.imageUrl ?? null };
  },
  ["premium-banner-v1"],
  { revalidate: 3600, tags: [BANNER_TAG] }
);

/** The team's latest research and alpha, shared by every member: cached 2 minutes. */
const getResearch = unstable_cache(
  async () =>
    prisma.post
      .findMany({
        where: { published: true, deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 30,
        select: { slug: true, title: true, excerpt: true, category: true, tags: true, premium: true, createdAt: true },
      })
      .then((rows) => rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))),
  ["premium-research-v2"],
  { revalidate: 120 }
);

/** The airdrop / points desk (the same updates as /points), pinned first: cached 2 minutes. */
const getDesk = unstable_cache(
  async () =>
    prisma.pointsUpdate
      .findMany({
        where: { published: true },
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
        take: 4,
        select: { id: true, title: true, body: true, kind: true, program: true, url: true, pinned: true, createdAt: true },
      })
      .then((rows) => rows.map((r) => ({ ...r, body: r.body.slice(0, 220), createdAt: r.createdAt.toISOString() }))),
  ["premium-desk-v1"],
  { revalidate: 120 }
);

export type OverviewSession = {
  id: string;
  title: string;
  iso: string;
  when: string;
  month: string;
  day: string;
  live: boolean;
  attending: number;
};

type SessionRow = Awaited<ReturnType<typeof getSessions>>[number];

function toSession(s: SessionRow): OverviewSession {
  return {
    id: s.id,
    title: s.title,
    iso: s.scheduledAt,
    when: formatIst(s.scheduledAt),
    ...dateTile(s.scheduledAt),
    live: s.status === "live",
    attending: s._count.participants,
  };
}

/** Settle a promise into a value or a fallback, recording which part failed. */
async function settle<T>(p: Promise<T>, fallback: T, name: string, failed: string[]): Promise<T> {
  try {
    return await p;
  } catch (err) {
    failed.push(name);
    console.error(`[premium] ${name} failed`, err);
    return fallback;
  }
}

// ── The shell (sidebar, header, notifications) ────────────────────────────
export type PremiumShellData = {
  user: { name: string; firstName: string; image: string | null; username: string | null; isSuperAdmin: boolean; membership: string };
  streak: { days: number; learnedToday: boolean };
  paths: { title: string; slug: string }[];
  sessions: OverviewSession[];
  /** Hero images uploaded by staff; null means the built-in art. */
  banner: { light: string | null; dark: string | null };
};

export const getShellData = cache(async (userId: string, isSuperAdmin: boolean, membership: string): Promise<PremiumShellData> => {
  const failed: string[] = [];
  const today = dayKey(Date.now());
  const [user, profile, catalog, sessions, banner] = await Promise.all([
    settle(prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true, image: true, username: true } }), null, "user", failed),
    settle(prisma.academyProfile.findUnique({ where: { userId }, select: { streak: true, lastActiveDay: true } }), null, "profile", failed),
    settle(getCatalogLite(), [] as CatalogLite, "catalog", failed),
    settle(getSessions(), [] as SessionRow[], "sessions", failed),
    settle(getBanners(), { light: null, dark: null }, "banner", failed),
  ]);
  const name = user?.name?.trim() || user?.email?.split("@")[0] || "Member";
  return {
    user: {
      name,
      firstName: name.split(/\s+/)[0],
      image: publicImageUrl(user?.image, userId),
      username: user?.username ?? null,
      isSuperAdmin,
      membership,
    },
    streak: { days: profile?.streak ?? 0, learnedToday: profile?.lastActiveDay === today },
    paths: catalog.slice(0, 4).map((c) => ({ title: c.title, slug: c.slug })),
    sessions: sessions.map(toSession),
    banner,
  };
});

// ── The Overview ────────────────────────────────────────────────────────────
export type JournalSnapshot = {
  /** Trades logged in the last 30 days. */
  trades: number;
  open: number;
  closed: number;
  /** Share of closed trades with a positive realized P&L, 0-100; null with no closed trades. */
  winRate: number | null;
  /** Realized P&L of trades closed in the last 30 days, net of fees, in quote currency. */
  pnl: number;
  best: { symbol: string; pnl: number } | null;
};

export type PremiumOverview = {
  streak: { days: number; best: number; week: WeekDot[] };
  academy: { percent: number; done: number; total: number };
  certificates: number;
  continueLesson: ContinueLesson | null;
  research: Awaited<ReturnType<typeof getResearch>>;
  /** Research and alpha posts published in the last 7 days. */
  researchThisWeek: number;
  desk: Awaited<ReturnType<typeof getDesk>>;
  journal: JournalSnapshot;
  /** Parts that could not be loaded: their cards say so, the rest still render. */
  failed: string[];
};

/** P&L, win rate and counts from the member's own journal (last 30 days). Pure. */
export function journalSnapshot(trades: { symbol: string; side: string; status: string; fills: { kind: string; price: number; size: number; fee: number }[] }[]): JournalSnapshot {
  const valid = trades.filter((t) => t.status !== "canceled" && t.status !== "invalid");
  const closed = valid.filter((t) => t.status === "closed");
  const pnls = closed.map((t) => ({ symbol: t.symbol, pnl: realizedPnl(t.side, t.fills.map((f) => ({ ...f, kind: f.kind === "exit" ? "exit" : "entry" }))) }));
  const wins = pnls.filter((p) => p.pnl > 0).length;
  const best = pnls.reduce<{ symbol: string; pnl: number } | null>((b, p) => (p.pnl > 0 && (!b || p.pnl > b.pnl) ? p : b), null);
  return {
    trades: valid.length,
    open: valid.filter((t) => t.status === "open" || t.status === "partial").length,
    closed: closed.length,
    winRate: closed.length ? Math.round((wins / closed.length) * 100) : null,
    pnl: Math.round(pnls.reduce((n, p) => n + p.pnl, 0) * 100) / 100,
    best,
  };
}

/**
 * Everything the Overview shows for one member, in one round of parallel
 * queries. Each source is settled on its own, so a failing table blanks only
 * its own card instead of taking the whole dashboard down. Only real data: what
 * a member has not done yet comes back as zero or null, never a sample number.
 */
export async function getPremiumOverview(userId: string, now = Date.now()): Promise<PremiumOverview> {
  const failed: string[] = [];
  const today = dayKey(now);
  const week = weekDays(today);

  const [profile, progress, certificates, activity, catalog, research, desk, trades] = await Promise.all([
    settle(prisma.academyProfile.findUnique({ where: { userId }, select: { streak: true, bestStreak: true } }), null, "streak", failed),
    settle(prisma.academyProgress.findMany({ where: { userId }, select: { moduleId: true, completedAt: true } }), [], "progress", failed),
    settle(prisma.academyCertificate.count({ where: { userId, status: "issued" } }), 0, "certificates", failed),
    // Learning days this week (any Academy activity), for the streak dots.
    settle(prisma.academyXp.findMany({ where: { userId, createdAt: { gte: new Date(`${week[0]}T00:00:00Z`) } }, select: { createdAt: true } }), [], "streak", failed),
    settle(getCatalogLite(), [] as CatalogLite, "catalog", failed),
    settle(getResearch(), [], "research", failed),
    settle(getDesk(), [], "desk", failed),
    settle(
      prisma.trade.findMany({
        where: { userId, createdAt: { gte: new Date(now - 30 * 86_400_000) } },
        orderBy: { createdAt: "desc" },
        take: 300,
        select: { symbol: true, side: true, status: true, fills: { select: { kind: true, price: true, size: true, fee: true } } },
      }),
      [],
      "journal",
      failed
    ),
  ]);

  const completed = new Map(progress.map((p) => [p.moduleId, p.completedAt.getTime()]));
  const published = new Set(catalog.flatMap((c) => c.modules.map((m) => m.id)));
  const done = [...completed.keys()].filter((id) => published.has(id)).length;
  const total = published.size;

  return {
    streak: {
      days: profile?.streak ?? 0,
      best: profile?.bestStreak ?? 0,
      week: weekDots(new Set(activity.map((x) => dayKey(x.createdAt.getTime()))), today),
    },
    academy: { percent: total ? Math.round((done / total) * 100) : 0, done, total },
    certificates,
    continueLesson: pickContinue(catalog, completed),
    research,
    researchThisWeek: research.filter((r) => Date.parse(r.createdAt) >= now - 7 * 86_400_000).length,
    desk,
    journal: journalSnapshot(trades),
    failed,
  };
}
