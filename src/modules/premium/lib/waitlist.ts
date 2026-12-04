import { z } from "zod";

// The Premium waitlist form. Client-safe (the form and the API share it), so
// the browser and the server validate with exactly the same rules.

export const EXPERIENCE = [
  { v: "beginner", label: "Beginner", hint: "New to crypto" },
  { v: "intermediate", label: "Intermediate", hint: "Trade or hold already" },
  { v: "advanced", label: "Advanced", hint: "Active trader or researcher" },
  { v: "pro", label: "Pro", hint: "Full time in crypto" },
] as const;

export const INTERESTS = [
  { v: "academy", label: "Academy" },
  { v: "research", label: "Research" },
  { v: "trading", label: "Trading tools" },
  { v: "airdrops", label: "Airdrops" },
  { v: "community", label: "Community" },
  { v: "live", label: "Live sessions" },
] as const;

export const SOURCES = ["Telegram", "X (Twitter)", "YouTube", "A friend", "XYZ Crypto website", "Other"] as const;

/**
 * This batch's application window. Applications close at the end of
 * 31 December 2026 (India time); onboarding starts after that. The server
 * enforces it, the page shows it.
 */
export const WAITLIST_CLOSES_AT = Date.parse("2026-12-31T23:59:59+05:30");
export const BATCH_SIZE = "50 to 100";
export const isWaitlistOpen = (now: number) => now <= WAITLIST_CLOSES_AT;
/** Whole days left, counting today; 0 once closed. */
export const daysLeft = (now: number) => (isWaitlistOpen(now) ? Math.max(1, Math.ceil((WAITLIST_CLOSES_AT - now) / 86_400_000)) : 0);

export const PLANS = [
  { v: "quarter", label: "3 months", price: "$149", note: "Try Premium for a quarter" },
  { v: "year", label: "1 year", price: "$499", note: "Best value for the year ahead" },
  { v: "lifetime", label: "Lifetime", price: "Ask us", note: "Discussed one to one" },
] as const;

export const WAITLIST_STATUSES = ["new", "contacted", "approved", "declined"] as const;
export type WaitlistStatus = (typeof WAITLIST_STATUSES)[number];

/** "@name", "name" or a t.me link, normalised to the bare handle. */
export function normaliseTelegram(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\/(www\.)?(t|telegram)\.me\//i, "")
    .replace(/^@/, "")
    .replace(/\/.*$/, "");
}

export const waitlistSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(60, "Name must be 60 characters or fewer."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(120),
  telegram: z
    .string()
    .transform(normaliseTelegram)
    .pipe(z.string().regex(/^[A-Za-z0-9_]{5,32}$/, "Enter your Telegram username (5 to 32 letters, numbers or _).")),
  country: z.string().trim().max(60).optional().or(z.literal("")),
  experience: z.enum(EXPERIENCE.map((e) => e.v) as [string, ...string[]], { error: "Pick your experience level." }),
  interests: z
    .array(z.enum(INTERESTS.map((i) => i.v) as [string, ...string[]]))
    .min(1, "Pick at least one thing you want from Premium.")
    .max(INTERESTS.length),
  source: z.enum(SOURCES).optional().or(z.literal("")),
  about: z
    .string()
    .trim()
    .min(40, "Tell us a little more about yourself (at least 40 characters).")
    .max(1500, "Keep it under 1500 characters."),
  plan: z.enum(["quarter", "year", "lifetime"], { error: "Pick the plan you are interested in." }),
  reason: z.string().trim().max(500, "Keep it under 500 characters.").optional().or(z.literal("")),
  // Honeypot: a real person never sees or fills this field.
  website: z.string().max(0).optional().or(z.literal("")),
});

export type WaitlistInput = z.infer<typeof waitlistSchema>;

export const waitlistStatusSchema = z.object({
  id: z.string().min(1).max(40),
  status: z.enum(WAITLIST_STATUSES),
  note: z.string().trim().max(500).optional(),
});

/** CSV cells for the admin export, in column order. */
export const WAITLIST_CSV_HEADER = ["Submitted (UTC)", "Status", "Name", "Email", "Telegram", "Country", "Experience", "Plan", "Interests", "Heard from", "About", "Why", "Note"];
