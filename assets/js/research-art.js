/* Presentation-only art. Original document captures remain available as a
   fallback. Editorial illustrations are conceptual, never research data. */
(function () {
  'use strict';
  const base = new URL('../../assets/img/research/', document.currentScript.src);
  const records = {
    'more-nickel-2026-10-15': ['covers/nickel-seaview-art.webp', 'Conceptual editorial illustration looking from sea toward processing halls, a jetty and inland laterite workings', 'illustration'],
    'coal-in-transition-2026-10-08': ['coal-trade-map.png', 'Export atlas · conceptual links, not vessel routes', 'exhibit'],
    'the-power-behind-ai-update-2026-10-09': ['ai-october-price.png', 'DCII price index · October checkpoint', 'exhibit'],
    'indonesia-ai-power-water-2026-10-05': ['ai-resource-flow.png', 'Power & water · schematic, not measured volumes', 'exhibit'],
    'ihsg-weekly-2026-10-02': ['ihsg-october-close.png', 'IHSG daily closes · week ending 2 October 2026', 'exhibit'],
    'ihsg-weekly-2026-09-25': ['ihsg-september-close.png', 'IHSG daily closes · week ending 25 September 2026', 'exhibit'],
    'the-power-behind-ai-2026-09-24': ['ai-capacity.png', 'Jakarta capacity · published stage comparison', 'exhibit'],
    'us-treasury-update-2026-10-08': ['us-treasury-update-2026-10-08.png', 'Original report · opening page', 'document'],
    'inet-2026-09-27': ['inet-2026-09-27.png', 'Original report · opening page', 'document'],
    'macro-2026-09-24': ['macro-2026-09-24.png', 'Original report · opening page', 'document'],
    'sector-2026-09-24': ['sector-2026-09-24.png', 'Original report · opening page', 'document'],
    'adro-2026-09-03': ['adro-2026-09-03.png', 'Original report · opening page', 'document']
  };
  const covers = {
    'the-ai-race-2026-12-23': ['ai-race', '#14262b', 8.4, 'The AI Race:|Early in Use,|Late in the Build', 'A crayon drawing of a red running track climbing on blue piers. Five yellow road rollers lay it far ahead while a crowd of runners follows, one of them in green out in front, conceptually illustrated'],
    'asml-2026-12-23': ['asml-stray-light', '#ead7ae', 9.6, 'Stray Light:|Fine Work,|Thin Pay', 'A crayon drawing of a beam of light in four coloured stripes that hits a layered mirror and turns down onto a chip wafer. The red stripe misses the wafer. The widths are parts of the share price, drawn to scale'],
    'indonesia-banks-2026-12-22': ['idn-banks', '#14262b', 8.4, 'Above the Book:|Buy Mandiri and|BNI, Sell BCA', 'A crayon drawing of children on top of a giant closed book, flying four kites with the BCA, BRI, Mandiri and BNI logos. The BCA kite is far above the book, BRI and Mandiri are just above it and BNI hangs below the edge, conceptually illustrated'],
    'outlook-2027-2026-12-13': ['outlook-2027', '#14262b', 5.8, 'Outlook 2027:|Cheaper Oil, Dearer Money', 'A dark crayon block with a stock exchange, a crane, an oil rig, a port, a mine, factories, palm trees, office towers and a chip, drawn in code'],
    'tsm-2026-11-01': ['tsmc-fab', '#14262b', 7.6, 'The Price|Arrived Before|the Profits.', 'A TSMC fab building with a red stripe and the tsmc wordmark on a wafer emblem above a grassy hill, where a red sports car has already arrived while a truck of crates is still climbing the lane, conceptually illustrated'],
    'nvda-2026-10-25': ['nvda-road', '#14262b', 11.2, 'Not a Cliff.|The Road|Goes On.', 'A man in a leather jacket pulls a small cart of chips along a road that runs past a cliff edge onto a long bridge, toward data-center halls still under construction'],
    'ihsg-weekly-2026-12-18': ['ihsg-crane', '#14262b', 6.4, "Jakarta Went Down|for Four Days and|Came Back in One.|We Stay Cautious.", 'A dark crayon block with five buildings whose roofs step down from a tall tower to a street stall, a careful figure under a red umbrella on the highest roof, and a red crane holding four bundles level with that roof while a heap of red and gold crates stays on the ground, conceptually illustrated'],
    'ihsg-weekly-2026-12-11': ['ihsg-level', '#14262b', 6.4, "Jakarta Fell 4%|and Our Neutral Call|Did Not Warn You.|We Turn Cautious.", 'A brass spirit level with its bubble in the centre lies across a deep pit in dark rock, with five bundles stacked on the pit floor, two cracked red blocks still falling, and a field of coins beside it, a few gold ones above the ground line and hundreds of pale red ones below, conceptually illustrated'],
    'ihsg-weekly-2026-12-04': ['ihsg-ledger-stack', '#14262b', 6.4, "Jakarta and|Wall Street Both|Hung on a Few|Big Stocks. We Stay|Neutral on Both.", 'A paper-cut stack standing on an ink rule: a gold bar, a banknote bundle, a block printed with signal arcs, a block printed with benzene rings and a hammered copper plate, topped by a loose ream of slips, beside rows of coins, while two cracked red blocks fall into dark rock strata below the rule, conceptually illustrated'],
    'ihsg-monthly-2026-11': ['ihsg-globe', '#14262b', 6.8, "Asia's Chip Markets|Fell Hard. Five|Jakarta Stocks|Carried the Month.", 'A collage on squared paper: an inked globe turned to Asia across a teal and a deep blue block, a heavy ink grid with a rust dot on Jakarta, storm clouds over Taiwan, South Korea and Japan, and a halftone block, conceptually illustrated'],
    'ihsg-weekly-2026-11-20': ['ihsg-vista', '#162a30', 8.8, 'The World Sold AI.|Jakarta Sold|Its Miners.', 'A wide view over Jakarta in late sun, with a terraced gold and copper pit and its haul trucks in the foreground, the twin exchange towers standing tall in the city, a storm with curtains of rain rolling in over the sea on the left, conceptually illustrated'],
    'ihsg-weekly-2026-11-13': ['ihsg-skyline', '#14262b', 8.8, 'A Smaller Index,|a Narrow Rally', 'Looking straight down from above the clouds past a jet, through a gap onto tall towers that lean in toward a plaza where a golden bull balloon floats, conceptually illustrated'],
    'ihsg-weekly-2026-11-06': ['ihsg-hole', '#14262b', 8.8, 'A Quiet Week|With a Hole in|the New Index', 'Two paving workers kneel beside a missing stone in a newly laid plaza in front of twin glass towers, looking up at a thin bamboo pole that lifts an orange balloon, conceptually illustrated'],
    'ihsg-weekly-2026-10-30': ['ihsg-stack', '#14262b', 7.6, 'A Bounce Built|on Thin Stocks|Gave Way', 'A fruit seller, a woman in a hijab and an office worker steady a tall stack of crates built on thin bamboo poles in front of twin glass towers, conceptually illustrated'],
    'ihsg-weekly-2026-10-23': ['ihsg-plaza', '#14262b', 9.4, 'Local Money Bought|the Bounce. Foreign|Money Sold It.', 'An afternoon in a landscaped Jakarta plaza beneath twin office towers, with pedestrians, a cyclist and a coffee cart, conceptually illustrated'],
    'ihsg-weekly-2026-10-16': ['ihsg-trust', '#ead7ae', 10.1, 'Trust Has a Price.|The Market|Is Paying.', 'An engraved brass balance with glass blocks and a stone weight on a fractured pedestal, a conceptual illustration of market trust'],
    'more-nickel-2026-10-15': ['nickel-seaview', '#ead7ae', 11.2, 'More Nickel.|Who Makes|the Money?', 'A view from sea toward a coastal processing works and inland laterite benches, conceptually illustrated'],
    'ihsg-weekly-2026-10-09': ['ihsg-recovery', '#ead7ae', 10.1, 'Prices Recovered.|Foreign Selling|Persisted.', 'A Jakarta skyline, elevated roads and terrace greenery at golden hour, conceptually illustrated'],
    'adro-2026-09-03': ['smelter', '#ead7ae', 11.2, 'The Smelter|Is the Whole|Thesis', 'A tropical aluminium smelter and industrial infrastructure'],
    'macro-2026-09-24': ['rates', '#14262b', 12.2, 'Dovish or|Hawkish?', 'Conceptual central-bank architecture illustrated in vintage ink'],
    'the-power-behind-ai-2026-09-24': ['ai-power', '#ead7ae', 12.2, 'The Power|Behind AI', 'A data-center campus connected to electrical infrastructure'],
    'ihsg-weekly-2026-09-25': ['ihsg-september', '#f0ddbb', 10.1, 'Foreign Selling|Persisted.|The Rebound Failed.', 'A market researcher reviewing unmarked papers in an exchange district'],
    'inet-2026-09-27': ['inet', '#143536', 10.2, 'Priced for a|Network Nobody|Has Paid For Yet', 'An engineer inspecting telecommunications infrastructure across an Indonesian coastline'],
    'ihsg-weekly-2026-10-02': ['ihsg-october', '#f0ddbb', 10.1, 'Foreign Selling|Deepened.|Technology Led|the Fall.', 'A city exchange district in muted red and charcoal'],
    'indonesia-ai-power-water-2026-10-05': ['ai-resource', '#ead7ae', 11.5, 'AI Runs on|Power and|Water', 'A tropical data-center campus with electricity and cooling-water infrastructure'],
    'us-treasury-update-2026-10-08': ['treasury', '#14262b', 12.2, 'Higher Yields,|Uneven Effects', 'US Capitol architecture and an urban street in an editorial engraving'],
    'coal-in-transition-2026-10-08': ['coal-trade', '#142b2b', 11.2, 'Coal Still Burns.|Trade Is|Changing.', 'Coal stockpiles, port equipment and a bulk carrier, conceptually illustrated'],
    'the-power-behind-ai-update-2026-10-09': ['ai-october', '#ead7ae', 8.8, 'The Power|Behind AI:|October Checkpoint', 'A tropical data-center campus and ongoing construction']
  };
  function originalForReport(report) {
      const entry = records[report.id];
      return entry ? { src: new URL(entry[0], base).href, caption: entry[1], kind: entry[2] } : null;
  }
  window.LonghandArt = {
    originalForReport,
    forReport(report) {
      const entry = !report.isLocal && covers[report.id];
      return entry ? { src: new URL(`covers/${entry[0]}-art.webp?v=2026-10-10final`, base).href, caption: `Editorial illustration · ${entry[4]}`, kind: 'illustration' } : originalForReport(report);
    },
    coverHTML(report, { compact = false, sizes: sizesHint } = {}) {
      const LH = window.Longhand;
      const entry = !report.isLocal && covers[report.id];
      if (!LH || (!entry && report.id !== 'sector-2026-09-24')) return '';
      const { esc, dateShort } = LH.util;
      const sizes = sizesHint || (compact ? '(max-width: 580px) 84px, 112px' : document.body.classList.contains('page-home') ? '(max-width: 580px) calc(100vw - 40px), (max-width: 1050px) calc((100vw - 80px) / 2), (max-width: 1400px) calc((100vw - 180px) / 4), 298px' : '(max-width: 580px) calc(100vw - 40px), (max-width: 1050px) calc((100vw - 80px) / 2), (max-width: 1400px) calc((100vw - 120px) / 3), 407px');
      if (!entry) {
        const art = originalForReport(report);
        return `<figure class="research-cover cover-original" data-report-cover="${esc(report.id)}"><img src="${esc(art.src)}" srcset="${esc(new URL('covers/memory-original-320.webp', base).href)} 320w, ${esc(art.src)} 637w" sizes="${sizes}" alt="${esc(report.title)} — original anime cover with three memory companies" width="637" height="900" loading="lazy" decoding="async"></figure>`;
      }
      // Line breaks are presentation hints only. Refuse stale typesetting if a
      // future catalogue revision changes the title.
      const title = entry[3].replaceAll('|', ' ') === report.title ? entry[3].split('|').map(esc).join('<br>') : esc(report.title);
      const art = this.forReport(report);
      const variants = [320, 640, 800].map((width) => `${esc(new URL(`covers/${entry[0]}-art-${width}.webp`, base).href)} ${width}w`).join(', ');
      const credit = entry[0] === 'nickel-seaview' ? '<a class="cover-credit" href="more-nickel.html#visual-note" aria-label="About the nickel cover artwork">Artwork note ↗</a>' : '';
      const depth = entry[0] === 'ihsg-trust';
      return `<figure class="research-cover${depth ? ' cover-trust' : ''}${credit ? ' cover-has-credit' : ''}${entry[1] === '#ead7ae' ? ' cover-tone-navy' : entry[1].startsWith('#14') ? ' cover-tone-paper' : ''}" data-report-cover="${esc(report.id)}" style="--cover-ink:${entry[1]};--cover-title-size:${entry[2]}cqw">
        <img src="${esc(art.src)}" ${variants ? `srcset="${variants}, ${esc(art.src)} 1024w" sizes="${sizes}"` : ''} alt="${esc(art.caption)}" width="1024" height="1536" loading="lazy" decoding="async">
        <figcaption class="cover-type" aria-hidden="true"><div class="cover-edition"><span>${esc(LH.catalogueNo(report))}<b>${esc(report.ticker || report.category)}</b><time datetime="${esc(report.date)}">${esc(dateShort(report.date))}</time></span><span class="cover-subject">${esc(report.category)} · ${esc(report.company)}</span></div><strong class="cover-headline">${title}</strong><span class="cover-signature">Longhand <small>Research</small></span></figcaption>${credit}
      ${depth ? '<span class="cover-foreground" aria-hidden="true"></span>' : ''}</figure>`;
    }
  };
})();
