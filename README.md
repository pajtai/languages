# Flashcards

Browser flashcard quizzes: one app per language, with text-to-speech, and one for PSAT vocabulary:

- **Mandarin:** the [TOCFL](https://lmit.edu.tw/lc/tocfl) vocabulary lists (Novice 1 to Level 4, 4,741 words), with Traditional characters and Taiwan pinyin.
- **French:** [CEFR](https://www.coe.int/en/web/common-european-framework-reference-languages/level-descriptions) vocabulary (A1 to C2, 2,068 words), with word types and example sentences.
- **Spanish:** CEFR vocabulary (A1 to C1, 5,974 words), with word types and example sentences with English translations.
- **Hungarian:** 14 themed vocabulary lists (903 words, from Around the House to Zoo and Pharmacy), with word types.
- **PSAT:** English vocabulary in three levels (Foundational, Intermediate, Advanced; 631 words) with definitions, synonyms, antonyms and sample sentences, plus 99 prefixes, roots and suffixes. No audio.

## Quick start

```sh
cd mandarin && npm start   # http://localhost:3000
cd french && npm start     # http://localhost:3001
cd spanish && npm start    # http://localhost:3002
cd hungarian && npm start  # http://localhost:3003
cd psat && npm start       # http://localhost:3004
```

Requires Node.js. There are no dependencies to install. Pushing to `main` publishes the apps to GitHub Pages.

## Using the apps

- Choose which side the front of the card shows (English, the target language, or a random mix) and which levels to study.
- 🔊 plays the word. The footer link opens a pronunciation guide with audio examples.
- **PSAT:** choose which sides can be on the front (Word, Definition, Synonym, Antonym) and whether to include **Word parts**. The back shows the other sides and a sample sentence.
- **Spaced repetition** (on by default): answer **Got it** or **Repeat**. Repeat brings the word back after 5 cards, and each Got it doubles the gap.
- With spaced repetition off, **Previous** and **Next** go through the words once in random order.
- Progress is saved in the browser, so a reload resumes where you left off.

| Key | Action |
|---|---|
| Space | Flip card |
| 1 / 2 | Got it / Repeat (spaced repetition) |
| → / Enter, ← | Next, Previous (spaced repetition off) |
| S | Play audio (language apps) |

## Docs

- [How the apps are built](docs/apps.md): layout, ports, the PSAT app, voices, audio limitations
- [Study modes and saved progress](docs/spaced-repetition.md): the scheduling rule, one-pass mode, localStorage format
- [Word lists](docs/data.md): CSV columns, word ids, sources (including how PSAT levels were assigned), known data issues
- [Deployment](docs/deployment.md): the GitHub Pages workflow and what to do when a deploy fails
