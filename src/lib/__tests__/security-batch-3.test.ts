import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8");

// Security batch 3 (docs pack 1-security/02, risks R-14, R-17, R-18, R-19, R-20).

describe("R-14: a password reset does not reveal whether the account exists", () => {
  it("the code and email are made after the response, so both paths answer equally fast", () => {
    const r = read("src/app/api/auth/password/start/route.ts");
    expect(r).toMatch(/if \(!user \|\| !user\.passwordHash\) return ok\(\{ ok: true \}\);/);
    expect(r).toMatch(/after\(async \(\) => \{\s*const code = await issueCode\(email, "reset"\);/);
    // Only local development without an email provider awaits the code.
    expect(r).toMatch(/if \(!emailEnabled && process\.env\.NODE_ENV !== "production"\) \{/);
  });
});

describe("R-17: a blocked conversation cannot be edited", () => {
  it("the edit handler checks blocks before writing", () => {
    const r = read("src/app/api/dm/[id]/message/[messageId]/route.ts");
    const patch = r.slice(r.indexOf("export async function PATCH"), r.indexOf("export async function DELETE"));
    expect(patch.indexOf("isBlockedEitherWay(me.id")).toBeGreaterThan(0);
    expect(patch.indexOf("isBlockedEitherWay(me.id")).toBeLessThan(patch.indexOf("prisma.directMessage.update"));
  });
});

describe("R-20: abandoned sign-ups do not keep personal data for ever", () => {
  it("the daily cron purges expired codes, even without push configured", () => {
    const c = read("src/app/api/academy/remind/route.ts");
    expect(c.indexOf("await purgeExpiredVerificationCodes()")).toBeGreaterThan(c.indexOf("checkCronAuth("));
    expect(c.indexOf("await purgeExpiredVerificationCodes()")).toBeLessThan(c.indexOf("if (!pushEnabled)"));
  });
});

describe("R-18: the staff audit trail is complete and survives account deletion", () => {
  it("rows are kept (SetNull) with the actor's label", () => {
    const s = read("prisma/schema.prisma");
    expect(s).toMatch(/actorId\s+String\?\n\s+actor\s+User\?\s+@relation\("AdminAuditActor", fields: \[actorId\], references: \[id\], onDelete: SetNull\)\n\s+actorLabel String\?/);
    expect(read("src/app/api/admin/audit/route.ts")).toMatch(/r\.actor\?\.name \?\? r\.actor\?\.email \?\? r\.actorLabel \?\? "Deleted staff account"/);
  });
  it("premium, posts, chat moderation, reports and giveaway decisions are recorded", () => {
    expect(read("src/app/api/users/[id]/membership/route.ts")).toMatch(/recordAudit\(actor, "membership\.update", user\.id/);
    const post = read("src/app/api/research/[id]/route.ts");
    expect(post).toMatch(/recordAudit\(actor, "post\.delete", params\.id\)/);
    expect(post).toMatch(/recordAudit\(actor, "post\.trash", params\.id\)/);
    expect((read("src/app/api/chat/messages/moderate/route.ts").match(/recordAudit\(actor, `chat\.\$\{action\}`/g) ?? []).length).toBe(3);
    expect(read("src/app/api/reports/route.ts")).toMatch(/recordAudit\(actor, "report\.status"/);
    const g = read("src/app/api/giveaway/bungee/admin/route.ts");
    expect(g).toMatch(/recordAudit\(me, "giveaway\.open"/);
    expect(g).toMatch(/recordAudit\(me, "giveaway\.status"/);
  });
});

describe("R-19: sign out of every device", () => {
  it("ends every session by bumping the revocation stamp and dropping session rows", () => {
    const r = read("src/app/api/profile/sessions/route.ts");
    expect(r).toMatch(/data: \{ passwordChangedAt: new Date\(\) \}/);
    expect(r).toMatch(/prisma\.session\.deleteMany\(\{ where: \{ userId: me\.id \} \}\)/);
    expect(r).toMatch(/const \{ success \} = await rateLimit\("profile", me\.id\);/);
  });
  it("Settings offers it with a confirmation step", () => {
    const s = read("src/modules/settings/components/SettingsClient.tsx");
    expect(s).toMatch(/<SignOutEverywhere \/>/);
    expect(s).toMatch(/fetch\("\/api\/profile\/sessions", \{ method: "DELETE" \}\)/);
    expect(s).toMatch(/Yes, sign out everywhere/);
  });
});
