# Language Flashcards

Browser flashcard quizzes with text-to-speech, one app per language:

- **Mandarin:** the [TOCFL](https://lmit.edu.tw/lc/tocfl) vocabulary lists (Novice 1 to Level 4, 4,741 words), with Traditional characters and Taiwan pinyin.
- **French:** [CEFR](https://www.coe.int/en/web/common-european-framework-reference-languages/level-descriptions) vocabulary (A1 to C2, 2,068 words), with word types and example sentences.
- **Spanish:** CEFR vocabulary (A1 to C1, 5,974 words), with word types and example sentences with English translations.
- **Hungarian:** 14 themed vocabulary lists (903 words, from Around the House to Zoo and Pharmacy), with word types. Hungarian has no CEFR-style exam lists, so the lists are by theme instead of level.

## Quick start

```sh
cd mandarin && npm start   # http://localhost:3000
cd french && npm start     # http://localhost:3001
cd spanish && npm start    # http://localhost:3002
cd hungarian && npm start  # http://localhost:3003
PORT=8080 npm start        # use a different port
```

Requires Node.js. There are no dependencies to install.

## Features

All apps work the same way:

- **Cards:** each card has English on one side and the target language on the other. Checkboxes choose whether the front shows English, the target language, or a random mix. The answer side adds pronunciation help: pinyin for Mandarin, the word type plus an example sentence for French, the same plus the example's English translation for Spanish, and the word type for Hungarian.
- **Levels:** any combination of levels can be selected. Hungarian has themed lists instead of levels; a word that is in several selected lists (for example the animals in Zoo) is shown once per round.
- **Audio:** 🔊 on both sides of a card plays the word through the Web Speech API. Mandarin prefers a `zh-TW` voice (for example, Mei-Jia on macOS) French an `fr-FR` voice (for example, Thomas), Spanish an `es-ES` voice (for example, Jorge or Mónica), and Hungarian a `hu-HU` voice (for example, Mariska or Tünde). French and Spanish example sentences have their own 🔊. Optional auto-play speaks the word when the target-language side is shown.
- **Pronunciation guide:** the link in the footer opens a guide with audio examples. The Mandarin guide covers tones, tone changes, consonants and vowel sounds. The French guide covers vowels, nasal vowels, consonants, silent letters, liaison and accents. The Spanish guide covers vowels, vowel pairs, consonants, stress rules, written accents and ¿ ¡. The Hungarian guide covers long and short vowels, consonants such as *sz*, *cs* and *gy*, double consonants, first-syllable stress and vowel harmony.
- **Saved progress:** checkbox choices and each level (or list) combination's round (remaining deck, current card) are stored in `localStorage`, so a reload resumes where you left off. **Reset progress** starts a new shuffled round for the selected levels.

| Key | Action |
|---|---|
| Space | Flip card |
| → / Enter | Next card |
| S | Play audio |

## Files

| Path | Purpose |
|---|---|
| `index.html` | Landing page linking the apps (published site root) |
| `<language>/server.js` | Minimal static server for `public/` and the CSV |
| `<language>/public/` | The app: markup and pronunciation guide, JavaScript, styles |
| `mandarin/tocfl-dictionary.csv` | Mandarin word list loaded by the app |
| `french/cefr-dictionary.csv` | French word list loaded by the app |
| `spanish/cefr-dictionary.csv` | Spanish word list loaded by the app |
| `hungarian/hungarian-dictionary.csv` | Hungarian word list loaded by the app |
| `*-dictionary.md` | The same lists as Markdown tables, by level or list, for reading |
| `.github/workflows/pages.yml` | GitHub Pages deployment |

## Data

Each CSV can be edited or re-exported (for example from Google Sheets) as long as the column headers are kept. Sort on `Level Order` for beginner-to-advanced order (`Category Order` for Hungarian).

- **Mandarin columns:** `English, Pinyin, Traditional, Level, Level Order, Word Type, List #`. Alternate forms are separated by ` / ` (`你 / 妳`) and optional characters are in parentheses (`小孩(子)`). Speech reads the first form with the optional characters included.
- **French columns:** `English, French, Level, Level Order, Word Type, Topic, Example, List #`. Nouns include an article, with (m)/(f) where the article does not show the gender. Pairs are written `beau / belle`. Speech skips text in parentheses and reads both forms of a pair.
- **Spanish columns:** `English, Spanish, Level, Level Order, Word Type, Topic, Example, Example (English), List #`. Nouns include their article. Alternatives in fixed phrases are written `cubrir una vacante / puesto`.
- **Hungarian columns:** `English, Hungarian, Category, Category Order, Topic, Word Type, List #`. `Category` is the themed list (`Numbers, Seasons, Days, Months`) and `Topic` the section within it (`Seasons`). Verbs are in the infinitive (`enni` "to eat").

**Sources:**
- [Mandarin Zest TOCFL vocabulary lists](https://www.mandarinzest.com/tocfl-vocab-lists-pdf/), parsed from the PDFs.
- [Lexique French vocabulary lists](https://lexiquefrench.com/course/vocabulary). A word that appears at several levels is kept only at the lowest one, and a French word with two meanings gets two entries.
- [LanGeek Spanish vocabulary by CEFR level](https://langeek.co/es-EN/vocab), from the A1–C1 lesson pages. LanGeek has no C2 level. A Spanish word with two meanings at different levels (e.g. *esperar*: "wait" at A2, "hope" at B2) has an entry for each.
- [Scriveremo Publishing free Hungarian word lists](https://www.scriveremo.com/pdfwordlist.php?l=hun), parsed from the 14 PDFs.

## Publishing

`.github/workflows/pages.yml` deploys to GitHub Pages on every push to `main`: the landing page at the site root, and each app at `/mandarin/`, `/french/`, `/spanish/` and `/hungarian/`. In the repo settings, Pages must be set to **Source: GitHub Actions**.

## Known issues

- A few Mandarin definitions are wrong in the source lists themselves, for example 處 chǔ "MW for places". They are kept as published.
- The missing definition for 示威 was filled in as "To demonstrate, protest".
- The Hungarian source lists contain machine-translation errors, for example "milkshake – pirítós" (toast) and "aviary – madárinfluenza" (bird flu). 71 clear errors were corrected; each is listed with the original under "Corrections to the source" in `hungarian/hungarian-dictionary.md`. Some looser translations are kept as published (for example "toilet – mosdó", which also means washbasin).

## Limitations

- **Voices:** audio quality and voice choice depend on the operating system and browser. The voice in use is shown in the Audio settings box.
- **Multiple readings:** Mandarin text-to-speech can misread characters that have more than one pronunciation (for example 中 zhōng / zhòng). The pinyin on the card is correct.
- **Liaison:** French text-to-speech reads each card on its own, so it cannot show liaison with a following word.
- **First card:** Chrome blocks speech until you have interacted with the page, so auto-play may skip the first card after a reload.
