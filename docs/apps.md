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
  public/sw.js            service worker for offline use (see Offline use below)
  public/manifest.json    web app manifest, so the app can be installed to a home screen
  public/*.png            app icons (192, 512 and the 180 px Apple touch icon)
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
  public/                 the same files as a language app
```

- **No audio** and no pronunciation guide: no Auto-play box, no 🔊 buttons, no S key.
- **Show on front** has five boxes: Word, Definition, Synonym, Antonym and Word parts. A word card puts one checked side on the front, chosen at random, and lists the other sides it has on the back, with the sample sentence at the bottom. Word parts adds the prefix, root and suffix cards, which show the part on the front and its meaning, a note and sample words on the back.
- Not every word has a good synonym or antonym. A word is only shown on sides it has, so with only Synonym checked, words without a synonym leave the deck. The status line counts the cards in play. If no card matches, the card says so.
- The levels are Foundational, Intermediate and Advanced. Each level checkbox shows its number of words and word parts.
- The card grows to fit the back side: the two faces share one grid cell instead of being absolutely positioned in a fixed-height card.
## Offline use

All five apps are small PWAs that work offline and can be installed to a phone's home screen, each as its own app. `sw.js` is a service worker that saves the page, script, styles, icons and word list on the first visit and serves them **cache first**, so the saved copy is used even when online. Settings and progress are in `localStorage` and need no network. Saved sizes: Spanish ~0.9 MB, Mandarin ~0.3 MB, French ~0.26 MB, PSAT ~0.19 MB, Hungarian ~0.1 MB.

On GitHub Pages all apps share one origin, so they share Cache Storage. Each worker's scope is its own folder, and its caches are named `<app>-<version>`; when it activates it only deletes old caches with its own prefix. The `sw.js` files differ only in that prefix and the CSV list.

- **Version.** `sw.js` contains `const VERSION = '__VERSION__'`. It is stamped when served: the deploy workflow uses the date and short hash of the last commit that touched the app's folder (for example `2026.12.16-857c19b`), and `server.js` uses `dev-` plus a hash of the served files. Nobody bumps it by hand, and a change to one app doesn't make the others download again.
- **Updates.** A new version makes the browser install the worker again. It downloads every file into a new cache, bypassing the HTTP cache, deletes the old cache and takes over. The page then reloads itself once; settings and progress come back from `localStorage`. The browser checks for a new `sw.js` each time the app is opened online, so phones pick up a deploy the next time they open it.
- **Footer.** A collapsed **Use offline** note (tap to open) explains installing; the language apps add how to get the voice offline. Below it the page always shows `Version … · saved for offline use`, asked from the active worker. Compare it with the deploy log (**Stamp offline versions** step) to check a phone has the new version. Space and Enter are ignored by the card shortcuts while the note's toggle has focus.
- **Installing.** iPhone: Safari → Share → Add to Home Screen. Android: Chrome menu → Add to Home screen / Install app. On iPhone this matters for progress: Safari can clear a site's storage after 7 days without a visit, home screen apps are exempt. On Android it is optional; the app calls `navigator.storage.persist()`, which Chrome is more likely to grant for installed apps.
- **Audio offline** depends on the device having the voice, not on the app: iPhone voices are on the device, on Android the language's voice data must be downloaded in the text-to-speech settings. Desktop Chrome also lists online-only voices (for example "Google español"); the apps don't yet prefer local voices (`voice.localService`).
- In standalone (home screen) mode the house icon is hidden, since the landing page is not saved offline.
- **Testing locally.** `npm start` in the app's folder, open it, then stop the server and reload: the cards still load. `server.js` hashes the files on every request for `sw.js`, so after an edit a reload installs a new `dev-` version and the page reloads itself onto it. Locally each app runs on its own port, so each is its own origin.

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
