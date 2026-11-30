# November 2026 monthly edition: plan

Status: built on 30 November 2026 (RPT-027, branch `claude/monthly-nov-2026`). This file is the
plan as written before the build. The edition, its audit record and `docs/edition-styles.md` describe
what was built. No figure in this plan is a market reading.

## What the owner asked for

One edition with a different look and reach from the weekly: a monthly read of
November 2026 that sets Indonesia beside the United States, Japan, South Korea,
Taiwan, China and Europe. November gets the deepest analysis we have
published, and the edition closes with a short, testable view of December.
A full December outlook follows as its own edition. Earlier weekly editions keep their current look.

## Facts that shape the timing

- 30 November 2026 is a Monday and an IDX trading day, so November does not end
  with the 23 to 27 November files. The month needs the 30 November daily file.
- IDX publishes the November monthly statistics (`ms_equity_2611`, bond and
  sukuk files) early in December. The files in `Downloads\jci 23-27` cover the
  23 to 27 November week plus the October monthly books, not November.
- Asian markets close before New York on 30 November, so the month's last US
  close comes after Jakarta's.

## Seven markets and where each figure comes from

Primary sources first, as in `QA.md` and the research standard. Press facts
need two reputable outlets.

| Market | Index | Currency against USD | Policy and macro |
| --- | --- | --- | --- |
| Indonesia | IHSG, IDX daily, weekly and monthly statistics | BI JISDOR | Bank Indonesia releases |
| United States | S&P 500 (S&P DJI), Nasdaq Composite and Nasdaq 100 (Nasdaq), Dow | Dollar index context only | Federal Reserve, BLS, Treasury yield curve, FRED |
| Japan | Nikkei 225 (Nikkei Inc.), TOPIX (JPX) | USD/JPY from FRED H.10 | Bank of Japan |
| South Korea | KOSPI (KRX) | USD/KRW from FRED H.10 | Bank of Korea |
| Taiwan | TAIEX (TWSE) | USD/TWD from FRED H.10 | Central Bank of the Republic of China (Taiwan) |
| China | Shanghai Composite (SSE), Shenzhen Component (SZSE), CSI 300 | USD/CNY from FRED H.10 | People's Bank of China, NBS |
| Europe | Euro Stoxx 50 (STOXX), DAX (Deutsche Börse), CAC 40 (Euronext), FTSE 100 (FTSE Russell) | EUR/USD and GBP/USD from FRED H.10 | European Central Bank, Bank of England, Eurostat |

Each index gets its 31 October and 30 November closes from the exchange or
index owner. Returns are computed in the edition from those closes, never typed.
Foreign flow is shown only where the exchange publishes it (IDX, KRX, TWSE).
Where it does not, the cell says so instead of borrowing a press estimate.

## The new look

The edition sets `"style": "monthly"` in its JSON. The shared renderer turns
that into `weekly-monthly` on `<main>`, the same way `crayon` works today, and
every rule for the new look sits under that class. No other edition changes.

Model for the layout: the owner pointed to Anthropic's "Scenarios for our
Economic Future" page (anthropic.com/institute/econ-scenarios, read on 30
November 2026). We borrow how it reads, not how it looks as a brand. What we
take from it:

- A full-width canvas that stays on screen while short text cards scroll over
  it, and the canvas changes with each card.
- A unit picture: one small square per item, so the whole is visible and each
  part can be lit, sorted or regrouped as the story moves.
- One chart that is drawn in steps as the cards pass, ending with the full
  picture.
- An explorer near the end where the reader sets their own view and sees what
  it implies, followed by numbered findings.
- Calm paper ground, faint squared grid, hand textured fills.

What stays Longhand's own: our masthead and footer, Newsreader and Libre
Franklin, the `--viz-*` palette, the crayon grain we already have, our copy.
No logo, text, illustration or code is copied from that page.

What a reader sees, top to bottom:

1. **Opening.** Title, one paragraph and two buttons, "Read the month" and
   "Jump to the explorer", beside a faint grid that fills in as the page loads.
2. **The market is made of stocks.** The sticky canvas shows every IDX listed
   stock as one square, sized the same, coloured by its November return. Cards
   scroll over it: the squares sort into sectors, then the few stocks that
   moved the index light up, then foreign selling is laid over them. Every
   square comes from the frozen IDX file. Nothing is sampled or invented.
3. **Six markets, one month.** The canvas becomes a rebased line chart, 31
   October = 100. Cards add one market at a time: Indonesia, then Taiwan,
   South Korea, Japan, China and the United States. The last card shows all
   six, then the same lines in dollars.
4. **The world board.** Six market cards, each with the index return, the
   currency move and the return in dollars, Indonesia first.
5. **Chapters by market.** Indonesia first and deepest, then one short chapter
   per market: what moved the index, the currency and the central bank, and
   what it meant for foreign money in Jakarta.
6. **Explorer: your view for December.** The reader sets three things the
   month showed matter: the rupiah against the dollar, foreign flow into IDX,
   and the chip markets of Taiwan and South Korea. The page returns which of
   our three December paths their view sits closest to, with the signposts for
   each path. The paths are conditional cases with stated signposts, like the
   weekly's, with no probabilities and no forecast numbers we cannot source.
7. **Findings.** Three or four numbered findings, each with one exhibit.
8. **Sources**, listed once at the end.

Phones get the same order. The canvas sits in the top half, cards scroll in
the bottom half. With reduced motion, or without JavaScript, every step is a
plain figure followed by its text, and every value is in a table.

New renderer pieces, each covered by a test and by the site check:

- `scrolly` block: a sticky canvas with a list of steps. Each step names a
  state of the canvas and holds the card text.
- `unitGrid` canvas: one square per stock from `observations.stocks`, with
  sort, group and highlight states.
- `rebased` canvas: rebased lines drawn from daily closes in the data file.
- `marketBoard` block: computes returns from the two closes and the FX pair,
  refuses a card with a missing close.
- `explorer` block: three sliders mapped to the three paths by rules written
  in the data file, shown to the reader under the result.

Everything else reuses existing blocks (`paragraph`, `callout`, `table`,
`sectors` with global rows, `closes`, `flows`).

## Depth for November, a short view of December

- Each market chapter answers the same four questions so they can be compared:
  what moved the index (the stocks or sectors, with their share of the move),
  what the currency did, what the central bank did or signalled, and what it
  meant for foreign money in Jakarta.
- Cross-market links are argued, not assumed. A link (for example Taiwan's
  chip fall and Jakarta's foreign selling) is stated only with dated evidence
  on both sides, and the competing explanations are set side by side in the
  Heuer style table the weeklies use.
- The December view is short and testable. It gives three paths, each with
  the conditions that would have to hold and the first readings that would
  show it. Any number in it comes from a published source (central bank
  projections, policy meeting calendars, futures or survey readings with their
  date), never from our own guess. No probabilities.
- Each argument ends with what would change our mind.

## Every edition from now on has its own look

The owner wants each new report from this edition onward to have its own style
and UI. Earlier editions keep the look they have.

- The renderer keeps one switch, `"style"` in the edition JSON. Today it knows
  `crayon` as a special case. This work turns it into a small list of named
  styles, each one a class on `<main>` (`weekly-<name>`) plus its own
  stylesheet `assets/css/weekly-styles/<name>.css`, loaded only by an edition
  that asks for it.
- An edition with no `style`, or a name the list does not know, falls back to
  the current look, so no published edition changes.
- A style changes layout, type, colour and motion. It never changes a value,
  a calculation or the order of the argument. Charts keep the validated
  `--viz-*` palette and text contrast, and every style is checked at desktop
  and phone width in both themes with reduced motion on.
- `monthly` is the first style on this list. Each later edition gets a new
  name and its own design note in `docs/edition-styles.md`, so styles are not
  reused by accident.
- The site check refuses an edition whose `style` has no stylesheet.

## Address

The edition keeps the shared renderer and its URL pattern,
`ihsg-weekly.html?week=2026-11-30`, so catalogue, sitemap, feed and the site
check work without new page code.

## Steps

1. Build the `monthly` style, `marketBoard` and `rebased` with sample data
   marked as sample, preview at desktop and phone width in both themes.
2. After the 30 November close, extract the IDX daily and weekly files with
   `scripts/extract-ihsg-week.py`, and collect the five foreign markets from
   their primary sources into frozen files under `weekly/`.
3. When IDX releases the November monthly statistics, add their month totals
   and check them against the daily files before writing.
4. Write the edition with the weekly skill's argument and copy rules, trace
   every prose number by script, write `audits/RPT-027-2026-11-30.md`.
5. Cover, catalogue entry, sitemap, feed, site check, tests, PR, then the
   Obsidian vault after merge.

## Working assumptions

- The 23 to 27 November week is covered inside this monthly as its last full
  week, not as a separate edition.
- China means the mainland markets. Hong Kong stays out.
