# poe2-ui

Skills for designing and reviewing the [PoE2 Endgame Companion](https://poe2-companion.demonad.workers.dev/).

| Skill | Use it for |
|---|---|
| poe2-site-rules | Stack, tokens, hard constraints, how to verify a change |
| ui-type-and-space | Fonts, type scale, spacing, tables, mobile layout |
| ui-depth-and-wow | Polish, hierarchy, accent use, motion, states |
| ui-design-critique-loop | 3 options, screenshots, critique, fix, recommend |
| web-interface-guidelines | UI code review against Vercel's rules |
| vercel-react-best-practices | React / Next.js performance, scoped to a static export |
| vercel-react-view-transitions | Card-to-page morphs, list reorders, directional navigation; user-triggered only |

Enabled for this repo in `.claude/settings.json`; the marketplace is `.claude-plugin/marketplace.json`, read from the repo's default branch on GitHub. Enabling doesn't install it: after trusting the folder, each person installs it once from the repo root:

```bash
claude plugin install poe2-ui@poe2-companion --scope project
```

Then run `/reload-plugins` or start a new session.

Try: "Redesign the character page overview", "Make the farm dashboard less generic", "Review the checklist page UI".

## Sources
- vercel-labs/agent-skills @ 18e8440 (MIT, per its skill frontmatter)
- vercel-labs/web-interface-guidelines @ 434b7f9 (MIT, license included)

Works with [Impeccable](https://github.com/pbakaus/impeccable) if you have it installed (optional, not bundled).
