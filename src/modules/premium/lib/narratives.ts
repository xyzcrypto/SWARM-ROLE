// The focus areas Premium is built around (owner, 2026-12-04): trading,
// on-chain analysis, investing, AI, blockchain, and the narratives the team
// covers. A member picks theirs; the dashboard then puts matching research
// first and shows how much the desk has published on each. Pure and
// client-safe, so the matching is tested directly.

export const NARRATIVES = [
  { id: "trading", label: "Trading", words: ["trading", "trade", "trader", "futures", "leverage", "scalp", "swing"] },
  { id: "onchain", label: "On-chain analysis", words: ["on-chain", "onchain", "wallet", "whale", "tvl", "flows", "analytics"] },
  { id: "investing", label: "Investing", words: ["invest", "portfolio", "long-term", "dca", "allocation", "capital"] },
  { id: "ai", label: "AI", words: ["ai", "llm", "machine learning", "model"] },
  { id: "blockchain", label: "Blockchain", words: ["blockchain", "bitcoin", "ethereum", "layer 1", "layer 2", "l1", "l2", "rollup", "consensus"] },
  { id: "perp", label: "Perp DEX", words: ["perp", "perps", "perpdex", "perp dex", "hyperliquid", "lighter", "variational", "funding"] },
  { id: "prediction", label: "Prediction markets", words: ["prediction", "polymarket", "kalshi", "betting", "odds"] },
  { id: "agentic", label: "Agentic trading", words: ["agentic", "agent", "agents", "bot", "bots", "automation", "automated"] },
  { id: "privacy", label: "Privacy", words: ["privacy", "private", "zk", "zero-knowledge", "anonymity"] },
  { id: "airdrops", label: "Airdrops", words: ["airdrop", "airdrops", "points", "farming", "testnet"] },
] as const;

export type NarrativeId = (typeof NARRATIVES)[number]["id"];
export const isNarrative = (v: unknown): v is NarrativeId => NARRATIVES.some((n) => n.id === v);

type Matchable = { title: string; excerpt?: string | null; tags?: string | null; category?: string | null };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patterns = new Map(
  NARRATIVES.map((n) => [n.id, new RegExp(`(^|[^a-z0-9])(${n.words.map(escape).join("|")})(?=$|[^a-z0-9])`, "i")])
);

/** Which narratives a post is about, from its title, tags, category and excerpt. */
export function narrativesOf(post: Matchable): NarrativeId[] {
  const text = [post.title, post.tags ?? "", post.category ?? "", post.excerpt ?? ""].join(" • ").toLowerCase();
  return NARRATIVES.filter((n) => patterns.get(n.id)!.test(text)).map((n) => n.id);
}

/** Posts in the member's focus first (newest first within each group), the rest after. */
export function rankByFocus<T extends Matchable>(posts: T[], focus: string[]): T[] {
  if (!focus.length) return posts;
  const inFocus = (p: T) => narrativesOf(p).some((n) => focus.includes(n));
  return [...posts.filter(inFocus), ...posts.filter((p) => !inFocus(p))];
}
