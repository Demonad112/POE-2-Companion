import type { SourceRef } from "@/lib/types";

export function atlasSource(
  overrides: Partial<SourceRef> = {}
): SourceRef {
  return {
    sourceDoc: "atlas-tree-fundamentals",
    asOfPatch: "0.5.4",
    verified: "confirmed",
    ...overrides,
  };
}

/**
 * A fact taken from the 0.5.5 patch notes rather than a guide. Records the
 * patch corrected carry this instead of their guide source, so a changed fact
 * is never attributed to a guide that predates it.
 */
export function patchSource(
  overrides: Partial<SourceRef> = {}
): SourceRef {
  return {
    sourceDoc: "patch-0.5.5",
    asOfPatch: "0.5.5",
    verified: "confirmed",
    ...overrides,
  };
}

export function strategySource(
  overrides: Partial<SourceRef> = {}
): SourceRef {
  return {
    sourceDoc: "strategy-guide",
    asOfPatch: "0.5.4b",
    verified: "confirmed",
    ...overrides,
  };
}

/** A claim from a creator video recorded on patch 0.5.5. */
export function videoSource(
  citations: string[],
  overrides: Partial<SourceRef> = {}
): SourceRef {
  return {
    sourceDoc: "creator-videos-0.5.5",
    asOfPatch: "0.5.5",
    verified: "confirmed",
    citations,
    ...overrides,
  };
}

/** A claim from a 0.5.x creator video that 0.5.5 didn't change. */
export function video05Source(
  citations: string[],
  overrides: Partial<SourceRef> = {}
): SourceRef {
  return {
    sourceDoc: "creator-videos-0.5",
    asOfPatch: "0.5.x",
    verified: "confirmed",
    citations,
    ...overrides,
  };
}

/**
 * A claim only the AI-compiled web digest makes. Always unverified: it mixes
 * in PoE1 mechanics and pre-0.5.5 rules, so nothing rests on it alone.
 */
export function digestSource(note: string): SourceRef {
  return {
    sourceDoc: "community-digest-0.5.5",
    asOfPatch: "0.5.5",
    verified: "unverified",
    note,
  };
}

/** Parses `"<youtubeId>@mm:ss"` (or `h:mm:ss`) into a timestamped link. */
export function citationUrl(citation: string): { href: string; label: string } | null {
  const at = citation.lastIndexOf("@");
  if (at <= 0) return null;
  const id = citation.slice(0, at);
  const stamp = citation.slice(at + 1).split(/[–-]/)[0];
  const parts = stamp.split(":").map(Number);
  if (parts.length < 2 || parts.some((n) => !Number.isFinite(n))) return null;
  const seconds = parts.reduce((acc, n) => acc * 60 + n, 0);
  return { href: `https://youtu.be/${id}?t=${seconds}`, label: stamp };
}

/**
 * A 1.0 endgame fact that dated 1.0 pages agree on (Dec 2026). The note names
 * them. Pass `verified: "unverified"` when only one page backs the claim.
 */
export function guides10Source(note: string, overrides: Partial<SourceRef> = {}): SourceRef {
  return {
    sourceDoc: "guides-1.0",
    asOfPatch: "1.0",
    verified: "confirmed",
    note,
    ...overrides,
  };
}

/**
 * A fact from the owner's 1.0 research (docs/plans/research-1-0.md, 2026-12-24). Shown at the owner's request without
 * opening the pages the note names, so the note says so.
 */
export function research10Source(note: string, overrides: Partial<SourceRef> = {}): SourceRef {
  return guides10Source(`${note} From research done 2026-12-24; the pages weren't opened to check the quotes.`, overrides);
}

/** A fact read from 1.0 game data (PoE2DB, or Path of Building at the pinned commit). The note says where and when. */
export function gameData10Source(note: string, overrides: Partial<SourceRef> = {}): SourceRef {
  return { sourceDoc: "game-data-1.0", asOfPatch: "1.0", verified: "confirmed", note, ...overrides };
}

/** GGG's 1.0.0c patch notes (posted Dec 17, 2026). */
export const PATCH_1_0_0C_URL = "https://pathofexile2.com/community/post/12865";

/** A fact read straight from GGG's own 1.0.x patch notes. The note names the post and the check date. */
export function ggg10Source(asOfPatch: string, note: string, overrides: Partial<SourceRef> = {}): SourceRef {
  return {
    sourceDoc: "patch-notes-1.0",
    asOfPatch,
    verified: "confirmed",
    note,
    ...overrides,
  };
}

/**
 * The dated 1.0 tier lists behind the F13 re-rank (docs/plans/f13-proposal.md §1), all fetched 2026-12-18 UTC.
 * Keys match the proposal's source ids.
 */
export const TIER_LISTS_10 = {
  S1: { name: "TimeSaver.gg 1.0 experience ladder tier list (Dec 17)", url: "https://timesaver.gg/guides/poe-2/tier-list" },
  S2: { name: "ConquestCapped 1.0 class tier list (Dec 12)", url: "https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/" },
  S3: { name: "Mobalytics 1.0 league starter tier list", url: "https://mobalytics.gg/poe-2/tier-list" },
  S5: { name: "ConquestCapped Infiltrator and Assassin guides (Dec 10)", url: "https://conquestcapped.com/guides/path-of-exile-2/infiltrator-ascendancy/" },
  S6: { name: "ConquestCapped 1.0 farming tier list (Dec 12)", url: "https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/" },
  S7: { name: "Maxroll 1.0 endgame farming tier list (Dec 17)", url: "https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list" },
  S8: { name: "PlayerAuctions 1.0.0c currency farming guide (Dec 17)", url: "https://www.playerauctions.com/path-of-exile-2-guide/tips-guides/best-currency-farming-guide/" },
} as const;
export const TIER_LISTS_10_FETCHED = "2026-12-18";

/** A rough 1.0 tier or starter rank taken from the dated tier lists above. The note names them and the fetch date. */
export function tierList10Source(ids: (keyof typeof TIER_LISTS_10)[], reason: string): SourceRef {
  const names = ids.map((id) => TIER_LISTS_10[id].name).join("; ");
  return guides10Source(`${reason} Rough 1.0 rank from ${names}; fetched ${TIER_LISTS_10_FETCHED}.`, {
    verified: ids.length > 1 ? "confirmed" : "unverified",
  });
}
