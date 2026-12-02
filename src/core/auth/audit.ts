import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * One row in the staff audit trail (Dashboard -> Activity).
 *
 * The trail used to cover only access changes, AI limits, Academy settings and
 * feedback status. Premium grants, post deletion, chat moderation, report
 * handling and giveaway decisions left no record of who did them (audit R-18).
 * Best-effort: a failed audit write is logged and never blocks the action.
 * `actorLabel` keeps the actor's email so the row still says who it was after
 * their account is deleted.
 */
export async function recordAudit(
  actor: { id: string; email?: string | null },
  action: string,
  targetId?: string | null,
  detail?: Record<string, unknown>
): Promise<void> {
  await prisma.adminAudit
    .create({
      data: {
        actorId: actor.id,
        actorLabel: actor.email ?? null,
        action,
        targetId: targetId ?? null,
        detail: detail ? JSON.stringify(detail).slice(0, 1000) : null,
      },
    })
    .catch((err) => console.error("[audit] write failed", action, err));
}
