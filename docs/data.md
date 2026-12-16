# Word lists

Each app reads one CSV from its folder:

| App | File |
|---|---|
| Mandarin | `mandarin/tocfl-dictionary.csv` |
| French | `french/cefr-dictionary.csv` |
| Spanish | `spanish/cefr-dictionary.csv` |
| Hungarian | `hungarian/hungarian-dictionary.csv` |

A CSV can be edited or re-exported (for example from Google Sheets) as long as the column headers are kept. Sort on `Level Order` for beginner-to-advanced order (`Category Order` for Hungarian).

## Columns

- **Mandarin:** `English, Pinyin, Traditional, Level, Level Order, Word Type, List #`. Alternate forms are separated by ` / ` (`你 / 妳`), and optional characters are in parentheses (`小孩(子)`). Speech reads the first form with the optional characters included.
- **French:** `English, French, Level, Level Order, Word Type, Topic, Example, List #`. Nouns include an article, with (m)/(f) where the article does not show the gender. Pairs are written `beau / belle`. Speech skips text in parentheses and reads both forms of a pair.
- **Spanish:** `English, Spanish, Level, Level Order, Word Type, Topic, Example, Example (English), List #`. Nouns include their article. Alternatives in fixed phrases are written `cubrir una vacante / puesto`. Where the source word is used mainly in Spain, the Mexican word follows it on the same card, each marked with its country: `enfadado (ES) / enojado (MX)`, `el coche (ES) / el carro (MX)`. Speech reads both words and skips the markers.
- **Hungarian:** `English, Hungarian, Category, Category Order, Topic, Word Type, List #`. `Category` is the themed list (`Numbers, Seasons, Days, Months`) and `Topic` the section within it (`Seasons`). Verbs are in the infinitive (`enni` "to eat").

## Word ids and saved progress

A word's id is its level (Hungarian: list number) plus its `List #`, for example `A1#123`. Saved progress uses these ids (see [spaced-repetition.md](spaced-repetition.md)). Renumbering `List #` or moving a word to another level gives it a new id. Its spaced-repetition history is then lost, and one-pass rounds that contain it restart.

## Sources

- [Mandarin Zest TOCFL vocabulary lists](https://www.mandarinzest.com/tocfl-vocab-lists-pdf/), parsed from the PDFs.
- [Lexique French vocabulary lists](https://lexiquefrench.com/course/vocabulary). A word that appears at several levels is kept only at the lowest one, and a French word with two meanings gets two entries.
- [LanGeek Spanish vocabulary by CEFR level](https://langeek.co/es-EN/vocab), from the A1–C1 lesson pages. LanGeek has no C2 level. A Spanish word with two meanings at different levels (e.g. *esperar*: "wait" at A2, "hope" at B2) has an entry for each.
- Mexican alternatives (159 cards) were added by hand after a review of the LanGeek list, which leans toward Spain.
- [Scriveremo Publishing free Hungarian word lists](https://www.scriveremo.com/pdfwordlist.php?l=hun), parsed from the 14 PDFs.

## Known issues

- A few Mandarin definitions are wrong in the source lists themselves, for example 處 chǔ "MW for places". They are kept as published.
- The missing definition for 示威 was filled in as "To demonstrate, protest".
- The Hungarian source lists contain machine-translation errors, for example "milkshake – pirítós" (toast) and "aviary – madárinfluenza" (bird flu). 71 clear errors were corrected; each is listed with the original under "Corrections to the source" in `hungarian/hungarian-dictionary.md`. Some looser translations are kept as published (for example "toilet – mosdó", which also means washbasin).
- The Spanish source list had about 230 errors in the Spanish column, now corrected: wrong articles (`el papa` for potato, `la vómito`, `el datos`), nouns with no article (`adverbio`, `anestesia`), misspellings (`agil`, `la silusta`), non-words (`eraza` is now `la cerda`, `la masada` is now `la masía`), adjectives and verbs written with an article (`el puntiagudo`, `el delegar`) and verbs missing *-se* (`levantar` meaning "get up" is now `levantarse`). Fourteen English definitions were also fixed (`self-steem`, `brave, brave`). Two corrections made a row identical to another (`la cuenta` "account", `la silueta`), so each pair is now one card.
