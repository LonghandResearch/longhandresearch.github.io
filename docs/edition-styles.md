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
