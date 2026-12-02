import { after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, handleError, fail } from "@/lib/api";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { issueCode } from "@/lib/otp";
import { sendEmail, otpEmail } from "@/lib/email";
import { emailEnabled } from "@/lib/env";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
});

// POST /api/auth/password/start - begin a password reset. Always returns a
// generic success (never leaks whether the email exists); only sends a code
// when a credentials account actually exists.
export async function POST(req: Request) {
  try {
    const { success } = await rateLimit("password", clientIp(req));
    if (!success) return fail("Too many attempts. Please try again shortly.", 429);

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid email", 400);
    }
    const { email } = parsed.data;

    // Second, per-email limit alongside the IP-keyed one above - an attacker
    // rotating IPs can still only email-bomb one target this many times.
    // Safe to fail loudly here: the 429 applies purely by email string, before
    // any DB lookup, so it doesn't leak whether the account exists.
    const emailLimit = await rateLimit("otpEmail", email);
    if (!emailLimit.success) return fail("Too many attempts. Please try again shortly.", 429);
    // Long-window cap per email (audit F-10): bounds code guessing over days.
    if (!(await rateLimit("otpEmailDaily", email)).success) return fail("Too many attempts. Please try again shortly.", 429);

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true },
    });
    if (!user || !user.passwordHash) return ok({ ok: true });

    // Local development without an email provider shows the code in the
    // response, so it has to exist before we answer.
    if (!emailEnabled && process.env.NODE_ENV !== "production") {
      const devCode = await issueCode(email, "reset");
      return ok({ ok: true, devCode });
    }

    // Everywhere else the code and the email are made AFTER the response
    // (audit R-14). Doing them first made a real account answer measurably
    // slower than an unknown email (a database write plus an email API call),
    // which told an attacker which emails have accounts.
    after(async () => {
      const code = await issueCode(email, "reset");
      const { subject, html, text } = otpEmail(code, "reset");
      const sent = await sendEmail(email, subject, html, text);
      // Logged, never reflected in the response: that too would reveal the account.
      if (emailEnabled && !sent.ok) console.error("[password:start] reset email send failed");
    });
    return ok({ ok: true });
  } catch (err) {
    return handleError(err, "password:start");
  }
}
