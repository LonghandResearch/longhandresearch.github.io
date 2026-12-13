# Outlook 2027, book edition (RPT-030 revision pack)

The book edition puts the revision pack of 12 December 2026 on the site as one page and one print
file. The pack's final PDF (`web/Outlook-2027-revised.pdf`, 166 pages) is the reference for every
number. The United States and Indonesia chapters carry the RPT-030 sections of `outlook-2027.html`
byte for byte. RPT-030's own page and its 43-page print edition are not changed.

This file is the decision log for the build. Every change to the pack's text is listed with its
reason. No call, probability, target, stance, rating, date, source or label was changed.

## Files

| Path | What it is |
|---|---|
| `outlook-2027-book.html` | The page. Built by the script below, never edited by hand |
| `outlook-2027/longhand-outlook-2027-book.pdf` | The print edition, 205 pages with the cover, 31.0 MB |
| `outlook-2027/book/md/n01.md` to `n08.md` | The pack's chapters, in the pack's order |
| `outlook-2027/book/charts.json` | The first edition's 67 charts as data: titles, subtitles, values and a `trace` per chart |
| `outlook-2027/book/charts-measured.json` | Positions read from the first-edition images, drawn but never printed as numbers |
| `outlook-2027/book/figs/` | The first-edition chart images, kept as the measured reference |
| `outlook-2027/book/data/` | CSVs of the eight charts drawn from the chapters' own figures |
| `outlook-2027/book/art/` | 49 crayon drawings, made by `scripts/outlook-2027-book-draw.mjs` |
| `outlook-2027/data/global/` | Primary-source series behind the global charts, and `corrections.csv` |
| `assets/css/outlook-2027-book.css`, `assets/js/outlook-2027/book.js` | Style "sketchbook" and its motion |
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

- Numbers: 5,934 in the chapter text, 0 missing from the 12 Dec PDF or RPT-030. NVIDIA $285,
  Micron $1,250 and ADRO Rp3,354 trace to the RPT-030 scorecard table.
- Print: 205 pages, smallest text 8.0 pt, no overlapping text, every body page has the running
  foot, 61 bookmarks, only the web fonts plus Gaegu and Consolas embedded.
- Web: no console errors, no sideways scroll on the phone, no overlapping chart labels in 2,357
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

n02
- Key figures written as pairs: "3,400 and 4,700", "30,000 and 50,000", "4,000 and 7,000",
  "3,500 and 4,900", "23,000 and 30,000", "570 and 720".
- Captions of the Japan charts drawn from the chapter's own CSVs (BOJ, JGB, EPS and TOPIX):
  semicolons became sentences or "with", for example "[A], with 18 Dec 2026 and end-2027 from the
  Reuters poll".
  The JGB title reads "…below its September peak, and our end-2027 base is 2.80%".

n03
- Market-call captions: semicolons became sentences, and "(200,000 simulated years), with prices
  from Pluang" twice.
- The transmission map caption gets a dated line beside the printed words (see Captions below).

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

## Captions

Original chart captions stay exactly as printed. Two printed captions carry no date, so a dated
line is set under them, from the chapter's own text:

- f-036-018, transmission map: "Longhand view as of 12 Dec 2026" (the edition date).
- f-125-072, v1.0 against v1.1: "Updated record of 12 Dec 2026 (decision P11)" (n06, section 11).

## Charts

- The 67 first-edition charts are redrawn in crayon with their printed titles, subtitles and
  values. Each chart's `trace` in `charts.json` says where every value comes from: a printed label,
  a repo data file, or a position measured from the image.
- Two titles were clipped at the edge of the first-edition images and are completed: f-061-036
  and f-096-057. The f-096-057 subtitle joined two notes with a middle dot, and they now set as two
  lines.
- Where a printed chart and a newer primary series differ, the chart is drawn as published and the
  difference is logged in its trace: Korea exports for November 259 and 99 (MOTIR gives 264.9 and
  100.2, corrections C01 and C02), STOXX 600 +8.7 (STOXX gives 7.97, C04), Taiwan total exports
  for July 32.9 (CSV 32.8), euro-area headline HICP for August 3.3 (CSV 3.2) and energy for
  September left out (CSV 19.0), Japan core and core-core months as published, China PPI from
  January as published (C06 gives December 2025 at −1.9%), and three high-yield OAS points on
  f-107-062.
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

## Open items

Skipped by instruction, because they need `predictions-model/` or `audit/`, which are not in the
repo:

- The sha256 check of `forecast_register_original.csv`.
- ERRORS items that settle against the model outputs: M6 printed at 55% where v1.0 gives 57.6%
  (U006), the widened bands P1 (U008 to U021) against the register, and A1, solar and storage,
  X8, W4 and I3, which settle against `outputs/estimates.csv`.

Kept as printed, with the gap logged (task 5 keeps chart values, and the text keeps its numbers):

- f-052-026: the chart's 630 GW and 215 GW against the text's 640 GW and 222 GW.
- f-055-029: 60% beside A1 against the register's 65%.
- f-055-030: the chart's +53% against the title's 55%.
- f-056-031: the title's 300 hours against the chart's 328 hours.
- f-121-070: the chart's $104 against the scorecard's $103.
- f-074-050: the chart's 17,916 against the text's range starting at 17,920.
- f-073-048: the chart's 820 MW against 815 MW for I3 in the Appendix A estimates table.

Not applied to the book, because the 12 Dec text is kept: corrections C01 to C08 in
`outlook-2027/data/global/corrections.csv`. They check the global chapters' figures and sources
against primary releases.

Kept from the pack's own errors log, unchanged: figures that differ between chapters (USD/KRW
1,325 against 1,327.7, palm oil US$995 against US$994, W4 230k against 243k, A1 $985bn against
$993bn), the BI rate source dated 18 Jun 2026 for an 18 November decision, Part D's chart
numbers, and Tokyo Electron's forward P/E.

Copy lint: 67 hits remain, all kept on purpose. 58 semicolons, 2 "PDF" and 1 slash are in
first-edition chart titles and captions, 4 middle dots and 1 slash are in the formula block, and
1 slash is the quoted "4 / 1041 / 38".

The book page is not yet linked from the site or listed in the sitemap.
