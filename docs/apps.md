# How the apps are built

## Layout

```
index.html                landing page that links to the five apps
<language>/
  server.js               minimal static server for public/ plus the CSV (no dependencies)
  package.json            npm start -> node server.js
  <dictionary>.csv        the word list (see data.md)
  public/index.html       page, settings, card, buttons, pronunciation guide
  public/app.js           all behavior
  public/style.css        styles; each app has its own accent colour
```

The four language apps are near-copies of each other. They differ in field names, rendering of the answer side, voice choice and the pronunciation guide. **A change to shared behavior (modes, buttons, keys, saved progress) has to be made in all four `public/` folders, and in the PSAT app (see below).**

The Hungarian app uses themed lists (`listsEl`, `w.list`) where the others use levels (`levelsEl`, `w.level`), and it has a **Select all lists** link.

## PSAT app

`psat/` is built from the same code but is not a language app, so it differs more:

```
psat/
  server.js               serves public/ plus both CSVs
  psat-words.csv          vocabulary (see data.md)
  psat-word-parts.csv     prefixes, roots and suffixes
  public/                 index.html, app.js, style.css
```

- **No audio** and no pronunciation guide: no Auto-play box, no 🔊 buttons, no S key.
- **Show on front** has five boxes: Word, Definition, Synonym, Antonym and Word parts. A word card puts one checked side on the front, chosen at random, and lists the other sides it has on the back, with the sample sentence at the bottom. Word parts adds the prefix, root and suffix cards, which show the part on the front and its meaning, a note and sample words on the back.
- Not every word has a good synonym or antonym. A word is only shown on sides it has, so with only Synonym checked, words without a synonym leave the deck. The status line counts the cards in play. If no card matches, the card says so.
- The levels are Foundational, Intermediate and Advanced. Each level checkbox shows its number of words and word parts.
- The card grows to fit the back side: the two faces share one grid cell instead of being absolutely positioned in a fixed-height card.

## Settings checkboxes

Settings are saved in `localStorage` and applied on load. Browsers also restore checkbox states by position when a page comes back from history or after a mobile browser reloaded a background tab. The level checkboxes are created by script, so the positions do not line up and a level's state could land on **Auto-play** or **Spaced repetition** (in the PSAT app, on **Show on front** or **Spaced repetition**). All checkboxes therefore have `autocomplete="off"`. As a fallback, a `pageshow` handler (`restoreCheckboxes` in `app.js`) puts the saved settings back.

## Ports

| App | Port |
|---|---|
| Mandarin | 3000 |
| French | 3001 |
| Spanish | 3002 |
| Hungarian | 3003 |
| PSAT | 3004 |

`PORT=8080 npm start` overrides it. Each app runs on its own, so locally the house icon (`../`) just reloads the same app; it links to the landing page only on GitHub Pages.

## Audio

The PSAT app has no audio. The language apps use the browser's Web Speech API for speech. Each one picks a voice for its language and shows it in the **Audio** box:

- **Mandarin:** prefers `zh-TW` (for example Mei-Jia on macOS), then `zh-CN`, then any other `zh` voice except Hong Kong ones.
- **French:** `fr-FR` (for example Thomas).
- **Spanish:** `es-ES` (for example Jorge or Mónica).
- **Hungarian:** `hu-HU` (for example Mariska or Tünde).

**Limitations:**

- Audio quality and the available voices depend on the operating system and browser.
- Mandarin text-to-speech can misread characters with more than one reading (for example 中 zhōng / zhòng). The pinyin on the card is correct.
- French cards are read on their own, so liaison with a following word is not heard.
- Chrome blocks speech until you have interacted with the page, so auto-play may skip the first card after a reload.
- Chrome's speech can stop working without an error after the browser has been running for weeks. Incognito windows share the same process, so they are silent too. Quitting Chrome completely (⌘Q) and reopening it fixes it. On macOS, `say "test"` in a terminal checks whether system speech works.
