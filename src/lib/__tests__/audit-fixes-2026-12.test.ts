import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import fg from "fast-glob";

const read = (p: string) => readFileSync(p, "utf8");

// Fixes from the December 2026 audit (docs pack, 3-audit/02). Each test pins
// the rule that was broken, so it cannot quietly come back.

describe("F-03: a private profile shows only name and photo", () => {
  const page = read("src/app/u/[username]/page.tsx");
  it("no bio in metadata, and not indexed", () => {
    expect(page).toMatch(/const bio = isPrivate \? null : user\.bio;/);
    expect(page).toMatch(/\.\.\.\(isPrivate \? \{ robots: \{ index: false, follow: false \} \} : \{\}\)/);
  });
  it("no bio, location, socials, banner, join date, follow counts or Person data on the page", () => {
    expect(page).toMatch(/\{!isPrivate && user\.bio && \(/);
    expect(page).toMatch(/\{!isPrivate && user\.location && \(/);
    expect(page).toMatch(/const socials = isPrivate \? \[\] : \[/);
    expect(page).toMatch(/bannerImage=\{isPrivate \? null : user\.bannerImage\}/);
    expect(page).toMatch(/\{!isPrivate && <Badge tone="neutral">Joined/);
    expect(page).toMatch(/\{!isPrivate && \(\s*<ProfileFollow/);
    expect(page).toMatch(/\{!isPrivate && <JsonLd data=\{personJsonLd/);
    expect(page).toMatch(/isPrivate \? Promise\.resolve\(EMPTY_SOCIALS\) : fetchExtraSocials/);
  });
  it("not in the sitemap, and its follow counts are the owner's only", () => {
    expect(read("src/app/sitemap.ts")).toMatch(/where: \{ username: \{ not: null \}, NOT: \{ profileVisibility: "private" \} \}/);
    const f = read("src/app/api/follow/route.ts");
    expect(f).toMatch(/const hidden = target\.profileVisibility === "private" && me\?\.id !== target\.id;/);
    expect(f).toMatch(/hidden \? Promise\.resolve\(null\) : prisma\.follow\.count\(\{ where: \{ followingId/);
  });
});

describe("F-24: a stranger cannot lock a member out", () => {
  const guard = read("src/core/auth/login-guard.ts");
  const auth = read("src/core/auth/auth.ts");
  it("five failures lock only that email from that IP; the whole account only after 20", () => {
    expect(guard).toMatch(/export const PAIR_LOCK_AFTER = 5;/);
    expect(guard).toMatch(/export const ACCOUNT_LOCK_AFTER = 20;/);
    expect(auth).toMatch(/if \(\(await pairLocked\(email, ip\)\) \|\| \(user\.lockedUntil && user\.lockedUntil\.getTime\(\) > Date\.now\(\)\)\)/);
    expect(auth).toMatch(/recordPairFailure\(email, ip\),/);
    expect(auth).toMatch(/updated\.failedLoginCount >= ACCOUNT_LOCK_AFTER/);
    expect(auth).not.toMatch(/MAX_FAILED = 5/);
  });
  it("the member is emailed when the account lock triggers, and success clears the pair", () => {
    expect(auth).toMatch(/await sendEmail\(\s*user\.email,\s*"Sign-in to your XYZ Crypto account is paused for 15 minutes"/);
    expect(auth).toMatch(/await clearPair\(email, ip\);/);
  });
  it("Redis never holds the email or IP in clear", () => {
    expect(guard).toMatch(/createHash\("sha256"\)\.update\(`\$\{email\.toLowerCase\(\)\}\|\$\{ip\}`\)/);
  });
});

describe("F-18: browsing cannot use up search or the newsletter", () => {
  it("each route has its own bucket", () => {
    expect(read("src/app/api/track/route.ts")).toMatch(/rateLimit\("pageView", clientIp\(req\)\)/);
    expect(read("src/app/api/search/posts/route.ts")).toMatch(/rateLimit\("search", clientIp\(req\)\)/);
    expect(read("src/app/api/points/stats/route.ts")).toMatch(/rateLimit\("pointsStats", ip\)/);
    const users = fg.sync("src/app/api/**/route.ts").filter((f) => /rateLimit\("subscribe"/.test(read(f)));
    expect(users).toEqual(["src/app/api/subscribe/route.ts"]);
  });
});

describe("F-13: journal numbers and dates read the same on server and browser", () => {
  it("no locale-dependent formatting in the journal", () => {
    for (const f of fg.sync("src/modules/journal/components/*.tsx")) {
      const s = read(f);
      expect(s, f).not.toMatch(/toLocaleString\(undefined/);
      expect(s, f).not.toMatch(/toLocaleDateString\(\)/);
    }
  });
});

describe("F-12 and F-21: search engines get the right signals", () => {
  it("the root layout sets no canonical for every page", () => {
    expect(read("src/app/layout.tsx")).not.toMatch(/alternates: \{ canonical: "\/" \}/);
    expect(read("src/app/page.tsx")).toMatch(/alternates: \{ canonical: "\/" \}/);
  });
  it("points share cards are not indexed, and /points is in the sitemap", () => {
    expect(read("src/app/tools/share/points-value/[id]/page.tsx")).toMatch(/robots: \{ index: false, follow: true \},\n  \};/);
    expect(read("src/app/sitemap.ts")).toMatch(/url: `\$\{SITE_URL\}\/points`/);
  });
});

describe("F-08: visitors never see the X feed's raw error", () => {
  it("the public API carries only that the feed is behind", () => {
    expect(read("src/app/api/creators/x/route.ts")).toMatch(/board\.sync\.lastError \? \{ \.\.\.board, sync: \{ \.\.\.board\.sync, lastError: "delayed" \} \} : board/);
    expect(read("src/modules/creators/components/XBoard.tsx")).not.toMatch(/\{board\.sync\.lastError\}/);
  });
});

describe("F-27: every foreign key has an index that starts with it", () => {
  it("no relation field is left without one", () => {
    const schema = read("prisma/schema.prisma");
    const missing: string[] = [];
    for (const [, name, body] of schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) {
      const leads = new Set<string>();
      for (const [, cols] of body.matchAll(/@@(?:index|unique|id)\(\[([^\]]+)\]/g)) leads.add(cols.split(",")[0].trim());
      for (const [, col] of body.matchAll(/^\s+(\w+)\s+\S+.*@(?:id|unique)\b/gm)) leads.add(col);
      for (const [, fields] of body.matchAll(/@relation\([^)]*fields:\s*\[([^\]]+)\]/g)) {
        const first = fields.split(",")[0].trim();
        if (!leads.has(first)) missing.push(`${name}.${first}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("F-32 and F-22: accessibility and lint do not drift", () => {
  it("every page starts with a skip link", () => {
    expect(read("src/app/layout.tsx")).toMatch(/<SkipLink \/>\n\s+<RouteScroll \/>/);
  });
  it("lint fails when warnings grow past today's count", () => {
    expect(JSON.parse(read("package.json")).scripts.lint).toBe("eslint src --max-warnings 78");
  });
});
