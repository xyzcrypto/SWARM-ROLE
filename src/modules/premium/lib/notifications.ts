// Premium's notification list, derived from real data the shell already has:
// live and upcoming sessions, and the member's learning streak. Pure, so the
// rules are tested directly; `now` is passed in, never read here.

export type PremiumNotice = {
  id: string;
  kind: "live" | "session" | "reminder" | "streak";
  title: string;
  body: string;
  href: string;
};

type Session = { id: string; title: string; iso: string; when: string; live: boolean };

export function buildNotices(input: {
  sessions: Session[];
  streak: { days: number; learnedToday: boolean };
  prefs: { notifyLive: boolean; notifyStreak: boolean; reminders: string[] };
  now: number;
}): PremiumNotice[] {
  const { sessions, streak, prefs, now } = input;
  const out: PremiumNotice[] = [];

  if (prefs.notifyLive) {
    for (const s of sessions) {
      const startsIn = Date.parse(s.iso) - now;
      const reminded = prefs.reminders.includes(s.id);
      if (s.live) {
        out.push({ id: `live:${s.id}`, kind: "live", title: `Live now: ${s.title}`, body: "Join the session while it is on.", href: "/premium/live" });
      } else if (reminded && startsIn > 0) {
        out.push({ id: `rem:${s.id}`, kind: "reminder", title: `Reminder: ${s.title}`, body: s.when, href: "/premium/live" });
      } else if (startsIn > 0 && startsIn <= 48 * 3_600_000) {
        out.push({ id: `soon:${s.id}`, kind: "session", title: `Coming up: ${s.title}`, body: s.when, href: "/premium/live" });
      }
    }
  }

  if (prefs.notifyStreak && !streak.learnedToday) {
    out.push(
      streak.days > 0
        ? { id: `streak:${streak.days}`, kind: "streak", title: `Keep your ${streak.days}-day streak`, body: "Finish one lesson today to keep it going.", href: "/premium/academy" }
        : { id: "streak:start", kind: "streak", title: "Start a learning streak", body: "Finish one lesson today to begin.", href: "/premium/academy" }
    );
  }
  return out;
}
