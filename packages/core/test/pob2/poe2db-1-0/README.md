# PoE2 1.0 reference builds (poe2db)

Five Path of Building 2 export codes the repository owner supplied on 2026-12-17, with the poe2db.tw page for each. Each `*.code.txt` is the pasted code, byte for byte, plus a trailing newline. The codes are the source of truth; the table below was read from each decoded XML and checked against the title on its poe2db page.

The same builds, re-saved at each PoB pin since 0.27.0 (#127) and so not byte copies, live in `../../reference/poe2db-<name>/code.txt` with their PoB oracles; `../../offence-accuracy.test.ts` uses them. The `/builds` page lists all five (`apps/web/src/data/starterBuilds.ts`, F13), and `apps/web/test/starterBuilds.test.ts` checks each row has its file here.

| File | Class | Ascendancy | Level | Main skill | Tree | poe2db |
|---|---|---|---:|---|---|---|
| `shadow-fire-trap-22.code.txt` | Shadow | none | 22 | Fire Trap | 1_0 | [QAHbeipJUr](https://poe2db.tw/pob/QAHbeipJUr) |
| `smith-of-kitava-shield-wall-99.code.txt` | Warrior | Smith of Kitava | 99 | Shield Wall | 1_0 | [pFdvfbhsS5](https://poe2db.tw/pob/pFdvfbhsS5) |
| `lich-despair-96.code.txt` | Witch | Lich | 96 | Despair | 1_0 | [bQavefzEUo](https://poe2db.tw/pob/bQavefzEUo) |
| `lich-essence-drain-96.code.txt` | Witch | Lich | 96 | Essence Drain | 1_0 | [eSxoQxveYs](https://poe2db.tw/pob/eSxoQxveYs) |
| `oracle-detonate-dead-90.code.txt` | Druid | Oracle | 90 | Detonate Dead | 1_0 | [ekmlh9E7K0](https://poe2db.tw/pob/ekmlh9E7K0) |

All five are PoE2 1.0 builds: every spec has `treeVersion="1_0"` (the `<Build targetVersion="0_1">` attribute is PoB2's own format version, not the game patch). Main skill is the first gem of the `mainSocketGroup` skill group.

poe2db titles each page `Level N <main skill> <ascendancy> [1_0]`, and all five titles match the decoded code. The Despair Lich page's Life (1,297) and DPS (2,476,731) also match the code's exported PlayerStats.
