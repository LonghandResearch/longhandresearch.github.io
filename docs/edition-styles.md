# Edition styles

From the November 2026 monthly onward, each new edition on the shared weekly renderer can have its
own look. Earlier editions keep theirs. A style changes layout, type, colour and motion. It never
changes a value, a calculation or the order of the argument.

## How a style works

- The edition JSON names it: `"style": "<name>"`.
- `crayon` is built into the renderer and `assets/css/market.css`.
- Any other style lives in two files, `assets/css/weekly-styles/<name>.css` and
  `assets/js/weekly-styles/<name>.js`. The renderer loads them only for an edition that asks for
  them, before it validates the edition.
- The script registers `window.IHSGWeeklyStyles[<name>]` with any of:
  - `blocks`: extra block types, each a function from (block, data) to markup.
  - `validate(data, requireField)`: checks for those blocks' observations.
  - `enhance(main, data)`: behaviour attached after the page is drawn.
  - `crayon: true`: also apply the crayon marks to the standard charts.
  - `uses: ['<other style>']`: build on another style. The renderer loads that style's files after
    this one's, and `<main>` gets both classes, so the dependency's blocks can be reused and restyled.
- `<main>` gets the class `weekly-<name>`, so every rule of the style is scoped to that edition.
- `scripts/check-site.mjs` refuses an edition whose style has no stylesheet or script, lists each
  style's extra block types, and checks their observations.
- Charts keep the validated `--viz-*` palette and text contrast. Every style is checked at desktop
  and phone width, in both themes, with reduced motion on.

## Styles so far

### crayon (20 November 2026 onward, weekly editions)

Paper-tooth grain on bars, lines and Sankey ribbons, figures on faint squared paper.

### monthly (November 2026 monthly, `weekly/2026-11-27.json`)

A reading layout modelled on how Anthropic's "Scenarios for our Economic Future" page reads, not on
its brand: a full-width canvas that stays on screen while short cards scroll over it, one square per
item, a chart drawn in steps, an explorer near the end and numbered exhibits. Longhand's own
masthead, type, palette and copy stay.

- `unitScrolly`: one square per IHSG stock (`observations.units.rows`: ticker, points, price change,
  foreign estimate). Steps: `grid`, `returns`, `byReturn`, `sorted`, `leaders`, `foreign`. The tiles
  are drawn on a canvas with a crayon tooth knocked out of the paint.
- `marketScrolly`: rebased index lines (`observations.markets`), one market added per step, then all.
- `marketBoard`: one card per market with the local change, the currency move and the dollar return.
- `explorer`: three controls and the edition's paths. A path matches a view on the most controls.
  The rules are shown to the reader and carry no probabilities.

Each block also writes its values into a table under "View exact observations", so nothing depends
on the animation. Reduced motion shows every step at once.

### tape (30 November to 4 December 2026 weekly, `weekly/2026-12-04.json`)

A ticker tape and a broker's ledger, drawn in crayon. Cream tape paper with faint ruling, numbers in
Martian Mono, rubber-stamp section numbers and a running tape of the week's largest movers under the
opener. It builds on `monthly` (`uses: ['monthly']`): the monthly's blocks are reused with
`period: 'week'`, so their labels speak of a week, and `tape.css` restyles them under
`.weekly-tape.weekly-monthly`. The monthly blocks also accept `tick` (grid step) and, for
`pointBridge`, `pad` and `decimals`, so a week's smaller moves get a finer scale.

- `dayTape`: one perforated ticket per trading day (`observations.days`: date, label, weekday,
  close, changePct, high, low, netBn, valueTn, jisdor). Every ticket's range bar uses the week's low
  and high, so the days compare by eye.
- `checkStamp`: last week's call as a rubber stamp with the verdict, then each signpost with a
  small Met, Missed or Partly stamp. The statuses are the editor's words.
- `callBoard`: the week's call, lean and confidence, with a tally of the readings that point up,
  mixed or down. Disagreement shows beside the call and lowers the stated confidence.
- A competing-explanations table whose last column is headed `Fits?` gets its verdicts drawn as
  small stamps. The words stay the same.

### measures (shared blocks, December 2026)

Not a look of its own. `barometer` and `timetable` load it through `uses`.

- `pairBars`: two bars per row on one scale, for IDX's official foreign net beside our
  regular-market estimate.
- `weekBand`: every weekly change of the year as a dot, with the 10th to 90th percentile band and
  the current week marked. The band comes from `weekly/ihsg-weekly-moves-2026.json`.
- `lessons`: what we read last week, what it was, and what this edition uses in its place.

### barometer (7 to 11 December 2026)

A weather instrument. Type is B612, drawn for cockpit screens. Pressure contours sit in the page
margins only, section numbers hang on a small front symbol and last week's call is a round stamp.
Falls are red and rises blue. `frontStrip` follows one fall through the time zones, from New York to
Asia and back.

### timetable (14 to 18 December 2026)

A station hall. Type is Barlow Condensed. The day rows are a split-flap departure board, section
numbers are yellow platform signs and last week's call is a punched ticket. `roundTrip` draws a few
indices from one starting point through the week. `handovers` lists large negotiated trades from
seller to buyer with the share of the company that moved.

## Standalone pages

### ranges (Outlook 2027, `outlook-2027.html`)

A chart book read in ranges. The Outlook is its own page, not a weekly edition, so the style lives
in `assets/css/outlook-2027.css` (scoped under `.page-outlook27`) and its charts in
`assets/js/outlook-2027/charts.js` (a small SVG kit with no dependencies) and `page.js`.

- Cool white paper (`#f7f7f4`, dark `#111418`) and one ink. Oxblood (`--o-call`) is kept for
  Longhand's own call and nothing else.
- Few lines. The owner found long rules tiring (8 December), so sections open with a short ink bar,
  notes with a short oxblood bar, tables keep only the header rule and the board keeps only its zero
  line. Spacing does the rest.
- Every forecast is a bar from the 10th to the 90th percentile with a notch at the median. The
  opener's board puts the four US indices, the IHSG, the rupiah and Brent on one percent scale.
- Type: Besley for display, Source Serif 4 for text, Archivo at 87.5% width for labels and
  numbers. Chosen on 8 December after the owner rejected the first set as AI-looking. Headlines are
  upright with no italic accent word, and kickers are plain sentence case, not tracked capitals.
- Layout: a numbered rail of ten sections beside the text, exhibits numbered in order, each with a
  "Show the numbers" table and a link to its model file.
- Charts read the frozen model files in `outlook-2027/data/models/`, redraw when their width changes
  and when the theme changes, and carry a hover tooltip. On a phone the oil accuracy chart moves its
  row names above each track and the range bars carry their values above the bar.
- Series colours are the `--viz-*` slots, validated with the dataviz palette script in light and
  dark. Motion runs only when the reader has not asked for reduced motion.
- Crayon marks, at the owner's request on 8 December: exhibits sit on faint squared paper, and bars,
  areas, lines and dots take the same paper-tooth filters as the crayon weekly editions (`#o-crayon`
  and `#o-crayon-line`, made in `charts.js`). The line filter covers the whole chart, because a
  straight level line has a box of zero height and would vanish. Median notches, text and values
  stay sharp. Print and forced colours drop the grain.

### track (The AI Race, `ai-race.html`, 23 December 2026)

A running track drawn in crayon. Redrawn on 23 December 2026, because the first version was flat vector
panels and the owner wanted the crayon of the print draft, fewer cards and fewer sources.
`scripts/ai-race/freeze.py` freezes the figures, `scripts/ai-race/build.mjs` writes the page and
`assets/js/ai-race/charts.js` draws every exhibit both at build time and at the reader's own width.

- One scoreboard and no other headline numbers: three lanes on one scale, a full lap is 100%. Two runners
  stand at their values and the road roller of the cover has gone past the line. The numerals are strokes,
  not a font.
- No panels, badges or side bars. Exhibits sit on cream paper. Text starts under the title of the shared
  opener, each chapter's own figure hangs in the margin in place of a chapter number, and wide exhibits use the full width.
- Bars are coloured in with zigzag strokes from a seeded hand, so a chart always comes out the same. Edges
  wobble by about a pixel and values do not move. Coloured in means spent, loose hatching means guided or
  our own case. The grain is one SVG filter per chart.
- Motion runs at twelve drawings a second, like a flip book. On the scoreboard the runners run from the start to
  their values in four drawings each, the roller lays its own lane as it drives, and the numerals are then written.
  Below it lines are pulled, bars are coloured in and dots land in order when an exhibit comes into view, once.
  Text never moves. The page as served is the finished drawing, so nothing is hidden without script, in print or
  with reduced motion. "Run it again" replays the scoreboard.
- Type: Literata for text and titles, Sofia Sans for labels and tables, Caveat only for notes on charts.
- Sources: at most 20 numbered entries, one per publisher, each with its links. A claim that rests only on a
  minor source comes out with it.
- Chart colours pass the dataviz palette script in light and dark, with direct labels.
- The payoff exhibit is a calculator. Its starting values are the ones used in the text.

### sketchbook (Outlook 2027 book edition, `outlook-2027-book.html`, 13 December 2026)

The revision pack of 12 December as a book on a crayon canvas. The style lives in
`assets/css/outlook-2027-book.css` (scoped under `.page-outlook27book`) and
`assets/js/outlook-2027/book.js`. The page also loads `outlook-2027.css`, because the United States
and Indonesia chapters carry the RPT-030 sections byte for byte with their own rules.

- Cream paper (`#fbf8f1`) and one navy ink, crayon drawings from
  `scripts/outlook-2027-book-draw.mjs`, cards and notes on crayon paper. No long table rules: tables
  keep one rule under the header, as RPT-030 does.
- Type: the house set. Besley for display, Source Serif 4 for text, Archivo at 87.5% width for
  labels and numbers, and Gaegu for hand lettering in the drawings and kickers.
- The first edition's 67 charts are redrawn in crayon from `outlook-2027/book/charts.json`, with
  their printed titles and values, and draw themselves in when they come into view.
- A contents panel on the left marks the chapter on screen and becomes a drawer on a phone.
- The approved cover opens the page at book size beside the title, and settles in once on load.
- Parts and chapters carry book titles with the plain name under them as a deck in Besley italic.
  A market chapter's stance takes the card colour (navy overweight, ochre neutral, red
  underweight), and a qualifier such as "New research" is a hand-lettered tag in Gaegu.
- The same page prints the book (`scripts/outlook-2027-book-print.mjs`): A4, paper to the edge, a
  running foot in Archivo, nothing under 8 pt. Reduced motion shows everything at once. The decision
  log is `docs/outlook-2027-book.md`.
