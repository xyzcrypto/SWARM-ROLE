import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ok, fail, handleError, requirePermission } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
import { uploadImage } from "@/lib/storage";
import { recordAudit } from "@core/auth/audit";
import { BANNER_TAG, isBannerTheme } from "@modules/premium/lib/banner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const PRIVATE = { "Cache-Control": "private, no-store" };

// The /premium hero image (Admin → Premium). `premium:manage`.
//   GET              current light/dark banners and recent history
//   POST  multipart  file + theme (light|dark): upload and make it the active one
//   DELETE ?theme=   go back to the built-in art for that theme

export async function GET() {
  try {
    const actor = await requirePermission("premium:manage");
    if (!actor) return fail("Forbidden", 403);
    const { success } = await rateLimit("admin", `premium-banner:${actor.id}`);
    if (!success) return fail("Too many requests. Please slow down.", 429);
    const rows = await prisma.premiumBanner.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
    const current = (t: string) => rows.find((r) => r.theme === t && r.active) ?? null;
    return Response.json(
      { light: current("light"), dark: current("dark"), history: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) },
      { headers: PRIVATE }
    );
  } catch (err) {
    return handleError(err, "admin:premium-banner:list");
  }
}

export async function POST(req: Request) {
  try {
    const actor = await requirePermission("premium:manage");
    if (!actor) return fail("Forbidden", 403);
    const { success } = await rateLimit("admin", `premium-banner:${actor.id}`);
    if (!success) return fail("Too many requests. Please slow down.", 429);
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    const theme = form?.get("theme");
    if (!isBannerTheme(theme)) return fail("Pick light or dark.", 400);
    if (!(file instanceof File)) return fail("Choose an image to upload.", 400);

    const result = await uploadImage(await file.arrayBuffer(), file.type);
    if (!result.ok) return fail(result.error, result.status);

    const row = await prisma.$transaction(async (tx) => {
      await tx.premiumBanner.updateMany({ where: { theme, active: true }, data: { active: false } });
      return tx.premiumBanner.create({ data: { theme, imageUrl: result.url, uploadedById: actor.id } });
    });
    revalidateTag(BANNER_TAG, { expire: 0 });
    await recordAudit(actor, "premium.banner.upload", null, { theme, id: row.id });
    return ok({ banner: { ...row, createdAt: row.createdAt.toISOString() } });
  } catch (err) {
    return handleError(err, "admin:premium-banner:upload");
  }
}

export async function DELETE(req: Request) {
  try {
    const actor = await requirePermission("premium:manage");
    if (!actor) return fail("Forbidden", 403);
    const { success } = await rateLimit("admin", `premium-banner:${actor.id}`);
    if (!success) return fail("Too many requests. Please slow down.", 429);
    const theme = new URL(req.url).searchParams.get("theme");
    if (!isBannerTheme(theme)) return fail("Pick light or dark.", 400);
    await prisma.premiumBanner.updateMany({ where: { theme, active: true }, data: { active: false } });
    revalidateTag(BANNER_TAG, { expire: 0 });
    await recordAudit(actor, "premium.banner.reset", null, { theme });
    return ok({ reset: theme });
  } catch (err) {
    return handleError(err, "admin:premium-banner:reset");
  }
}
