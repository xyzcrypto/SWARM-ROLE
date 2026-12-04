import { prisma } from "@/lib/prisma";
import { ok, fail, handleError, getSessionUser } from "@/lib/api";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { waitlistSchema, isWaitlistOpen } from "@modules/premium/lib/waitlist";

export const dynamic = "force-dynamic";

// POST /api/premium/waitlist - the waitlist form a non-member sees at /premium.
// Public (signed in or not), so it is rate limited per IP and per email, has a
// honeypot, and answers the same way for a new and a repeat submission, so it
// cannot be used to learn who has already applied.
export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    const { success } = await rateLimit("waitlistIp", ip);
    if (!success) return fail("Too many requests. Please try again later.", 429);

    if (!isWaitlistOpen(Date.now())) return fail("Applications for this batch closed on 31 December. Onboarding has started.", 410);

    const parsed = waitlistSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.", 400);
    const d = parsed.data;
    if (d.website) return ok({ ok: true }); // honeypot: pretend it worked

    const byEmail = await rateLimit("waitlistEmail", d.email);
    if (!byEmail.success) return fail("You have already sent this a few times today. We have your details.", 429);

    const me = await getSessionUser();
    const fields = {
      name: d.name,
      telegram: d.telegram,
      country: d.country || null,
      experience: d.experience,
      interests: d.interests,
      source: d.source || null,
      about: d.about,
      plan: d.plan,
      reason: d.reason || null,
      ...(me ? { userId: me.id } : {}),
    };
    // One row per email: a resubmission updates the details, and keeps the
    // status staff already set (a contacted person stays contacted).
    await prisma.premiumWaitlist.upsert({
      where: { email: d.email },
      create: { email: d.email, ...fields },
      update: fields,
    });
    return ok({ ok: true });
  } catch (err) {
    return handleError(err, "premium:waitlist");
  }
}
