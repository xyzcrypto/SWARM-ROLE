// Pure helpers for the premium Overview: no database, no clock read inside, so
// the server computes once and tests can pin every input.

export type WeekDot = "done" | "today" | "missed" | "todo";

/** Monday-first UTC days of the week containing `today` (YYYY-MM-DD). */
export function weekDays(today: string): string[] {
  const t = Date.parse(`${today}T00:00:00Z`);
  const dow = (new Date(t).getUTCDay() + 6) % 7; // Mon = 0
  return Array.from({ length: 7 }, (_, i) => new Date(t + (i - dow) * 86_400_000).toISOString().slice(0, 10));
}

/** One dot per weekday: learned that day, today (not yet), missed, or still ahead. */
export function weekDots(active: Set<string>, today: string): WeekDot[] {
  return weekDays(today).map((d) => {
    if (active.has(d)) return "done";
    if (d === today) return "today";
    return d < today ? "missed" : "todo";
  });
}

export type CatalogLite = { slug: string; title: string; modules: { id: string; slug: string; title: string; minutes: number }[] }[];

export type ContinueLesson = {
  categoryTitle: string;
  moduleTitle: string;
  index: number; // 1-based position of this lesson in its path
  count: number;
  percent: number; // share of the path already completed
  minutes: number;
  href: string;
};

/**
 * The lesson to resume: the next unfinished one in the path the member touched
 * most recently, else the first unfinished one anywhere. Null when every
 * published lesson is done (or nothing is published).
 */
export function pickContinue(catalog: CatalogLite, completed: Map<string, number>): ContinueLesson | null {
  const lastCat = [...catalog]
    .map((c) => ({ c, last: Math.max(0, ...c.modules.map((m) => completed.get(m.id) ?? 0)) }))
    .filter((x) => x.last > 0)
    .sort((a, b) => b.last - a.last)[0]?.c;
  const order = lastCat ? [lastCat, ...catalog.filter((c) => c !== lastCat)] : catalog;
  for (const c of order) {
    const i = c.modules.findIndex((m) => !completed.has(m.id));
    if (i === -1) continue;
    const m = c.modules[i];
    const done = c.modules.filter((x) => completed.has(x.id)).length;
    return {
      categoryTitle: c.title,
      moduleTitle: m.title,
      index: i + 1,
      count: c.modules.length,
      percent: c.modules.length ? Math.round((done / c.modules.length) * 100) : 0,
      minutes: m.minutes,
      href: `/academy/learn/${c.slug}/${m.slug}`,
    };
  }
  return null;
}

/** "Dec 05, 8:00 PM IST". Pinned to India time on purpose: computed on the server, rendered as-is, so it can never differ across hydration. */
export function formatIst(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-US", { month: "short", day: "2-digit", timeZone: "Asia/Kolkata" });
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  return `${date}, ${time} IST`;
}

/** Month + day parts for the date tile, India time. */
export function dateTile(iso: string): { month: string; day: string } {
  const d = new Date(iso);
  return {
    month: d.toLocaleDateString("en-US", { month: "short", timeZone: "Asia/Kolkata" }).toUpperCase(),
    day: d.toLocaleDateString("en-US", { day: "2-digit", timeZone: "Asia/Kolkata" }),
  };
}

/** Who may open /premium at all: Premium members, and Super Admins (to run it). */
export function canOpenPremium(u: { membership?: string | null; isSuperAdmin?: boolean | null } | null): boolean {
  return !!u && (u.membership === "Premium" || u.isSuperAdmin === true);
}
