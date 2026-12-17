/**
 * The userscript's header matches the local dev server too, so a hand-off can be tried against `next dev`. The copy a
 * production build serves at /tools/ leaves those lines out: an installed script has no business on whatever a user
 * runs on localhost:3000. Pure, so test/userscriptBuild.test.ts can check it.
 */

const DEV_MATCH = /^\/\/ @match\s+https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/.*\r?\n/gm

/** @param {string} source the userscript as written in tools/userscript/ */
export function stripDevMatches(source) {
  return source.replace(DEV_MATCH, '')
}
