# Context

Shared vocabulary for this repo.

## Health check

One judgement about a character that the app can settle from its data: **fine**, **needs-work** or **unknown**. There are six: fire, cold, lightning and chaos resistance, largest hit, and damage. A check is `unknown` when the source did not report what it needs, or when a grade range straddles the B/C line; it is never rounded to fine or needs-work. Rules live in `packages/core/src/health`.

## Constellation

The character's six health checks drawn as stars in an original star-and-line figure, one per base class (all ascendancies of a class share it) with a generic fallback, behind the verdict plate. Fine is a bright star, needs-work a dim point, unknown a hollow ring. Small sparks mark ailment immunities, only when proven. Tapping a star opens its value, problem and next step. A star flares once when a re-import turns its check from needs-work to fine.
