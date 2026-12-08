import { metaBuilds } from "@/data/metaBuilds";
import { LIVE_PATCH } from "@/lib/constants";
import { predatesLine } from "@/lib/patch";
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
