/**
 * The newest patch the guide content was checked against, by hand. Its own file so client components can read it
 * without the rest of the data status list. `scripts/pob2/freshness.mjs` reads it from here.
 */
export const CHECKED_GAME = {
  patch: "1.0.0c",
  hotfix: 5,
  checkedOn: "2026-12-19",
} as const;

/** Where those patch notes are. Apart from CHECKED_GAME, so pages that only name the patch don't ship the links. */
export const CHECKED_SOURCES = {
  patchUrl: "https://pathofexile2.com/community/post/12865/comment/16932",
  hotfixUrl: "https://pathofexile2.com/community/post/15409",
} as const;
