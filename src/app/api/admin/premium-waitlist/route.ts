import { prisma } from "@/lib/prisma";
import { ok, fail, handleError, requirePermission } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
import { csvCell } from "@/lib/utils";
import { recordAudit } from "@core/auth/audit";
import { WAITLIST_CSV_HEADER, WAITLIST_STATUSES, waitlistStatusSchema } from "@modules/premium/lib/waitlist";

export const dynamic = "force-dynamic";
const PRIVATE = { "Cache-Control": "private, no-store" };

// GET /api/admin/premium-waitlist[?status=new][&format=csv] - the waitlist for
// staff with `users:manage`, newest first. PATCH sets a row's status and note.
export async function GET(req: Request) {
  try {
    const actor = await requirePermission("users:manage");
    if (!actor) return fail("Forbidden", 403);
    const { success } = await rateLimit("admin", `waitlist:${actor.id}`);
    if (!success) return fail("Too many requests. Please slow down.", 429);

    const params = new URL(req.url).searchParams;
    const status = params.get("status");
    const where = status && (WAITLIST_STATUSES as readonly string[]).includes(status) ? { status } : {};
    const [rows, counts] = await Promise.all([
      prisma.premiumWaitlist.findMany({ where, orderBy: { createdAt: "desc" }, take: params.get("format") === "csv" ? 10_000 : 500 }),
      prisma.premiumWaitlist.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);

    if (params.get("format") === "csv") {
      const body = rows
        .map((r) =>
          [r.createdAt.toISOString(), r.status, r.name, r.email, `t.me/${r.telegram}`, r.country ?? "", r.experience, r.plan ?? "", r.interests.join(" "), r.source ?? "", r.about, r.reason ?? "", r.note ?? ""]
            .map(csvCell)
            .join(",")
        )
        .join("\n");
      return new Response(`${WAITLIST_CSV_HEADER.join(",")}\n${body}\n`, {
        headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="xyz-premium-waitlist.csv"', ...PRIVATE },
      });
    }

    return Response.json(
      {
        rows: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString() })),
        counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
      },
      { headers: PRIVATE }
    );
  } catch (err) {
    return handleError(err, "admin:premium-waitlist:list");
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requirePermission("users:manage");
    if (!actor) return fail("Forbidden", 403);
    const { success } = await rateLimit("admin", `waitlist:${actor.id}`);
    if (!success) return fail("Too many requests. Please slow down.", 429);

    const parsed = waitlistStatusSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail("Invalid request.", 400);
    const { id, status, note } = parsed.data;
    const row = await prisma.premiumWaitlist
      .update({ where: { id }, data: { status, ...(note !== undefined ? { note: note || null } : {}) }, select: { id: true, status: true, note: true, userId: true } })
      .catch(() => null);
    if (!row) return fail("Entry not found.", 404);
    await recordAudit(actor, "waitlist.status", row.userId, { id, status });
    return ok({ row });
  } catch (err) {
    return handleError(err, "admin:premium-waitlist:update");
  }
}
