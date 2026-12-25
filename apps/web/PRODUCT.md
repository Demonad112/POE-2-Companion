# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

1. **Fresh-to-mid endgame players (primary).** Just past the campaign, working through maps and the Atlas, unsure what to do next or why the character feels weak. They want a short answer and the reason behind it, not a wiki.
2. **Experienced min-maxers (secondary).** Already live in Path of Building and poe.ninja; they want a fast, honest second opinion and ranked upgrades they can check against their own numbers.
3. **Brand-new players (tertiary).** Still in or before the campaign; served by the Campaign guide (every permanent reward, act by act). Start here and the starter build guides are hidden, not deleted (`src/lib/pageAvailability.ts`).

## Product Purpose

An unofficial Path of Exile 2 endgame companion. Paste a Path of Building 2 code (or a build-site link) and get a graded, evidence-backed read of the character: defence, damage, gear, gems, and the top fixes ranked. Around that sit the progression tools: an endgame checklist, an Atlas tree planner, a farming dashboard, boss notes, campaign guide and meta builds. Success is a player who knows their next action and why, in a line or two, and trusts the numbers behind it.

## Positioning

Three things together that poe.ninja, Maxroll, poe2db or PoB itself do not claim:

- **Every figure is labelled by where it came from:** observed, PoB-simulated, derived, nominal or unknown, with sources reconciled and the method published (`/methodology`).
- **Fixes are ranked by gain per unit of cost,** so a free fix outranks an equal one that costs currency.
- **No account, no server state:** analysis runs in the browser; progress lives in `localStorage`.

## Operating Context

- **Second monitor mid-session:** open on desktop beside the running game, read in glances between actions.
- **Phone between maps:** mobile is first-class (mobile tab bar, installable PWA, offline service worker).
- Inputs come from PoB2 codes, PoB2-app exports, and links from pobb.in, Maxroll, poe2db, Pastebin and Rentry. poe.ninja URL import is currently paused.
- Patch-driven: guide rows carry `asOfPatch`; patch day flips build-time switches (live patch, leagues, data-may-be-outdated banner, launch strip). Rows from an older league line are labelled "Written for <patch>" rather than hidden.

## Capabilities and Constraints

- Next.js static export served by a Cloudflare Worker; the Worker only handles short share links, the error beacon, the build-site link proxy and 404s.
- All analysis logic lives in `@poe2/core`; the web app renders its result and holds none of its own.
- Game data is pre-generated and version-pinned (`packages/data/generated/version.json`); the browser PoB engine refuses codes whose passive tree differs from the shipped data.
- Strict CSP with build-time hashes; fonts are self-hosted.
- User modes already exist: compact mode, sky dim, effects tier, returning-visitor state.
- Terminology: grade, largest hit, EHP (reported, never led with), findings, headroom, reconciliation, Atlas, pinnacles.

## Brand Commitments

- **Unofficial:** Path of Exile 2 is a trademark of Grinding Gear Games; the site is not affiliated with or endorsed by them, and says so. No GGG logos or official art presented as the product's own.
- **Atlas constellation sky (strong preference, keep wherever possible):** the star/constellation background (`ConstellationSky`, `Astrolabe`) stays, or is replaced only by something very close to it.
- **Black and gold (preferred, not binding):** the owner likes the current black-and-gold palette; it may evolve but is the default to preserve.
- Name in use: "PoE2 Endgame Companion" (short: "PoE2 Companion"). The motto "Stay Sane Exile" exists on the home hero; not confirmed as binding.
- Voice in shipped copy: plain, direct, short ("what to do next and why, in a line or two"); numbers are never typed in by hand where they can be counted from data.

## Evidence on Hand

- Methodology page and `src/data/methodology.ts`: how the grade, largest hit, findings ranking and source labels work.
- Hand-written guide data with `SourceRef` + `asOfPatch` per row (`src/data/*.ts`): bosses, atlas, roadmap, strategies, meta builds, campaign.
- Real PoB reference codes and golden outputs under `packages/core/test/reference/` and `test/golden/`.
- Assets: app icons, maskable icon, OG cover (`public/images/og-cover.jpg`), vendored fonts.
- **Absent, must not be fabricated:** testimonials, user counts, endorsements, press, accuracy benchmarks against other tools.

## Product Principles

1. **Answer first, reason second:** the next action and why, in a line or two; depth on demand.
2. **Never overstate certainty:** every number carries its source label; unknown is said as unknown; averages like EHP are never the headline.
3. **Cost-aware advice:** rank by gain per cost so the free fix comes first.
4. **Readable at a glance, mid-game:** on a second monitor or a phone between maps.
5. **The player's data stays the player's:** no account, local-first, shares are opt-in and expire.

## Accessibility & Inclusion

Shipped baseline to preserve: skip link, `prefers-reduced-motion` handling across effects, user-selectable effects tier and sky dim, compact mode, 44px minimum touch targets on key controls. No formal WCAG target has been set (open decision).
