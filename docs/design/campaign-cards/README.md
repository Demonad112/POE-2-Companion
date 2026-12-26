# Campaign cards: Obsidian Stained Glass

26 collectable cards, one per permanent campaign reward. **Design work only: nothing here is used by the site yet.**

| | |
|---|---|
| Done | Acts 1 and 6, 7 cards: Beira 1, The Crowbell 2, King in the Mists 3, Una's Lute 4, Candlemass 5, Oriana 25, Doryani 26 |
| Next | Act 2 pictures: Kabala 6, Relic Altar 7, Final Letter 8, Garukhan Shrine 9 |
| Then | Acts 3 to 5 (cards 10 to 24), then rebuild the cards as site components |
| Not decided | Whether the set goes on the site, and where |

Open `page/index.html` in a browser to see the set. Private live copies (only Addy can open them): [round 4 page](https://claude.ai/artifact/LNe8sNExZYrify7iPWwdJX), [prompts with copy buttons](https://claude.ai/artifact/3mWHzYVh2aa885K3YgKYd8), [approved hand and binder design](https://claude.ai/artifact/YTAvpTjjSbR4bJUGsNMnju).

## How a card gets made

1. Addy pastes a prompt from `prompts/index.html` into Gemini, with `prompts/img/wolf.jpg` and `moon-woman.jpg` attached, and uploads the picture.
2. Check the picture (below). If it misses, send a complete corrected prompt. After two misses on one card, change the subject.
3. Save it as `uploads/<card number>.jpg`, add a line to `CROP` in `src/crop.py` and a card to `src/build.py`, then build.

**Never draw the art in code, SVG or Blender.** Rounds 1 to 3 tried and were rejected. Claude can't paint these; if a picture is missing, wait for it.

**A picture passes when:** the subject reads at 160 px wide; the gold lines and glass match Beira and Oriana side by side; the colours follow the rules below; there is no text or Gemini mark in the window; nothing important sits under the arch or the top-left corner.

## Style rules

- **Colour:** black, smoke, amber, gold and bronze. Three exceptions, each on one card only: cold blue `#86ccf7` (Beira), fire red `#cf4524` (Blackjaw), lightning yellow `#ffe23d` (Garukhan Shrine).
- **Card:** 2:3, drawn in 200 × 300 units. Gold frame, arched window, gold notched nameplate. The bonus sits in its own black corner pane, and the arch line stops at it. Gold tick when won.
- **Not won:** the same picture unlit, in smoke and dull silver. It is made from the won picture.
- **Win:** about 2 seconds. Panes light from the middle, then the leadwork, then the bonus and tick. A tap skips it; reduced motion shows the finished card at once. Dragging moves the light.
- **Text is live, never in the picture.** EB Garamond names, Inter for the rest, nothing under 12 px. Buttons at least 44 px. Tucked cards show at least 44 px.
- **Original art only:** nothing copied from Path of Exile or any other game, and no real culture's tattoos on Three Tattoos.
- **Files:** each won picture under 200 KB.

## Build and check

Run from this folder. Needs `pip install scipy scikit-image pillow numpy` and the repo's `npm ci`.

```bash
mkdir -p page/img work
python3 src/crop.py uploads         # uploads/*.jpg -> art/<n>.png (all uploaded cards)
python3 src/art.py 1 2 3 4 5 25     # art/*.png -> page/img/*-lit.webp, *-off.webp, src/maps.json
bash src/all.sh                     # page/index.html, screenshots in work/, checks; prints "all passed"
(cd prompts && python3 build.py)    # prompts/index.html
```

- `art.py` updates only the cards you name. Leave 26 out unless you mean to redo it: its committed picture came from a crop about a pixel different.
- `CHROMIUM=/path/to/chromium` picks the browser. `all.sh` finds the cloud one by itself.
- `art/1.png` and `art/25.png` are kept because their originals (450 × 560) are the only source. The other crops come from `uploads/`.
- `crop.py` shrinks cards 3 and 4 to 88% so the corner pane covers less, and mirrors the picture's edges into the gap. It turns blue casts to smoke.
- `src/old.js` drew the "before" pictures (`page/img/*-old.webp`) from a design canvas that isn't in the repo.

`data/` lists all 26 cards: `campaign-cards.json` has the ids, `campaign-cards-catalog.json` the reward text and the choices. If they disagree with `apps/web/src/data/campaign.ts`, that file wins.

## Known gaps

- Never tried on a real phone.
- Cards say "+2 passive points"; `campaign.ts` says "weapon set passive points". Settle the wording before the cards go on the site.
- `ICON` in `src/page.html` has no charm slot, mana or wild icon, and Wild cards (11, 17, 19, 20) aren't built. Act 2 needs the charm slot icon.
- The page is a preview. Rebuild it as components for the site: its inline script doesn't fit the site's security policy. Won cards aren't saved.
- The King's left antler is partly behind the corner pane. The "before" pictures have text under 12 px on a phone.
