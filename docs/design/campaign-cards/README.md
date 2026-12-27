# Campaign cards: Obsidian Stained Glass

The style rules, picture prompts and source art for the 26 campaign reward cards. All 26 are live on the site: the pictures are in `apps/web/public/images/reliquary/`, the card is `components/reliquary/ReliquaryCard` (see "Reliquary card" in `apps/web/DESIGN.md`). This folder is the record of how the pictures were made, for redoing one or adding a card.

## How a card gets made

1. Paste the card's prompt into Gemini, in a new chat, with `prompts/img/wolf.jpg` and `prompts/img/moon-woman.jpg` attached, and ask for the largest size.
2. Check the picture (below). If it misses, send a complete corrected prompt. After two misses on one card, change the subject.
3. Keep the original under `uploads/<card number>.jpg`, then crop and export it for the site.

**Never draw the art in code, SVG or Blender.** Rounds 1 to 3 tried and were rejected (Addy, 2026-12-26).

**A picture passes when:** the subject reads at 160 px wide; the gold lines and glass match Beira and Oriana side by side; the colours follow the rules below; there is no text or Gemini mark in the window; nothing important sits under the arch or the top-left corner.

## Style rules

- **Colour:** black, smoke, amber, gold and bronze. Three exceptions, each on one card only: cold blue `#86ccf7` (Beira), fire red `#cf4524` (Blackjaw), lightning yellow `#ffe23d` (Garukhan Shrine).
- **Card:** 2:3, drawn in 200 × 300 units. Gold frame, arched window, gold notched nameplate. The bonus sits in its own black corner pane, and the arch line stops at it. Gold tick when won.
- **Not won:** the same picture unlit, in smoke and dull silver, made from the won picture.
- **Win:** about 2 seconds. Panes light from the middle, then the leadwork, then the bonus and tick. A tap skips it; reduced motion shows the finished card at once.
- **Text is live, never in the picture.** EB Garamond names, Inter for the rest, nothing under 12 px. Buttons at least 44 px.
- **Original art only:** nothing copied from Path of Exile or any other game, and no real culture's tattoos on Three Tattoos.
- **Files:** each won picture under 200 KB.

## Prompts

`prompts/build.py` holds the prompt template and the subjects for cards 6 to 24. `(cd prompts && python3 build.py)` writes `prompts/index.html`, a page with a Copy button per prompt (not committed: it embeds the fonts).

## Source art

- `prompts/img/`: the two style pictures attached to every prompt.
- `art/1.png`, `art/25.png`: Beira and Oriana. Their originals (450 × 560) are the only source.
- `uploads/`: the Gemini originals for cards 2, 3, 4, 5 and 26.

The originals for the other cards are not in the repo. The first build tools and the preview page are on the branch of the closed PR #166.
