import { metaBuilds } from "@/data/metaBuilds";
import { LIVE_PATCH } from "@/lib/constants";
import { lineLabel, newestPatch, predatesLine } from "@/lib/patch";
import type { MetaBuild } from "@/lib/types";

/**
 * Meta builds split by whether they were written for the live league line. A meta list is the most patch-bound content
 * on the site: once 1.0 is live, a 0.5 playrate is not a recommendation. Rows from an earlier line are demoted rather than
 * deleted: they leave the home counts and search, and the Builds tab shows them under a notice, last.
 */
export interface MetaBuildSplit {
  current: MetaBuild[];
  older: MetaBuild[];
}

export function splitMetaBuilds(builds: readonly MetaBuild[], livePatch: string): MetaBuildSplit {
  const current: MetaBuild[] = [];
  const older: MetaBuild[] = [];
  for (const b of builds) (predatesLine(b.source.asOfPatch, livePatch) ? older : current).push(b);
  return { current, older };
}

/** The shipped list against this build's `LIVE_PATCH`. */
export const META_BUILDS: MetaBuildSplit = splitMetaBuilds(metaBuilds, LIVE_PATCH);

/**
 * The Dashboard's Builds tab (B4). With no meta for the live line, a "0" count would read as "no builds", so the tab
 * drops its count and names the older line instead ("Meta builds (0.5.x)"); with current rows it counts only those.
 */
export function metaBuildsTab(split: MetaBuildSplit): { label: string; count?: number; olderLine: string | null } {
  const newestOlder = newestPatch(split.older);
  const olderLine = newestOlder ? `${lineLabel(newestOlder)}.x` : null;
  if (split.current.length === 0 && olderLine) return { label: `Meta builds (${olderLine})`, olderLine };
  return { label: "Meta builds", count: split.current.length, olderLine };
}
