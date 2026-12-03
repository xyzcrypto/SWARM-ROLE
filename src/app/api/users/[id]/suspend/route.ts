import { after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, handleError, requirePermission, isCuid } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
import { broadcastEvent, userChannel } from "@/lib/realtime";
import { isSuperAdmin } from "@/lib/permissions";
import { isAdminEmail } from "@/lib/env";
import { formatDateTime } from "@/lib/utils";
import { recordAudit } from "@core/auth/audit";
import { MAX_SUSPEND_DAYS, suspendedUntilFrom } from "@core/auth/suspension";
import { sendEmail } from "@core/email/email";

export const dynamic = "force-dynamic";

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("suspend"),
    // Whole days, or null for "until lifted".
    days: z.number().int().min(1).max(MAX_SUSPEND_DAYS).nullable(),
    // Sent to the member in the notice email, so the UI labels it that way.
    reason: z.string().trim().max(300).optional(),
  }),
  z.object({ action: z.literal("lift") }),
]);

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const SELECT = { id: true, suspendedAt: true, suspendedUntil: true, suspendReason: true } as const;

// POST /api/users/:id/suspend - suspend a member, or lift a suspension
// (audit R-11). `users:manage`, the same capability as the Members panel.
//
// What a suspension does, end to end:
//   - every sign-in path refuses the account (core/auth/auth.ts: password,
//     signup code, Google/GitHub/X);
//   - every existing login ends on its next token refresh, within 60s, and in
//     an open tab at once via the `account_suspended` ping;
//   - their device sessions are deleted, so "Sign out everywhere" is implied.
// It does not delete or hide anything they posted. Staff already have the
// moderation tools for that, and a suspension that is later lifted should
// give the member their account back as it was.
export async function POST(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const actor = await requirePermission("users:manage");
    if (!actor) return fail("Forbidden", 403);

    const { success } = await rateLimit("admin", `suspend:${actor.id}`);
    if (!success) return fail("Too many requests. Please slow down.", 429);

    if (!isCuid(params.id)) return fail("Invalid id.", 400);

    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail("Invalid request.", 400);
    const input = parsed.data;

    const target = await prisma.user.findUnique({
      where: { id: params.id },
      select: { id: true, email: true, role: true, permissions: true },
    });
    if (!target) return fail("User not found.", 404);

    // The guards. None of these depend on the UI hiding a button.
    if (target.id === actor.id) return fail("You can't suspend your own account.", 409);
    if (isAdminEmail(target.email) || target.role === "ADMIN") {
      return fail("A Super Admin account can't be suspended.", 409);
    }
    // Staff suspending staff is a Super Admin decision. Without this, anyone
    // with `users:manage` could lock a peer (or the person who granted them
    // access) out of the dashboard.
    if ((target.permissions?.length ?? 0) > 0 && !isSuperAdmin(actor)) {
      return fail("Only a Super Admin can suspend or restore a staff account.", 403);
    }

    if (input.action === "lift") {
      const user = await prisma.user.update({
        where: { id: target.id },
        data: { suspendedAt: null, suspendedUntil: null, suspendReason: null },
        select: SELECT,
      });
      await recordAudit(actor, "member.unsuspend", target.id);
      after(() =>
        sendEmail(
          target.email,
          "Your XYZ Crypto account is active again",
          `<p>Your XYZ Crypto account is no longer suspended. You can sign in again at <a href="https://xyzcrypto.io/login">xyzcrypto.io/login</a>.</p>`,
          "Your XYZ Crypto account is no longer suspended. You can sign in again at https://xyzcrypto.io/login"
        ).catch(() => null)
      );
      return ok({ user: serialize(user) });
    }

    const now = new Date();
    const until = suspendedUntilFrom(input.days, now.getTime());
    const reason = input.reason ? input.reason : null;
    const user = await prisma.user.update({
      where: { id: target.id },
      data: { suspendedAt: now, suspendedUntil: until, suspendReason: reason },
      select: SELECT,
    });
    // End every device session now. The token refresh would end them anyway
    // (it checks the suspension itself), but this also covers a token that
    // never had a session row.
    await prisma.session.deleteMany({ where: { userId: target.id } }).catch(() => null);
    await recordAudit(actor, "member.suspend", target.id, { days: input.days, reason });
    await broadcastEvent(userChannel(target.id), "account_suspended", {}).catch(() => null);

    // Tell the member what happened and how to appeal. Best-effort, after the
    // response, so a slow mail provider never holds up the dashboard.
    const untilText = until ? `until ${formatDateTime(until)} UTC` : "until staff lift it";
    after(() =>
      sendEmail(
        target.email,
        "Your XYZ Crypto account has been suspended",
        `<p>Your XYZ Crypto account has been suspended ${esc(untilText)}. While it is suspended you can't sign in.</p>` +
          (reason ? `<p>Reason: ${esc(reason)}</p>` : "") +
          `<p>If you think this is a mistake, reply to this email or write to hi@xyzcrypto.io.</p>`,
        `Your XYZ Crypto account has been suspended ${untilText}. While it is suspended you can't sign in.\n\n` +
          (reason ? `Reason: ${reason}\n\n` : "") +
          "If you think this is a mistake, reply to this email or write to hi@xyzcrypto.io."
      ).catch(() => null)
    );

    return ok({ user: serialize(user) });
  } catch (err) {
    return handleError(err, "users:suspend");
  }
}

function serialize(u: { id: string; suspendedAt: Date | null; suspendedUntil: Date | null; suspendReason: string | null }) {
  return {
    id: u.id,
    suspendedAt: u.suspendedAt ? u.suspendedAt.toISOString() : null,
    suspendedUntil: u.suspendedUntil ? u.suspendedUntil.toISOString() : null,
    suspendReason: u.suspendReason,
  };
}
