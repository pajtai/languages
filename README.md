# Mandard Flashcards (TOCFL)

A browser flashcard quiz for the [TOCFL](https://lmit.edu.tw/lc/tocfl) vocabulary lists (Novice 1 to Level 4, 4,741 words). It uses Traditional characters, Taiwan pinyin and Mandarin text-to-speech.

## Quick start

```sh
npm start            # http://localhost:3000
PORT=8080 npm start  # use a different port
```

Requires Node.js. There are no dependencies to install.

## Features

- **Cards:** each card has English on one side and Chinese traditional characters on the other. The pinyin is always on the side not intially shown. You can control whether to see as the initial side English, Chinese, or both.
- **Audio:** 🔊 on both sides of a card plays the Mandarin word through the Web Speech API. It prefers a `zh-TW` voice (for example, Mei-Jia on macOS). Optional auto-play speaks the word when the Mandarin side is shown.
- **Pinyin guide:** the "pinyin" link in the footer opens an explanation of tones, tone changes, consonants and vowel sounds, with audio examples.
- **Saved settings:** checkbox choices are stored in `localStorage`.

| Key | Action |
|---|---|
| Space | Flip card |
| → / Enter | Next card |
| S | Play Mandarin audio |

## Files

| Path | Purpose |
|---|---|
| `server.js` | Minimal static server for `public/` and the CSV |
| `public/index.html` | Page markup and the pinyin guide |
| `public/app.js` | CSV parsing, deck logic, card rendering, speech |
| `public/style.css` | Styles, including the CSS 3D card flip |
| `tocfl-dictionary.csv` | Word list used by the app |
| `tocfl-dictionary.md` | The same list as Markdown tables, ordered by level, for reading |

**Source:** [Mandarin Zest TOCFL vocabulary lists](https://www.mandarinzest.com/tocfl-vocab-lists-pdf/), parsed from the PDFs.

## Known issues
- A few definitions are wrong in the source lists themselves, for example 處 chǔ "MW for places". They are kept as published.
- The missing definition for 示威 was filled in as "To demonstrate, protest".

## Limitations

- **Voices:** audio quality and voice choice depend on the operating system and browser. The voice in use is shown in the Audio settings box.
- **Multiple readings:** text-to-speech can misread characters that have more than one pronunciation (for example 中 zhōng / zhòng). The pinyin on the card is correct.
- **First card:** Chrome blocks speech until you have interacted with the page, so auto-play may skip the first card after a reload.
