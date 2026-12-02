import { z } from "zod";

/**
 * Plain-language validation messages for zod 4.
 *
 * Many routes return the first zod issue straight to the member
 * (`parsed.error.issues[0]?.message`). zod 4's built-in wording is written for
 * developers ("Invalid input: expected string, received undefined", "Too
 * small: expected string to have >=8 characters"), where zod 3 said
 * "Required" and "String must contain at least 8 character(s)". This keeps
 * what members read short and human.
 *
 * Only the fallback: any schema that passes its own message (`.min(8, "...")`)
 * still shows that message. Loaded once per server process by the shared API
 * helper (src/shared/utils/api.ts), which every route that validates imports.
 */
type Issue = {
  code?: string;
  path?: PropertyKey[];
  input?: unknown;
  origin?: string;
  minimum?: number | bigint;
  maximum?: number | bigint;
  inclusive?: boolean;
  format?: string;
};

const ACRONYMS = new Set(["id", "uid", "url", "xp", "otp", "api", "dex", "nft"]);

/** "entryPrice" -> "Entry price", "bungeeUid" -> "Bungee UID"; null when the path names no field. */
export function fieldLabel(path: PropertyKey[] | undefined): string | null {
  const key = [...(path ?? [])].reverse().find((p): p is string => typeof p === "string");
  if (!key) return null;
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w));
  if (!words.length || !words[0]) return null;
  words[0] = words[0][0].toUpperCase() + words[0].slice(1);
  return words.join(" ");
}

export function friendlyZodMessage(iss: Issue): string | undefined {
  const n = (v: number | bigint | undefined) => (typeof v === "bigint" ? v.toString() : String(v));
  const label = fieldLabel(iss.path);
  // "Name must ..." when the field is known, "Must ..." when it is not.
  const subj = (rest: string) => (label ? `${label} ${rest[0].toLowerCase()}${rest.slice(1)}` : rest);
  switch (iss.code) {
    case "invalid_type":
      if (iss.input === undefined || iss.input === null) return label ? `${label} is required.` : "This field is required.";
      return label ? `${label} has an invalid value.` : "Please enter a valid value.";
    case "too_small":
      if (iss.origin === "string") return Number(iss.minimum) <= 1 ? (label ? `${label} can't be empty.` : "This field can't be empty.") : subj(`Must be at least ${n(iss.minimum)} characters.`);
      if (iss.origin === "array" || iss.origin === "set") return label ? `${label}: add at least ${n(iss.minimum)}.` : `Add at least ${n(iss.minimum)}.`;
      if (iss.origin === "number" || iss.origin === "bigint") return subj(iss.inclusive === false ? `Must be more than ${n(iss.minimum)}.` : `Must be at least ${n(iss.minimum)}.`);
      return undefined;
    case "too_big":
      if (iss.origin === "string") return subj(`Must be ${n(iss.maximum)} characters or fewer.`);
      if (iss.origin === "array" || iss.origin === "set") return label ? `${label}: no more than ${n(iss.maximum)} allowed.` : `No more than ${n(iss.maximum)} allowed.`;
      if (iss.origin === "number" || iss.origin === "bigint") return subj(iss.inclusive === false ? `Must be less than ${n(iss.maximum)}.` : `Must be at most ${n(iss.maximum)}.`);
      return undefined;
    case "invalid_format":
      if (iss.format === "email") return "Enter a valid email address.";
      if (iss.format === "url") return "Enter a valid link (https://…).";
      return "Please use the allowed format.";
    case "invalid_value":
      return "Please choose one of the allowed options.";
    default:
      return undefined;
  }
}

z.config({ customError: (iss) => friendlyZodMessage(iss as Issue) });
