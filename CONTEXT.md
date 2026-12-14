# Context

Shared vocabulary for this repo.

## Health check

One judgement about a character that the app can settle from its data: **fine**, **needs-work** or **unknown**. There are six: fire, cold, lightning and chaos resistance, largest hit, and damage. A check is `unknown` when the source did not report what it needs, or when a grade range straddles the B/C line; it is never rounded to fine or needs-work. Rules live in `packages/core/src/health`.

## Constellation

The character's six health checks drawn as stars in an original star-and-line figure, one per base class (all ascendancies of a class share it) with a generic fallback, behind the verdict plate. Fine is a bright star, needs-work a dim point, unknown a hollow ring. Small sparks mark ailment immunities, only when proven. Tapping a star opens its value, problem and next step. A star flares once when a re-import turns its check from needs-work to fine.

## Best item

The item builder's **Best** plan for a slot: every affix line chosen fresh on the chosen base, each at the top tier of its best choice (no item-level limit), ordered by the player's defence/offence share and, by default, by the resistances the character is still short of. It is a plan to trade for or craft towards, not a promise that the item exists. The plan states the item level it needs, and counts every line at the lowest roll of its range.

## Next step

The item builder's **Next step** plan for a slot: the equipped item with one or two lines changed, the changes worth making first (a line that closes a missing resistance, then an open line, then a higher tier of a line the item's own item level reaches). Everything else on the item stays as it is. A corrupted item, a unique or an empty slot has nothing to edit, so its plan is a replacement and says so.
