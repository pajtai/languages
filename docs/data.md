# Word lists

Each language app reads one CSV from its folder:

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

## PSAT

The PSAT app reads two CSVs, `psat/psat-words.csv` (631 words) and `psat/psat-word-parts.csv` (99 prefixes, roots and suffixes).

- **Words:** `Word, Part of Speech, Definition, Synonym, Antonym, Example, Level, Level Order, Level Source`. `Synonym` and `Antonym` hold one or two words separated by `, ` and are empty where no good one exists (for example *hypothesis*, *brazier*). The synonym and antonym match the word's part of speech. `Example` is a sample sentence that uses the word. A word with two common senses has both in the definition (`maintain`: keep; also, claim firmly). `Level Source` is `source` when the level came from the source list and `assigned` when it was chosen by hand.
- **Word parts:** `Part, Type, Meaning, Explanation, Examples, Level, Level Order`. `Type` is `prefix`, `root` or `suffix`. Prefixes are written `pre-`, suffixes `-able`, roots without a hyphen. `Explanation` gives other spellings and how the part works ("Also -ible and -ble. Turns verbs into adjectives."), and `Examples` lists sample words with short glosses for the harder ones. `in-` covers both meanings, "not" and "into", on one card.
- **Levels:** Foundational, Intermediate, Advanced (`Level Order` 1 to 3).

The CSVs are sorted by level and then alphabetically. Each word appears once.

## Word ids and saved progress

A word's id is its level (Hungarian: list number) plus its `List #`, for example `A1#123`. In the PSAT app the id is the word itself (`ambiguous`), and `part:` plus the part for a word part (`part:bene`), so a PSAT word can move to another level without losing its progress. Changing the spelling of a word gives it a new id. Saved progress uses these ids (see [spaced-repetition.md](spaced-repetition.md)). Renumbering `List #` or moving a word to another level gives it a new id. Its spaced-repetition history is then lost, and one-pass rounds that contain it restart.

## Sources

- [Mandarin Zest TOCFL vocabulary lists](https://www.mandarinzest.com/tocfl-vocab-lists-pdf/), parsed from the PDFs.
- [Lexique French vocabulary lists](https://lexiquefrench.com/course/vocabulary). A word that appears at several levels is kept only at the lowest one, and a French word with two meanings gets two entries.
- [LanGeek Spanish vocabulary by CEFR level](https://langeek.co/es-EN/vocab), from the A1–C1 lesson pages. LanGeek has no C2 level. A Spanish word with two meanings at different levels (e.g. *esperar*: "wait" at A2, "hope" at B2) has an entry for each.
- Mexican alternatives (159 cards) were added by hand after a review of the LanGeek list, which leans toward Spain.
- [Scriveremo Publishing free Hungarian word lists](https://www.scriveremo.com/pdfwordlist.php?l=hun), parsed from the 14 PDFs.
- PSAT: six word lists supplied by the user. The definitions, synonyms, antonyms and sample sentences were written fresh for the app; the source definitions were used only as a guide, and several were wrong (for example *armament* "protection, guard", *monochrome* "neutral, dull", *subjective* "biased").
  - A three-level list (60 Foundational, 80 Intermediate, 60 Advanced). These 200 words keep its levels.
  - Five lists without levels: two plain vocabulary lists, screenshots of a word list with sentences, and two numbered lists. Their levels were assigned by hand: Foundational for words most high-school students already know (*bleak*, *diligent*), Advanced for rare or literary words (*garrulous*, *quiescent*), Intermediate for the rest.
  - Words that appear in more than one list are kept once. A word with a level from the three-level list keeps that level.
  - Inflected entries were changed to the base word: *acoustically* to *acoustic*, *austerely* to *austere*, *autonomously* to *autonomous*, *juxtaposing* to *juxtapose*, *reveled* to *revel*, *proponents* to *proponent*, *unequivocally* to *unequivocal*. *substantially* is covered by *substantial*, *perjure* by *perjury*, *ambivalence* by *ambivalent* and *phenomena* by *phenomenon*. The spellings *strategem* and *accomodate* were corrected to *stratagem* and *accommodate*.
  - Where a list gives two senses as separate entries, the app has one card with the main PSAT sense and mentions the other: *appropriate* (verb, with the adjective noted), *exploit* (verb, with the noun noted), *obscure* (adjective). *implement* is the verb, not the noun for a tool.
  - Word parts come from two prefix, root and suffix lists and a screenshot of an affix table, merged into one list. The examples and explanations were written for the app.

## Known issues

- A few Mandarin definitions are wrong in the source lists themselves, for example 處 chǔ "MW for places". They are kept as published.
- The missing definition for 示威 was filled in as "To demonstrate, protest".
- The Hungarian source lists contain machine-translation errors, for example "milkshake – pirítós" (toast) and "aviary – madárinfluenza" (bird flu). 71 clear errors were corrected; each is listed with the original under "Corrections to the source" in `hungarian/hungarian-dictionary.md`. Some looser translations are kept as published (for example "toilet – mosdó", which also means washbasin).
- The Spanish source list had about 230 errors in the Spanish column, now corrected: wrong articles (`el papa` for potato, `la vómito`, `el datos`), nouns with no article (`adverbio`, `anestesia`), misspellings (`agil`, `la silusta`), non-words (`eraza` is now `la cerda`, `la masada` is now `la masía`), adjectives and verbs written with an article (`el puntiagudo`, `el delegar`) and verbs missing *-se* (`levantar` meaning "get up" is now `levantarse`). Fourteen English definitions were also fixed (`self-steem`, `brave, brave`). Two corrections made a row identical to another (`la cuenta` "account", `la silueta`), so each pair is now one card.
