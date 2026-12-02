import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8");

// December 2026 audit, batch 2 (docs pack 3-audit/02). F-31 is pinned in
// academy-stuck.test.ts, F-16 metadata stripping in strip-image-metadata.test.ts.

describe("F-14: signed-out visitors open no realtime connection", () => {
  it("site presence is joined by members only, keyed by their id", () => {
    const r = read("src/modules/community/components/RealtimeSession.tsx");
    expect(r).toMatch(/if \(!url \|\| !anonKey \|\| !userId\) return;/);
    expect(r).toMatch(/const presenceKey = userId;/);
    expect(r).not.toMatch(/guest-\$\{/);
  });
  it("the footer counter does not connect for a signed-out visitor", () => {
    expect(read("src/shared/components/LiveStats.tsx")).toMatch(/useLivePresence\(\{ enabled: signedIn \}\)/);
    expect(read("src/shared/hooks/useLivePresence.ts")).toMatch(/if \(!enabled \|\| !SUPABASE_URL \|\| !SUPABASE_ANON_KEY\) return;/);
  });
  it("the counters say what they count", () => {
    expect(read("src/shared/components/LiveStats.tsx")).toMatch(/members online/);
    expect(read("src/modules/dashboard/components/DashboardClient.tsx")).toMatch(/>Members online</);
  });
});
