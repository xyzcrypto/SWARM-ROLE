import { prisma } from "@/lib/prisma";
import { ok, fail, handleError, getSessionUser } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// DELETE /api/profile/sessions - sign out of every device, this one included
// (audit R-19). Before, the only way to end a session on a lost or shared
// device was to change the password.
//
// It reuses the password-change revocation: every token carries the
// `passwordChangedAt` it was issued under, and the JWT refresh discards any
// token older than the stored value. Bumping it ends every session within the
// refresh interval; deleting the Session rows ends them on the next check.
export async function DELETE() {
  try {
    const me = await getSessionUser();
    if (!me) return fail("Please log in.", 401);
    const { success } = await rateLimit("profile", me.id);
    if (!success) return fail("Too many requests. Please slow down.", 429);

    await prisma.user.update({ where: { id: me.id }, data: { passwordChangedAt: new Date() } });
    await prisma.session.deleteMany({ where: { userId: me.id } }).catch(() => null);
    return ok({ ok: true });
  } catch (err) {
    return handleError(err, "profile:sessions:delete");
  }
}
