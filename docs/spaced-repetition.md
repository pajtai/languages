# Study modes and saved progress

Each app has two study modes, chosen with the **Spaced repetition** checkbox in the **Study** box. It is checked by default.

## Spaced repetition

After each card you answer **Got it** (key 1) or **Repeat** (key 2). The Previous button is hidden in this mode.

The scheduling is a Leitner-style rule with gaps that double. It is not SM-2 or FSRS. Gaps are counted in cards, not time:

- **Repeat** sets the word's gap to 5 cards.
- **Got it** doubles the gap. A new word answered Got it the first time it is seen starts at 20.

So a word answered Repeat, then Got it each time after, comes back after 5, 10, 20, 40, 80, 160, … cards. A Repeat at any point sends the word back to 5. A new word answered Got it straight away comes back after 20, 40, 80, … cards.

**Choosing the next card:**

1. The most overdue word among the selected levels.
2. If nothing is due, a random word that has not been seen yet.
3. If every word has been seen and none is due, the word due soonest.

Due words always come before new words, so if you answer Got it to the first 20 new words, the next 20 cards are reviews of them.

**What counts as one card:**

- A word is one card whichever side is shown first. The English-first and target-first directions share one schedule.
- Rows with the same English and target-language text are one card. The key is the `id` of the first such row in the CSV. This matters mostly for Hungarian, where 975 rows make 903 cards (for example, the animals in both Zoo and Animals).

**The clock:** each language has one card counter for all its levels. Words in unselected levels keep falling due. When their level is selected again, they are shown first, most overdue first. A word's next gap is based on its scheduled gap, not on how long it actually waited.

**Reset progress** forgets the selected levels' words, so they come back as new words. Other levels keep their schedule. In the PSAT app it forgets the cards in play, which also depends on the **Show on front** boxes.

**Tuning:** `MIN_GAP` (5) and `NEW_GAP` (20) are in the spaced-repetition section of each app's `public/app.js`, and the doubling is in `grade()`. Change all five apps together.

## One pass

With the checkbox unchecked, the app works as it did before spaced repetition. The selected levels are shuffled and each word is shown once before the deck is reshuffled. **← Previous card** and **Next card →** (keys ← and → / Enter) move through the round.

Each level (or list) combination keeps its own round, so switching levels and back resumes it. In the PSAT app the **Show on front** boxes also decide which cards are in the deck, so the round is kept per combination of levels and front sides. **Reset progress** starts a new shuffled round for the selected levels.

## Saved progress

Everything is in `localStorage`, one set of keys per app. The prefixes are `tocfl-flashcards`, `french-cefr-flashcards`, `spanish-cefr-flashcards`, `hungarian-flashcards` and `psat-flashcards`.

| Key | Contents |
|---|---|
| `<prefix>-settings` | `languages`, `levels` (`lists` for Hungarian), `autoplay`, `srs` (the mode checkbox; missing means on). PSAT: `fronts`, `levels`, `srs` |
| `<prefix>-srs` | `count` (cards graded, the clock), `cards` (`{ key: [due, gap] }` for every word graded at least once), `current` and `prompt` (the card on screen and its front side) |
| `<prefix>-progress` | One-pass rounds by level combination: `size`, `remaining` ids, `current`, `prompt`, and `history` for Previous |

The modes keep separate progress, so switching modes resumes the other mode where it was.

**Size:** each graded word takes about 20 bytes, so Spanish's 5,974 words take about 130 KB once all are seen. Browsers allow about 5 MB per site. On GitHub Pages all five apps share one site (`pajtai.github.io`).

**Limitations:**

- Progress stays in one browser on one device. A local app (`localhost:3002`) and the GitHub Pages copy are separate sites with separate progress.
- Clearing browsing data deletes it. Safari, especially on iOS, deletes a site's storage after about 7 days without a visit.
- Syncing across devices would need export/import or a hosted backend; neither exists yet.
