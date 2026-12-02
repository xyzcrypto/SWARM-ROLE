import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { z } from "zod";
import "@shared/utils/zod-messages";

const read = (p: string) => readFileSync(p, "utf8");
const first = (schema: z.ZodType, input: unknown) => {
  const r = schema.safeParse(input);
  return r.success ? null : r.error.issues[0]?.message;
};

// zod 3 → 4 (audit F-09: zod < 4.6.6 can exhaust memory on oversized
// constrained collections).
describe("on a patched zod 4", () => {
  it("installs 4.6.6 or later", () => {
    const v = JSON.parse(read("node_modules/zod/package.json")).version as string;
    const [maj, min, pat] = v.split(".").map(Number);
    expect(maj).toBe(4);
    expect(min > 6 || (min === 6 && pat >= 6)).toBe(true);
    expect(JSON.parse(read("package.json")).dependencies.zod).toMatch(/^\^4\./);
  });
});

describe("members read plain messages, not zod 4's developer wording", () => {
  it("covers the common cases, naming the field when it is known", () => {
    expect(first(z.object({ name: z.string() }), {})).toBe("Name is required.");
    expect(first(z.object({ entryPrice: z.number() }), {})).toBe("Entry price is required.");
    expect(first(z.object({ bungeeUid: z.string().min(1) }), { bungeeUid: "" })).toBe("Bungee UID can't be empty.");
    expect(first(z.object({ password: z.string().min(8) }), { password: "short" })).toBe("Password must be at least 8 characters.");
    expect(first(z.object({ tags: z.array(z.string()).max(1) }), { tags: ["a", "b"] })).toBe("Tags: no more than 1 allowed.");
    // A bare schema has no field name to give.
    expect(first(z.string(), undefined)).toBe("This field is required.");
    expect(first(z.string().min(8), "short")).toBe("Must be at least 8 characters.");
    expect(first(z.string().min(1), "")).toBe("This field can't be empty.");
    expect(first(z.string().max(5), "too long")).toBe("Must be 5 characters or fewer.");
    expect(first(z.string().email(), "nope")).toBe("Enter a valid email address.");
    expect(first(z.string().url(), "nope")).toBe("Enter a valid link (https://…).");
    expect(first(z.number().min(1), 0)).toBe("Must be at least 1.");
    expect(first(z.enum(["a", "b"]), "c")).toBe("Please choose one of the allowed options.");
  });
  it("a schema's own message still wins", () => {
    expect(first(z.string().min(8, "Password must be at least 8 characters."), "short")).toBe("Password must be at least 8 characters.");
    expect(first(z.literal(true, { error: "Please confirm the giveaway terms." }), false)).toBe("Please confirm the giveaway terms.");
  });
  it("is loaded by the API helper every validating route imports", () => {
    expect(read("src/shared/utils/api.ts")).toMatch(/import "\.\/zod-messages";/);
  });
});

describe("zod 4 behaviour changes are handled", () => {
  it("academy difficulty maps stay partial (zod 4 records keyed by an enum require every key)", () => {
    const a = read("src/modules/academy/lib/admin.ts");
    expect(a).toMatch(/base: z\.partialRecord\(z\.enum\(DIFFICULTIES/);
    expect(a).toMatch(/seconds: z\.partialRecord\(z\.enum\(DIFFICULTIES/);
    expect(z.partialRecord(z.enum(["easy", "hard"]), z.number()).safeParse({ easy: 10 }).success).toBe(true);
    expect(z.record(z.enum(["easy", "hard"]), z.number()).safeParse({ easy: 10 }).success).toBe(false);
  });
  it("no removed zod 3 APIs remain", () => {
    expect(read("src/modules/giveaway/lib/entry.ts")).not.toMatch(/errorMap/);
    expect(read("src/core/env/env.ts")).toMatch(/z\.flattenError\(parsed\.error\)\.fieldErrors/);
  });
});
