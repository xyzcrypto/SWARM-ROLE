import { z } from "zod";
import { recordAudit } from "@core/auth/audit";
import { prisma } from "@/lib/prisma";
import { ok, fail, handleError, requirePermission, isCuid } from "@/lib/api";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { broadcastChatEvent, toChatPayload, CHAT_MESSAGE_SELECT } from "@/lib/chat";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 30;

// GET /api/chat/messages/moderate - moderation view of the chat (post:manage):
// latest messages INCLUDING hidden ones (the public GET is visible-only), with
// status so hidden messages can be reviewed and restored.
export async function GET(req: Request) {
  try {
    const actor = await requirePermission("post:manage");
    if (!actor) return fail("Forbidden", 403);

    const params = new URL(req.url).searchParams;
    const statusParam = params.get("status") ?? "all";
    const status = ["visible", "hidden"].includes(statusParam) ? statusParam : undefined;
    const cursor = params.get("cursor");

    const rows = await prisma.chatMessage.findMany({
      where: status ? { status } : {},
      take: PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: "desc" },
      select: { ...CHAT_MESSAGE_SELECT, status: true, hiddenBy: true },
    });
    const hasMore = rows.length > PAGE_SIZE;
    const page = hasMore ? rows.slice(0, PAGE_SIZE) : rows;

    return ok({
      messages: page.map((m) => ({ ...toChatPayload(m), status: m.status, hiddenBy: m.hiddenBy })),
      nextCursor: hasMore ? page[page.length - 1]!.id : null,
    });
  } catch (err) {
    return handleError(err, "chat:moderate:list");
  }
}

const actionSchema = z.object({
  id: z.string().optional(),
  action: z.enum(["hide", "restore", "restore_all", "restore_ai", "pin", "unpin"]),
});

// POST /api/chat/messages/moderate - moderation actions (post:manage):
//  - hide / restore a single message (broadcast so live clients update)
//  - restore_all: un-hide EVERY hidden message (bulk recovery)
//  - restore_ai:  un-hide only what the AI filter hid (the usual recovery)
//  - pin / unpin: Telegram-style pinned message (staff only)
export async function POST(req: Request) {
  try {
    const actor = await requirePermission("post:manage");
    if (!actor) return fail("Forbidden", 403);

    const { success } = await rateLimit("admin", clientIp(req));
    if (!success) return fail("Too many requests. Please slow down.", 429);

    const parsed = actionSchema.safeParse(await req.json());
    if (!parsed.success) return fail("Invalid input.", 400);
    const { id, action } = parsed.data;

    if (action === "restore_all" || action === "restore_ai") {
      // ⚠️ Two actions, because they are two different intentions.
      //
      // `restore_all` was the ONLY bulk recovery, and until `hiddenBy` existed
      // it had to be: nothing could tell an AI false positive from a deliberate
      // staff hide, so recovering from a bad classification meant un-hiding
      // every moderated message in the room. That is a moderation tool undoing
      // moderation, which is the opposite of what it is for.
      //
      // `restore_ai` is the one you actually want after the classifier
      // misfires. `restore_all` stays, because sometimes you do mean all of it.
      // Never an author's own delete (`hiddenBy: "author"`): "restore all"
      // means moderation, not overriding what a member removed themselves.
      // (`OR` with null because `NOT` alone would also skip legacy null rows.)
      const where = action === "restore_ai"
        ? { status: "hidden", hiddenBy: "ai" }
        : { status: "hidden", OR: [{ hiddenBy: null }, { hiddenBy: { not: "author" } }] };
      const { count } = await prisma.chatMessage.updateMany({
        where,
        data: { status: "visible", hiddenBy: null },
      });
      // ⚠️ This used to broadcast nothing at all, on the reasoning that
      // "clients pick the messages up on their next poll/refresh". Only half
      // true, and the wrong half:
      //  - a live client's poll is throttled to a safety reconcile every 60s,
      //    so an admin watching the room after clicking "Restore all hidden"
      //    saw nothing happen for up to a minute;
      //  - and the poll only fetches the LATEST page, so a restored message
      //    older than that window never came back without a full reload.
      //
      // One event for the whole batch, not one per message: the count here is
      // unbounded (it is every hidden message ever), and N broadcasts to every
      // connected client is not a thing to do on a bulk action. Clients treat
      // it as "your view of history is stale, refetch".
      if (count > 0) await broadcastChatEvent({ event: "messages_restored", payload: { count } });
      await recordAudit(actor, `chat.${action}`, null, { restored: count });
      return ok({ ok: true, restored: count });
    }

    if (!id || !isCuid(id)) return fail("Invalid input.", 400);
    const msg = await prisma.chatMessage.findUnique({
      where: { id },
      select: { id: true, status: true, pinnedAt: true, hiddenBy: true },
    });
    if (!msg) return fail("Message not found.", 404);

    if (action === "pin" || action === "unpin") {
      if (msg.status !== "visible") return fail("Only visible messages can be pinned.", 400);
      const pinnedAt = action === "pin" ? new Date() : null;
      await prisma.chatMessage.update({ where: { id }, data: { pinnedAt } });
      await broadcastChatEvent({ event: "message_pinned", payload: { id, pinned: action === "pin" } });
      await recordAudit(actor, `chat.${action}`, id);
      return ok({ ok: true, pinned: action === "pin" });
    }

    const nextStatus = action === "hide" ? "hidden" : "visible";
    // A message its author deleted is theirs to keep deleted.
    if (action === "restore" && msg.hiddenBy === "author") return fail("The author deleted this message.", 409);
    if (msg.status !== nextStatus) {
      await prisma.chatMessage.update({
        where: { id },
        // Who did it, so the queue can tell a staff decision from an AI one.
        // Cleared on restore: a visible message has not been hidden by anyone,
        // and leaving the old value would make a restored message look like it
        // was still someone's call.
        data: { status: nextStatus, hiddenBy: action === "hide" ? actor.id : null },
      });
      if (action === "hide") {
        await broadcastChatEvent({ event: "message_hidden", payload: { id } });
      } else {
        const restored = await prisma.chatMessage.findUnique({ where: { id }, select: CHAT_MESSAGE_SELECT });
        if (restored) await broadcastChatEvent({ event: "new_message", payload: toChatPayload(restored) });
      }
    }

    await recordAudit(actor, `chat.${action}`, id);
    return ok({ ok: true, status: nextStatus });
  } catch (err) {
    return handleError(err, "chat:moderate");
  }
}
