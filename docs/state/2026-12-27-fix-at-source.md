# Fix at source

- **Done:** Fix at source, #174: "Lessons" in `AGENTS.md`, so a repeatable mistake becomes a check or a trial rule in the same PR. `scripts/check-claude-setup.mjs` replaces the bare settings parse and covers three past ones: unparsable settings, plugins that cloud sessions skip, and session links in settings, commits and PR text.
