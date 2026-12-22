# Project skills

Skills for designing and reviewing the [PoE2 Endgame Companion](https://poe2-companion.demonad.workers.dev/). Claude Code loads them from `.claude/skills/` in every session in this repo, cloud or local.

| Skill | Use it for |
|---|---|
| poe2-site-rules | Stack, tokens, hard constraints, how to verify a change |
| web-interface-guidelines | UI code review against Vercel's rules |
| vercel-react-best-practices | React / Next.js performance, scoped to a static export |

Type, spacing, depth, motion and polish rules are in `apps/web/DESIGN.md` and `apps/web/TASTE.md`, not in a skill.

## Sources
- vercel-labs/agent-skills @ 18e8440 (MIT, per its skill frontmatter)
- vercel-labs/web-interface-guidelines @ 434b7f9 (MIT, license included)

Works with [Impeccable](https://github.com/pbakaus/impeccable) if you have it installed (optional, not bundled).
