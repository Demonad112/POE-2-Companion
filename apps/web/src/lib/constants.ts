import { readDataVersion } from "@poe2/core";
import dataVersion from "../../../../packages/data/generated/version.json";

/** The game patch the shipped data was extracted from (generated/version.json), so the label cannot drift from the data. */
/** The shipped data version, echoed in each analysis stamp (GF1 item 9). Null if version.json is malformed. */
export const SHIPPED_DATA_VERSION = readDataVersion(dataVersion);
export const CURRENT_PATCH: string = (dataVersion as { gameVersion?: string }).gameVersion ?? "1.0.0";
/**
 * The patch players are on. Defaults to the data's patch; set `NEXT_PUBLIC_LIVE_PATCH` (e.g. `1.0.0`) when a new
 * league line launches before the content is re-checked, and every row written for an older line is labelled.
 */
export const LIVE_PATCH: string = process.env.NEXT_PUBLIC_LIVE_PATCH?.trim() || CURRENT_PATCH;
/**
 * Patch-day switch. True when a new patch is live but the data has not been updated yet: the banner then says
 * "New patch: some data may be outdated" and links to What's new. Ships as false; set the build variable
 * `NEXT_PUBLIC_DATA_MAY_BE_OUTDATED=1` and rebuild to turn it on without a code change.
 */
export const DATA_MAY_BE_OUTDATED: boolean = parseFlag(process.env.NEXT_PUBLIC_DATA_MAY_BE_OUTDATED);
/**
 * Every league players can be on, newest first. The first one is the trade league, so it must match the trade site's
 * league name exactly. 1.0 (2026-12-11) launched Conquerors of Wraeclast; Standard is listed second for characters
 * outside the challenge league.
 * Override at build time with `NEXT_PUBLIC_LEAGUES="New League,Older League"` (comma-separated, newest first).
 */
export const LEAGUES: readonly string[] = parseLeagues(process.env.NEXT_PUBLIC_LEAGUES) ?? ["Conquerors of Wraeclast", "Standard"];

/** `1`, `true`, `yes` (any case) are on; anything else, or unset, is off. */
export function parseFlag(raw: string | undefined): boolean {
  return /^(1|true|yes)$/i.test(raw?.trim() ?? "");
}

/** A comma-separated league list, trimmed and de-duplicated; null when nothing usable is given. */
export function parseLeagues(raw: string | undefined): string[] | null {
  const names = [...new Set((raw ?? "").split(",").map((s) => s.trim()).filter(Boolean))];
  return names.length ? names : null;
}
export const TRADE_LEAGUE: string = LEAGUES[0];
/**
 * Which listings a prefilled trade2 search shows. `online` is the value confirmed on the live site (2026-11-02);
 * `tradeStatusOrDefault` falls back to it for anything else, so a bad value never reaches a link.
 */
export const TRADE_STATUS: string = "online";
export const LEAGUE_LABEL = LEAGUES.join(" · ");

export const MECHANIC_LABELS: Record<string, string> = {
  breach: "Breach",
  abyss: "Abyss",
  delirium: "Delirium",
  ritual: "Ritual",
  expedition: "Expedition",
};

/**
 * Five mechanics needing five distinguishable hues.
 *
 * These reuse the damage-type palette rather than introducing a second
 * categorical scale. That palette is the only one in this project validated
 * against BOTH surfaces (six checks: chroma floor and pairwise
 * separation among them), and a mechanic chip has the same job a damage-split
 * segment does: be told apart at a glance. Naming a mechanic after a damage
 * type is a coincidence of the token names, not a claim about the game — the
 * chips carry their mechanic's name as text, so the colour never has to
 * carry the meaning alone.
 *
 * The text is the hue mixed toward white: on its own /20 fill the plain
 * --dmg-* step fails AA at chip size. Each percentage is the least lightening
 * that keeps 4.6:1 on the row and on its hover overlay (audit A11Y-01).
 * Breach was 90% (3.3:1) until CD1: a page-wide canvas had hidden it from axe.
 * v2 (PR 2): data panels moved to the lighter --card fill, so breach 70→60% and ritual 80→65%.
 */
export const MECHANIC_COLORS: Record<string, string> = {
  breach: "bg-chaos/20 text-[color-mix(in_srgb,var(--dmg-chaos)_60%,white)] border-chaos/40",
  abyss: "bg-physical/20 text-[color-mix(in_srgb,var(--dmg-physical)_85%,white)] border-physical/40",
  delirium: "bg-cold/20 text-[color-mix(in_srgb,var(--dmg-cold)_85%,white)] border-cold/40",
  ritual: "bg-fire/20 text-[color-mix(in_srgb,var(--dmg-fire)_65%,white)] border-fire/40",
  expedition: "bg-lightning/20 text-[color-mix(in_srgb,var(--dmg-lightning)_90%,white)] border-lightning/40",
};

export const ROADMAP_PHASE_LABELS: Record<string, string> = {
  "campaign-end": "Campaign End",
  "precursor-fortress": "Precursor Fortress",
  "arbiter-of-ash": "Arbiter of Ash",
  "t11-checkpoint": "T11 Gearing Checkpoint",
  "arbiter-of-divinity-loop": "Arbiter of Divinity — 2 kills = full Atlas",
  "full-tree": "Full Atlas Tree",
  "masters-and-mechanics": "Masters & League Quest Chains",
  "juiced-farming": "Juiced Farming Loop",
};

/**
 * The instant 1.0 starts, from `NEXT_PUBLIC_LAUNCH_AT` (ISO 8601 with a zone, e.g. `2026-12-11T19:00:00Z`).
 * Null when unset or unparseable: the launch strip then does not render. Only an instant with an explicit
 * `Z` or offset is accepted, so a bare local time can never be read in the build machine's zone.
 */
export const LAUNCH_AT: number | null = parseLaunchAt(process.env.NEXT_PUBLIC_LAUNCH_AT);

export function parseLaunchAt(raw: string | undefined): number | null {
  const s = raw?.trim() ?? "";
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/i.test(s)) return null;
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : null;
}
