# Outlook 2027, book edition (RPT-030 revision pack)

The book edition puts the revision pack of 12 December 2026 on the site as one page and one print
file. The pack's final PDF (`web/Outlook-2027-revised.pdf`, 166 pages) is the reference for every
number. The United States and Indonesia chapters carry the RPT-030 sections of `outlook-2027.html`
byte for byte. RPT-030's own page and its 43-page print edition are not changed.

**Second revision, 22 December 2026.** Seven chapters replace or join the ones described below, `n05.md` and `n06.md` are
split, and the appendices carry plain titles. See `second-revision/STAGE-8-REPORT.md`. The rest of this file records the
build of 13 and 14 December.

This file is the decision log for the build. Every change to the pack's text is listed with its
reason. No call, probability, target, stance, rating, date, source or label was changed.

## Files

| Path | What it is |
|---|---|
| `outlook-2027-book.html` | The page. Built by the script below, never edited by hand |
| `outlook-2027/longhand-outlook-2027-book.pdf` | The print edition, 194 pages with the cover, 30.1 MB |
| `outlook-2027/book/md/n01.md` to `n08.md` | The pack's chapters, in the pack's order |
| `outlook-2027/book/charts.json` | The first edition's 67 charts as data: titles, subtitles, values and a `trace` per chart |
| `outlook-2027/book/charts-measured.json` | Positions read from the first-edition images, drawn but never printed as numbers |
| `outlook-2027/book/figs/` | The first-edition chart images, kept as the measured reference |
| `outlook-2027/book/data/` | CSVs of the eight charts drawn from the chapters' own figures |
| `outlook-2027/book/art/` | 49 crayon drawings, made by `scripts/outlook-2027-book-draw.mjs` |
| `outlook-2027/data/global/` | Primary-source series behind the global charts, and `corrections.csv` |
| `assets/css/outlook-2027-book.css`, `assets/js/outlook-2027/book.js` | Style "sketchbook" and its motion |
| `assets/img/research/covers/outlook-2027-book-cover*` | The book's cover: the approved art with a global deck (`-print.jpg`, WebPs at 1024, 640 and 320) and its A4 first page (`-a4.jpg`), made by `scripts/covers/outlook-2027/cover-book.mjs` and `cover-a4.py` |
| `scripts/outlook-2027-book-titles.py` | Sets the part and chapter titles of 13 Dec 2026 in the md, keeps the plain names as decks |
| `scripts/outlook-2027-book-tails.py` | Measures how full each chapter's last printed page is, the data behind the print script's TAIL |
| `tests/outlook-2027-book.test.mjs` | Static checks that run in CI |

## Rebuild, print and check

```
node scripts/outlook-2027-book-draw.mjs
node scripts/outlook-2027-book.mjs
node scripts/outlook-2027-book-print.mjs
node scripts/outlook-2027-book-check.mjs --pack PATH/TO/Outlook-2027-revised.pdf
node --test tests/*.test.mjs
node scripts/check-site.mjs
```

The print and check scripts need Microsoft Edge and Python with PyMuPDF, NumPy, SciPy and Pillow.
`outlook-2027-book-check.mjs` loads the page in headless Edge at 1280 x 900, at 390 x 844 as a
phone and at 1280 x 900 with reduced motion, then runs `outlook-2027-book-check.py` on the print
edition and the chapter numbers.

Results on 13 December 2026:

- Numbers: 5,913 in the chapter text (after the review of 13 Dec removed notes and the secondary CAPE readings; before it, 5,928), 0 missing from the 12 Dec PDF or RPT-030 (the old headings
  carried years and counts, and the restored byline adds two). This check matches numbers, not
  their sentences, so the facts dropped in the RPT-030 merge were also read in context (the United States and Indonesia notes below). NVIDIA $285, Micron
  $1,250 and ADRO Rp3,354 trace to the RPT-030 scorecard table.
- Print: 194 pages (205 before), smallest text 8.0 pt, no overlapping text, every body page has
  the running foot, 61 bookmarks, only the web fonts plus Gaegu and Consolas embedded. 102 figures,
  each with its title and source on one page. Twelve figures float past a paragraph to fill a gap.
  Mid-chapter pages more than a quarter empty at the foot: 11 of 146 (15 before the floats, the
  largest 46%, the RPT-030 dot grids that may not split). The rest close a section with a chart
  that cannot move past the next heading, or open an RPT-030 section. Two chapters still end with
  a few lines on a page of their own: Appendix A (6%) and Appendix D (4%). The pages before them
  are full, and pulling them back would need tighter type than the rest of the book.
- Web: no console errors, no sideways scroll on the phone, no overlapping chart labels in 2,290
  labels, every figure has a source and a year, every chapter has its contents link, the chart
  animation runs with motion and stays off with reduced motion, the contents drawer opens on the
  phone, the download links answer.
- Tests 188 of 188, `check-site.mjs` passes.

## Changes to the pack's text, by chapter

House rules for reader copy: no semicolons, no dashes or middle dots as separators, no " / ", no
word "PDF", ranges with "to", minus as U+2212. The changes below are wording only.

n01
- The house-view header "Low / High (prob.)" reads "Low and high (prob.)", and its six cells
  "X (p%) / Y (q%)" read "X (p%) and Y (q%)".
- "Dec 11, 2026 · ridwan" reads "Ridwan, 11 December 2026", as n04 does. The first build dropped
  this line by mistake, and it was put back on 13 Dec.

n02
- Key figures written as pairs: "3,400 and 4,700", "30,000 and 50,000", "4,000 and 7,000",
  "3,500 and 4,900", "23,000 and 30,000", "570 and 720".
- Captions of the Japan charts drawn from the chapter's own CSVs (BOJ, JGB, EPS and TOPIX):
  semicolons became sentences or "with", for example "[A], with 18 Dec 2026 and end-2027 from the
  Reuters poll".
  The JGB title reads "…below its September peak, and our end-2027 base is 2.80%".

n03, the United States and Indonesia (split into Part 2 on 13 Dec 2026)
- Market-call captions: semicolons became sentences, and "(200,000 simulated years), with prices
  from Pluang" twice.
- The transmission map caption gets a dated line beside the printed words (see Captions below).
- The RPT-030 merge (README-PROMPT, "Merge without duplication"): where the pack and the RPT-030
  sections state the same fact, the RPT-030 version is kept once and the pack's copy dropped. The
  first build did this but did not list the dropped copies. They are, all in the Indonesia chapter:
  the key figure "6.00% BI-Rate after the 25bp hike on 17 to 18 Nov"; the sentence "Bank Indonesia
  raised the BI-Rate by 25bp on 17 to 18 Nov to 6.00%, up from 4.75% at end-2025. GDP grew 5.47%
  y/y in the third quarter, and CPI rose 3.01% y/y in November."; in the APBN sentence, "an ICP of
  $75/bbl, a rate of Rp17,500 per dollar and"; and in Macro links, "BI raised its rate in steps from
  4.75% in May 2026 to 6.00% on 18 November, 125bp in all (BI, 18 Jun 2026).", "November CPI
  inflation at 3.01% and" and "BI's JISDOR reference rate was Rp18,423 on 11 December, against an
  APBN 2027 assumption of Rp17,500 (BI JISDOR)." Every one of these figures is in the RPT-030
  sections of the same chapter (the BI path from 4.75% to 6.00% by 125bp on 18 November, growth of
  5.47% in the third quarter, November inflation 3.01%, the rupiah's 18,423 fixing on 11 December,
  the budget's 17,500 and $75), each read in its sentence on 13 Dec, not only matched as a number. RPT-030 does not give the dates of the 17 to 18 November meeting, only the
  18 November decision.
- Pointers to RPT-030 now point to its sections in the book: "The full calls stay in RPT-030"
  reads "The full calls are in the RPT-030 sections above" (twice), "the RPT-030 Indonesia or US
  chapter" reads "RPT-030", "the RPT-030 Indonesia chapter has a currency view" reads "the RPT-030
  sections above have a currency view", and "The next chapter, Transmission to IHSG and US
  equities" reads "The section below, How the global calls reach IHSG".

n04, n07 (RPT-030 pointers)
- "Our own S&P 500 target stays in the RPT-030 US chapter" reads "RPT-030 gives the S&P 500 a
  range, not a target, on its board in the United States chapter". The same correction in
  Appendix B ("RPT-030 gives the US a range, not a target") and Appendix D, because RPT-030 sets
  ranges, not targets.
- Appendix C: the pack's instructions to the repo read as what was done. "The changes to make are
  in the prompt at the end" reads "The RPT-030 sections in the United States and Indonesia chapters
  now carry them", "Fill Table 1" reads "Table 1 of the RPT-030 scorecard now grades the week", the
  Fed note says the RPT-030 scorecard now gives both ranges, and "The windows should be taken from
  the repo" reads "The rating dates are in Table 2 of the RPT-030 scorecard". Checked on 13 Dec
  against `outlook-2027.html`: the 9 Dec hike, EIA's $85.00 Brent average for 2027, the ADRO and
  TSMC ex-dates of 9 and 10 December, ADRO's nine-month results and the week to 11 December in
  Table 1 are all there.

n04
- "Dec 12, 2026 · ridwan" reads "Ridwan, 12 December 2026".
- "Report PDF via a third-party host" reads "Full report via a third-party host".

n05
- The valuation table splits "P/E fwd / trailing" into "P/E fwd" and "P/E trailing". All 9 rows
  keep every value, the table now has 8 columns.
- Key figures "36.6x and 40.3x", "22.1% and 18.4%". Page references written "pp.6 to 7 and 36 to
  37". "PDF" in prose reads "first edition".

n06
- "(1.30 × 12.5/13.7 ≈ +19%)" reads "(1.30 × 12.5/13.7 gives about +19%)", and
  "√(p(1−p)/N)" reads "the square root of p(1−p)/N". The web fonts have no ≈ or √, so both fell
  back to Georgia in print.
- Key figures "0.20 and 0.37", "16.9x and 19.1x", "101 and 102.4".
- Page ranges with en dashes read with "to" (pp.4 to 35, X1 to X3 and the rest of the coverage
  table). "The PDF text layer" reads "The first edition's text layer", and "each archived PDF"
  reads "each archived STEO release". The quoted extract "4 / 1041 / 38" is kept, it is a quote.
- In the formula block, the subscript ₖ is set as a lowered k, because Consolas has no ₖ and it
  fell back to Times in print.

n07
- The 17 negative numbers in the E7 row and the M1 to M10 table use U+2212 instead of a hyphen.
  The digits are unchanged.
- "Framework $62, $76 and $100", "Rp105 to 106", and "(1/71) × Σp(1 − p) = 0.212" in prose.

## Titles (13 Dec 2026)

The owner asked for part and chapter names that read like a book, a little poetic but within
finance, in place of bare labels such as "Checks on the view" or "(new research)". Each new title
says the chapter's own argument, taken from its opening lines. The plain name the heading had
before is printed under the title as its deck, so nothing a reader used to find a chapter is lost.
A bracketed qualifier became a hand-lettered tag beside the deck, with the same words. The US and
Indonesia chapters carry their stance as the deck, as the other markets do. Anchors run `#part-1`
to `#part-7` and `#ch1` to `#ch43` since the region split below. `scripts/outlook-2027-book-titles.py`
records the first naming pass and is not rerun.

| Part or chapter | Title | Deck (the earlier name) |
|---|---|---|
| Part 1 | Cheaper oil, dearer money | The 2027 view |
| ch1 to ch4 | The shape of 2027; Earnings, not rate cuts; The slow unwind; The forecast to beat | 2027 in brief; Global backdrop: valuation and policy; Cross-asset; Commodity models against no change |
| Part 2 | Eight markets, one question | The regions |
| ch5 to ch12 | United States: fair price, scarce power; Japan: the rate rise that pays; Taiwan: growth at a markdown; Korea: cheap on peak profits; China: cheap is not enough; India: fair value, with the brakes on; Euro area: the slow lane; Indonesia: priced for a downgrade | United States: lean higher; Japan: overweight; Taiwan: overweight; Korea: neutral; China: neutral; India: neutral; Euro area: underweight; Indonesia: lean higher |
| Part 3 | Scarcity over cycles | The 2027 predictions |
| ch13 to ch19 | Seventy-one calls, one model; Energy: the year of the electron; AI: higher, but no longer faster; Science: a year of first light; Sectors: selling what is scarce; Work: the graduate squeeze; Where we part from the crowd | The 2027 predictions; The oil shock speeds up the electric shift; Spending peaks in growth, not in size; Breakthroughs: what people build and discover; Memory, defence, metals and medicine; AI changes who gets hired before it changes how many; What the big houses say, and where we differ |
| Part 4 | The view under stress | Checks on the view |
| ch20 to ch27 | The view, cross-examined; Ranges, not targets; Credit, the weakest link; The price of money; What a dollar of earnings costs; The rally broadens; Six ifs, no odds; Gold, the one overweight | The audit in brief; Where the indices could land, and the bad year; Global credit markets and financial stress (tag New research); Global liquidity and financial conditions (tag New research); Global equity valuation framework (tag New research); Earnings revisions and market breadth (tag New research); Geopolitical risk matrix (tag Conditional, not predictions); Cross-asset allocation framework (tag Proposal) |
| Part 5 | Keeping score | How we will be graded |
| ch28 to ch37 | The record so far; Ten problems, seven of them serious; Fifteen areas, page by page; Better than a coin flip?; A record we cannot rewrite; When the verdicts come in; Seven calls move; A blueprint for the next edition; Thirteen proposals on the ledger; What is settled, what is still open | Our weekly calls and stock ratings, graded; Priority findings; Page-referenced audit of the 15 areas; Quantitative model validation; Forecasting accountability framework (tag Built); What to watch: the 2027 dates that settle the calls; Updated forecasts: model v1.1; Proposed publication structure; Change register: what each proposal does; Integration log and open decisions |
| Part 6 | The fine print | Appendices |
| ch38 to ch42 | Appendix A. Every call, on the record; Appendix B. How a probability is made; Appendix C. Five facts, checked; Appendix D. What we could not verify; Appendix E. The market models | Scorecard of every 2027 call; Method: how the calls are built; Fact checks, 11 Dec 2026; Data gaps and checks before publishing; Data and method behind the market exhibits |
| Part 7 | The paper trail | Sources |
| ch43 | Where every number comes from | Sources |

The table separates titles with semicolons for compactness. The titles themselves carry none.

## Cover and hero (13 Dec 2026)

The owner kept the approved cover as it is and asked only for better placement.

- Web: the cover sets large (430 px on a desktop, 360 px up to 1,240 px, centred on a phone) with
  the title "Outlook 2027, the book edition" beside it, a "Start reading" link to Part 1 and the
  download link. It settles in once on load (CSS only, off with reduced motion). The edition note
  that sat in grey under the hero is now a card, "About this edition".
- Print: the cover is 2:3 and A4 is 210:297, so it left a strip of plain page on each side in a
  slightly different paper tone. `cover-a4.py` widens it by 62 px a side. Where the cover's edge
  is plain paper the strip mirrors the paper. Where a shape runs off the edge (the river and barge,
  the tanker, the road of dates) the shape carries on by copying its own last 62 columns outward,
  shifted along its slope. Where a shape ends just short of the edge the strip is plain paper from
  the same cover. The original 2,048 columns are unchanged (the script asserts it), and
  `outlook-2027-cover-print.jpg`, which the RPT-030 print edition uses, is not touched.
- Deck (13 Dec, approved by the owner). The book is global, and the six lines under the title on
  the RPT-030 cover spoke mainly of Indonesia (Jakarta, Indonesia's commodity year, the rupiah). The
  book's cover keeps the art, title, masthead and foot and sets six global lines instead, in the
  same box, type and colours: "The world, Cheaper oil, dearer money", "Artificial intelligence,
  Who pays for the build", "Eight markets, One question", "The checks, The view under stress",
  "Commodities, The slow unwind" and "The calendar, Dates that will test every call". Each points to
  a part or chapter of the book. Two lines changed after the region split of 13 Dec, when the
  combined Wall Street and Jakarta part went: they read "Six markets, One yardstick" and "Wall
  Street and Jakarta, Two markets, two prices" before. Two lines are the RPT-030 cover's own. `cover-book-erase.py` clears the old deck (only that band
  changes, which it asserts), `cover-book.html` sets the new one, and `cover-book.mjs` renders it in
  headless Edge and writes the files. RPT-030 keeps its own cover.

## Captions

Original chart captions stay as printed, except for the edits of the review of 13 Dec 2026 below (file names, a draft note and a data apology). Two printed captions carry no date, so a dated
line is set under them, from the chapter's own text:

- f-036-018, transmission map: "Longhand view as of 12 Dec 2026" (the edition date).
- f-125-072, v1.0 against v1.1: "Updated record of 12 Dec 2026 (decision P11)" (n06, section 11).

## Charts

- The 67 first-edition charts are redrawn in crayon with their printed titles, subtitles and
  values. Each chart's `trace` in `charts.json` says where every value comes from: a printed label,
  a repo data file, or a position measured from the image.
- Two pieces of text were cut at the edge of the first-edition images and are completed: the
  title of f-061-036 ("$1.94t" reads "$1.94tn", as the 12 Dec text says on p.81) and the September
  2026 block label of f-096-057 ("still ci" reads "still cites", which no uncut copy confirms).
  The f-096-057 subtitle joined two notes with a middle dot, and they now set as two lines.
- Where a printed chart and a newer primary series differ, the chart is drawn as published and the
  difference is logged in its trace: Korea exports for November 259 and 99 (MOTIE gives 264.9 and
  100.2, corrections C01 and C02), STOXX 600 +8.7 (STOXX gives 7.97, C04), Taiwan total exports
  for July 32.9 (CSV 32.8), euro-area headline HICP for August 3.3 (CSV 3.2) and energy for
  September left out (CSV 19.0), Japan core and core-core months as published, Japan headline CPI
  for June 1.7 as published (CSV 1.6, found by the chart review of 13 Dec and measured into
  `charts-measured.json`), China PPI from January as published (C06 gives December 2025 at −1.9%),
  and three high-yield OAS points on f-107-062.

Chart review of 13 Dec 2026. Two fresh Claude subagents with no writing context (stand-in
reviewers, not Codex) compared every printed text and number in `charts.json` with the
first-edition images, 67 charts and about 1,280 items. Every printed value matched. The drawing
was brought back to the first edition where it had drifted:

- A line the first edition drew was missing: JPMorgan's 7,200 KOSPI target on f-017-007, now drawn
  with Citi's 7,500 and Morgan Stanley's 7,000.
- Colour roles: lines that are not Longhand's are grey again, as printed (the Reuters poll on
  f-009-002, the DGBAS forecast on f-013-005, the base case on f-017-007, the SEP path on
  f-096-057, which also gets its end dot back). Reference lines drawn red are grey again
  (f-013-004, f-024-010, f-056-031), and two bars drawn light grey match their neighbours
  (f-055-030, f-059-034).
- Axes: tick labels, units and signs as printed on f-009-003, f-016-006, f-020-009, f-031-014,
  f-044-021, f-052-027, f-056-031, f-056-032, f-069-043, f-070-044, f-070-045, f-074-049, f-077-052,
  f-096-057, f-098-059, f-101-060, f-112-065 and f-120-069. The four horizontal bar charts without a
  scale in the first edition (f-024-011, f-028-013, f-063-038, f-066-041) show only their zero
  line, and f-046-023 has no scale or axis title, as printed.
- Labels the first edition did not print are gone: the bar-end values on f-049-024 and the 13
  dates on f-098-059. The second subtitle line of f-077-053 is a subtitle again, not a note.
- A count of zero draws no column (f-046-023).
- The source lines printed inside three images (f-114-066, f-115-067, f-125-072) stay in the
  captions only, which carry the same sources.
- The small chapter icons are the opener drawings without their words. At icon size the words
  would print under 2 pt in a fallback font.

## Layout

- Tables follow RPT-030: one rule under the header, numbers right-aligned in Archivo with tabular
  figures, the first column left. A number keeps its bracket on its line ("4,700 (20%)",
  "3,870.89 (9 Dec)"), and end-2027 or RPT-030 never breaks at the hyphen.
- Charts never shrink below the width at which their smallest label is 8 pt. On a phone they
  scroll sideways inside their box.
- Motion: charts draw in once when they come into view, key figures count up and end on the
  printed text. With reduced motion everything shows at once and nothing moves.
- Print: the running foot is a CSS margin box in Archivo, the paper runs to the sheet edge, and
  the bookmarks start Cover, Contents. Chrome rasterises the crayon filters at 300 dpi, so
  `scripts/outlook-2027-book-pdfslim.py` resamples only those layers to 150 dpi JPEG (about 196 MB
  to 31 MB). Text, axes and numbers stay vector.
- Print gaps (13 Dec 2026). An RPT-030 exhibit with one chart keeps its head, legend, chart and
  source on one page. The first build left "Out of every 100" and its legend at the foot of one
  page and the dots on the next. Exhibits with two charts or a table still break between panels
  or rows, as RPT-030 has them. That exhibit's two dot grids stack into a drawing taller than the
  printed page, so in the book's print it sets 150 mm high, which keeps its smallest words at
  8.3 pt. `outlook-2027-book-check.py` now fails any figure whose title and source print on
  different pages.
- Gaps before figures. A book figure too tall for the space left on a page used to leave the
  foot of that page empty. After the first printing, the print script finds each page whose foot is
  at least a tenth of the text area empty (FLOAT_GAP: four lines of body text plus a figure's top
  margin) and whose next page opens with a book figure, and moves the whole paragraphs that follow
  the figure up into the gap, as a book's figures float. The text keeps its order and nothing is
  added. When the figure closes its section (a heading, a note or another figure follows), no text
  from the next section may move above it. The figure may instead set before the last paragraph of
  its own section, when the gap and that paragraph together hold it. RPT-030 blocks are left alone,
  because there the next paragraph sits under the exhibit's own subheading. The text does not refer
  to these charts as "above" or "below".
- A chapter whose last printed page holds only a few lines is set a little tighter (paragraph and
  figure spacing, leading 1.5 to 1.45), so the lines join the page before. The print script
  measures this after the first printing. The threshold, TAIL = 25% of the text area, comes from
  `scripts/outlook-2027-book-tails.py` on the print of commit cd3ea5c: nine chapter-end pages sat
  between 2% and 21% full with one to seven lines each, and the next fullest was 29%. A chapter
  still short after that gets one more, smaller step (leading 1.42). Part dividers and chapter
  starts keep their own pages.

## Review of 13 Dec 2026 (outside review by Gemini)

The owner passed on a review written by Gemini and asked for its fixes. Each point was checked
against the files first. Several did not hold for this book. What was done, and what was not:

| Point | Verdict | Action |
|---|---|---|
| RPT-030 ratings beside the 2027 calls (NVIDIA, Micron, TSMC ADS, ADRO) | Holds | "RPT-030 prevails" notes replaced by one reconciliation in each market-calls section: Table 2 grades single stocks against their own targets, the calls rank baskets against an index over 2027. No rating or call changed. RPT-030's own text is unchanged |
| APBN set against year-end levels | Holds | The budget comparison and the oil card in the Indonesia chapter now use 2027 averages: EIA's $85.00 Brent and our model's Rp18,490 (5.7% weaker than Rp17,500). Both raise the subsidy cost. The notes that flagged the mismatch are removed |
| Korea's multiple "stays near 3.5 times" | Holds | The base case says the multiple falls from 3.2 to about 2.8 times on 2027 earnings (5,800 / 5,064.32 / 1.30 = 0.881). Base, probability and stance unchanged |
| DXY 101 without numbers | Holds | Rate gaps in figures from 11 Dec: Fed +50bp to 4.75% (our base), BOJ +75bp to 2.00% (Reuters poll), ECB about +75bp to 3.25% (market pricing), so the gaps narrow by about 25bp. The call is framed as late in 2027, needing the Fed to stop at 4.75%, and as a 50% call |
| Three US multiples, CAPE "not reachable" | Holds | Each multiple names its index, source and date, and one sentence sets the three side by side. The secondary CAPE readings (36.6x, 40.3x) give way to RPT-030's 38.3 from Shiller's data, December 2026, 97.8th percentile since 1881 (cape-regression.json) |
| 200,000 draws read as precision | Holds | The predictions chapter now says the calls are structured judgements priced on one set of scenarios, that the draws add consistency and not accuracy, that RPT-030's tests are fitted and tested out of sample, and that the audit widened the grading bands |
| "10.6 mb/d", USD/KRW "1.325", "CEG 225.93GEV", missing ₹ | Does not hold | The book already prints 0.6 mb/d, 1,325, "CEG 225.93, GEV 684.93" and the ₹ signs. No change |
| Solar 630/215 GW, A1 60%, cloud capex 55% | Holds | Settled by the pack's own errors log: chart bars 640 and 222 GW and A1 at 65%, as the register, text and scorecard give. Cloud capex title and the house-view summary use the chart's own +53% ($957bn to $1,460bn). The text keeps TrendForce's +55%, attributed to TrendForce, which uses its own 2026 base |
| trn | Holds | "trn" reads "tn" (9 places in the regions chapters). $ and US$ are left as printed: US$ marks the US dollar in Asian contexts beside NT$, HK$ and Rp |
| Draft notes in key-stock tables | Holds | Tokyo Electron's unconfirmed 14.5x, HDFC Bank's 12.0x from 23 Oct and Schneider Electric's €323.48 target now read "n/a", as other unsourced cells do (the house rules bar the dash Gemini suggested). The apology notes and the Reliance sentence are gone. Korea's price column (three of five n/a) is folded into the data column, with both prices kept |
| Pluang as a source | Partly | Pluang stays named, because it is the source. The sector-fund caption now says "Nine of the eleven sector funds, without communication services and industrials" instead of an apology |
| Workflow wording | Holds | The audit's scope line, "blocked for our reader" (2), "pages we opened" (5) and the "seven of nine" caption note are rewritten or removed. File names leave prose and captions in Parts 1 to 5: "data in x.csv" shows as a "Data file" link. Part 6 (the ledger) and Appendix B (the method) keep theirs |
| Part D notes in Parts 1 to 4 | Holds | Of 23 notes that carried audit updates or patches, 19 become short footnotes and 4 go, because the text now settles them. Decision and log codes (P1, P11, U001 to U023) leave the body and stay in Part 6 |
| Doubled chart text, broken hyphens, blurry scatter | Does not hold | This book's text layer has no doubled letters, "end-2027" is intact 112 times, and the P/B against ROE scatter (p.101) sets in vector text. Gemini's page numbers fit neither this book nor the pack |
| Bridge sentences, Part 2 openings | Holds | All 38 chapter-end bridges are removed. The six regional openings are rewritten with every number kept |
| Repeated background across parts | Not done | Each chapter is meant to read on its own, and cutting the repeats would take sourced figures out of the chapters that use them |

The two secondary CAPE sources stay in the sources list, because the audit consulted them.

## Plain names and one chapter per market (13 Dec 2026)

The owner asked for a book that reads as research, with no internal codes, no model files and
every market in its own chapter.

- Names, not codes. "RPT-030" became "our market report". Parts A to D became the framework,
  the predictions, the fact checks and the audit. Evidence tags such as [A] and [S] stay only in
  the source list, with a legend. Decision codes left the prose. Call IDs (E1, U1, M6, I9 and so
  on) stay, because the scorecard grades them.
- No model files. The book's copy of the report drops its download list and every model or data
  file link (`forBook()` in the builder). File names in the text became words. The report's own
  page keeps its files.
- Punctuation. Chart titles and captions lost their semicolons, slashes and middle dots, and the
  copy lint is clean on the whole page.
- Each part opens with a short intro that says where it sits in the argument (`{intro=...}`).
- One chapter per market. The combined part "Wall Street and Jakarta" is gone. The United States
  now opens the regions part and Indonesia closes it, so Part 2 has eight market chapters. Each
  carries only its own market's report sections: Wall Street, AI and technology and the US half of
  Sectors in the US chapter, Indonesia, Wall Street to Jakarta and the Jakarta half of Sectors in
  the Indonesia chapter. The builder splits Sectors at its United States heading.
- Report sections that cover both markets sit with their subject. Commodities closes Part 1 as
  "The forecast to beat". The range board, the judgement and the bad year open the checks as
  "Ranges, not targets". The scorecard opens Keeping score as "The record so far", the prediction
  log follows "A record we cannot rewrite", and Method and data is Appendix E. "When the verdicts
  come in" moved to Keeping score. The report's section numbers are hidden in the book and its
  "section 06" style references name the section.
- The rupiah paragraph moved from the global FX section to the Indonesia chapter, and the 2027 in
  brief lede no longer leads with Indonesia. In the house view table the US and Indonesia rows say
  "In its own chapter" in place of "In Part 3". Their trigger cells are the first edition's, which
  are not the report's change rule, so the report's stance is not put in that row.
- News after the freeze, checked on 13 Dec 2026: nothing new from a primary source. MSCI's
  Indonesia consultation still closes on 30 Apr 2027 with a decision by 30 Jun 2027. The ECB and
  the CBC decide on 17 Dec and the BOJ on 18 Dec, after the freeze.
- Print layout, measured with PyMuPDF on the text area of each page. Before: 194 pages, 50 of them
  more than a fifth empty, most at chapter ends. Chapters now run on inside their part under a
  navy rule, and only parts start a page. The report's sections no longer start a page each in
  the book. A part's title page with a long chapter list gets a smaller drawing, so it fits one
  page (Parts 2 and 5 ran onto a blank page). The float step now also lifts paragraphs and cards
  under a subheading that opens the next page, scoped to the gap's own chapter.
- Three print faults found and fixed on the way. Hiding the report's section numbers left its
  head grid with a max-content column, the page grew to 1,110 px and the browser shrank the whole
  print to 7 pt; the head is now one column, and the print script stops if the page is ever
  wider than its column. The report prose was a one-column multicol box, and Chrome printed two
  lines on top of each other where it crossed a page; it is now a plain block. The part label
  counts the parts ("Part 2 of 7").
- The web check's draw test now waits for each chart's own staggered animation. The chart it
  scrolls to became the BOJ chart after the move, whose last group ends at 2.0 s.

## Published (14 Dec 2026)

The owner decided on 14 Dec 2026 to publish final. The draft labels are gone from both pages:
the book's "Draft. This edition is not published yet." line and its footer sentence, the print
foot (now "Data as of 11 to 12 December 2026"), the report's draft banner and footer sentence, and
the report print's foot (now "Data frozen 7 to 12 December 2026"). The report's one unwritten
stub, the Longhand concentration index, is removed from the page rather than left as "still to
come". The catalogue date is 12 Dec 2026, the book's byline.

## Open items

Skipped by instruction, because they need `predictions-model/` or `audit/`, which are not in the
repo:

- The sha256 check of `forecast_register_original.csv`.
- ERRORS items that settle against the model outputs: M6 printed at 55% where v1.0 gives 57.6%
  (U006), the widened bands P1 (U008 to U021) against the register, and A1, solar and storage,
  X8, W4 and I3, which settle against `outputs/estimates.csv`.

Kept as printed, with the gap logged (task 5 keeps chart values, and the text keeps its numbers):

- f-056-031: the title's 300 hours against the chart's 328 hours.
- f-121-070: the chart's $104 against the scorecard's $103.
- f-074-050: the chart's 17,916 against the text's range starting at 17,920.
- f-073-048: the chart's 820 MW against 815 MW for I3 in the Appendix A estimates table.
- f-111-064: MSCI China at 9.3x against 9.4x in the valuation table on the same page (pack
  ERRORS, cross-section item 2).
- f-120-069: the US 10Y at 23% against 22% in the grading-bands table (pack ERRORS, item 2 of the
  model checks).
- f-055-029: the blue labels add to 936 against the subtitle's "total 935", a rounding in the
  first edition.

Not applied to the book, because the 12 Dec text is kept: corrections C01 to C08 in
`outlook-2027/data/global/corrections.csv`. They check the global chapters' figures and sources
against primary releases.

Kept from the pack's own errors log, unchanged: figures that differ between chapters (USD/KRW
1,325 against 1,327.7, palm oil US$995 against US$994, W4 230k against 243k, A1 $985bn against
$993bn), Part D's chart numbers, and Tokyo Electron's forward P/E. The sentence with the BI rate
source dated 18 Jun 2026 for an 18 November decision is not in the book: it was one of the
duplicates dropped in the RPT-030 merge (the United States and Indonesia notes above), and RPT-030 states the same path without
that source date.

Copy lint: clean on the whole page since 13 Dec 2026. The formula block uses × and an unspaced
division slash, which the lint allows.

The book is in the Library as "Outlook 2027: Cheaper Oil, Dearer Money" (catalogue id outlook-2027-2026-12-13, dated 12 Dec 2026 as the book's byline, added 14 Dec), with the crayon block art as its card. Both pages are in the sitemap. The report page (`outlook-2027.html`) has no card of its own, because the book carries it in full.
