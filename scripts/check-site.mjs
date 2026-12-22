// Check the site before a change is merged: scripts parse, JSON parses, the
// catalogue loads and points at files that exist, the sitemap matches the
// catalogue, and links between pages lead somewhere. Paths are compared
// letter for letter, because GitHub Pages is case-sensitive even when the
// computer the site is edited on is not.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = 'https://longhandresearch.github.io/';
const problems = [];
const fail = (file, message) => problems.push({ file, message });
const read = (file) => readFileSync(join(root, file), 'utf8');

/* Every file the repository tracks, so scratch files on a computer are not checked */
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0').filter(Boolean);

/* A path is a file only if every part of it matches a real name exactly,
   and it ends at a file rather than a folder */
const listings = new Map();
function existsExactly(path) {
  let dir = root;
  for (const part of path.split('/').filter(Boolean)) {
    if (!listings.has(dir)) listings.set(dir, existsSync(dir) ? readdirSync(dir) : []);
    if (!listings.get(dir).includes(part)) return false;
    dir = join(dir, part);
  }
  return dir !== root && statSync(dir).isFile();
}

/* 1. Scripts parse */
for (const file of tracked.filter((f) => /\.(m?js)$/.test(f))) {
  try {
    execFileSync(process.execPath, ['--check', join(root, file)], { stdio: 'pipe' });
  } catch (e) {
    fail(file, `does not parse: ${String(e.stderr || e.message).trim().split('\n').slice(0, 5).join(' ')}`);
  }
}

/* 2. JSON parses */
for (const file of tracked.filter((f) => f.endsWith('.json'))) {
  try { JSON.parse(read(file)); } catch (e) { fail(file, `is not valid JSON: ${e.message}`); }
}

/* 3. The catalogue loads and every entry is complete */
const CATEGORIES = ['Initiation', 'Update', 'Sector', 'Macro'];
const RATINGS = ['BUY', 'HOLD', 'SELL'];
let reports = [];
try {
  const sandbox = { window: {} };
  runInNewContext(read('reports/reports.js'), sandbox, { filename: 'reports/reports.js', timeout: 1000 });
  reports = sandbox.window.LONGHAND_REPORTS;
  if (!Array.isArray(reports)) throw new Error('it does not set window.LONGHAND_REPORTS to a list');
} catch (e) {
  fail('reports/reports.js', `could not be loaded: ${e.message}`);
  reports = [];
}

const ids = new Set();
// The same address site.js gives a report
const reportUrl = (r) => (r.page ? r.page : `report.html?id=${encodeURIComponent(r.id)}`);
for (const r of reports) {
  const where = `entry "${r.id || r.title || '?'}"`;
  const bad = (m) => fail('reports/reports.js', `${where}: ${m}`);
  if (!r.id) bad('has no id');
  else if (ids.has(r.id)) bad('uses an id that is already taken');
  else ids.add(r.id);
  if (!String(r.title || '').trim()) bad('has no title');
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(r.date || ''));
  const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (!m || d.getUTCMonth() !== +m[2] - 1) bad(`has an invalid date "${r.date}" (use YYYY-MM-DD)`);
  // The site reads these without regard to case, as site.js does
  const same = (list, v) => list.some((x) => x.toLowerCase() === String(v ?? '').trim().toLowerCase());
  if (!same(CATEGORIES, r.category)) bad(`has category "${r.category}"; use one of ${CATEGORIES.join(', ')}`);
  if (r.rating != null && r.rating !== '' && !same(RATINGS, r.rating)) bad(`has rating "${r.rating}"; use ${RATINGS.join(', ')} or null`);
  for (const k of ['price', 'targetPrice', 'upside', 'pages', 'fileSize']) {
    if (r[k] != null && typeof r[k] !== 'number') bad(`has a ${k} that is not a number`);
  }
  if (r.page) {
    const weekly = /^ihsg-weekly\.html\?week=(\d{4}-\d{2}-\d{2})$/.exec(r.page);
    const pageFile = weekly ? 'ihsg-weekly.html' : r.page;
    if (!weekly && !/^[\w./-]+\.html$/.test(r.page)) bad(`has page "${r.page}", which is not an .html file in the site`);
    else if (!existsExactly(pageFile)) bad(`points to page "${pageFile}", which is not a file in the site (check upper and lower case)`);
    if (weekly) {
      const dataFile = `weekly/${weekly[1]}.json`;
      if (!existsExactly(dataFile)) bad(`points to weekly data "${dataFile}", which is not a file in the site`);
      else {
        try {
          const data = JSON.parse(read(dataFile));
          const validDate = value => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
            const parsed = new Date(`${value}T00:00:00Z`);
            return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
          };
          const arrays = data.observations || {};
          const sources = data.sources || {};
          const sections = data.sections || [];
          const blocks = Array.isArray(sections) ? sections.flatMap(section => section.blocks || []) : [];
          const types = new Set(blocks.map(block => block.type));
          const numeric = (rows, field, minimum) => Array.isArray(rows) && rows.length >= minimum && rows.every(row => Number.isFinite(row[field]));
          const weeklyBad = message => bad(`has invalid weekly data in "${dataFile}": ${message}`);
          if (data.schemaVersion !== 1) weeklyBad('schemaVersion must be 1');
          if (!validDate(data.weekEnding)) weeklyBad(`weekEnding "${data.weekEnding}" is not a valid date`);
          else if (data.weekEnding !== weekly[1]) weeklyBad(`weekEnding "${data.weekEnding}" does not match the URL week "${weekly[1]}"`);
          if (!validDate(data.published)) weeklyBad(`published "${data.published}" is not a valid date`);
          else if (data.published !== r.date) weeklyBad(`published date "${data.published}" does not match the catalogue date "${r.date}"`);
          if (data.title !== r.title) weeklyBad(`title "${data.title || ''}" does not match the catalogue title "${r.title}"`);
          if (!data.period) weeklyBad('period is missing');
          if (!data.deck) weeklyBad('deck is missing');
          if (data.canonical != null) {
            if (!/^[\w./-]+\.html$/.test(data.canonical) || data.canonical.split('/').includes('..')) weeklyBad(`canonical address "${data.canonical}" is invalid`);
            else if (!existsExactly(data.canonical)) weeklyBad(`canonical page "${data.canonical}" does not exist`);
          }
          if (!Array.isArray(data.stats) || data.stats.length !== 4) weeklyBad('exactly four summary statistics are required');
          else if (data.stats.some(s => !s.label || !s.value || !s.note)) weeklyBad('a summary statistic is missing its label, value or note');
          if (!Object.keys(sources).length) weeklyBad('the source registry is empty');
          else if (Object.values(sources).some(s => !s.label || !/^https:\/\//.test(s.url))) weeklyBad('every source needs a label and an https URL');
          if (!Array.isArray(sections) || !sections.length) weeklyBad('sections are missing');
          else if (sections.some(s => !s.id || !s.title || !Array.isArray(s.blocks))) weeklyBad('a section is missing its id, title or blocks list');
          // An edition style other than the built-in crayon look must ship its own stylesheet and script,
          // and may add its own block types.
          const monthlyBlocks = ['unitScrolly', 'marketScrolly', 'marketBoard', 'explorer', 'monthCloses', 'monthFlows', 'monthBars', 'sectorCards', 'bigFigure', 'pointBridge'];
          // A style that builds on another ("uses") gets that style's blocks too, and needs its files.
          const styleUses = { tape: ['monthly'], barometer: ['measures', 'tape', 'monthly'], timetable: ['measures', 'tape', 'monthly'] };
          const tapeBlocks = [...monthlyBlocks, 'dayTape', 'marketTape', 'checkStamp', 'callBoard'], measureBlocks = ['pairBars', 'weekBand', 'lessons'];
          const styleBlocks = { monthly: monthlyBlocks, tape: tapeBlocks, barometer: [...tapeBlocks, ...measureBlocks, 'frontStrip'], timetable: [...tapeBlocks, ...measureBlocks, 'roundTrip', 'handovers'] };
          for (const dep of styleUses[data.style] || []) for (const asset of [`assets/css/weekly-styles/${dep}.css`, `assets/js/weekly-styles/${dep}.js`]) if (!existsExactly(asset)) weeklyBad(`style "${data.style}" uses ${dep} and needs ${asset}`);
          blocks.filter(b => b.type === 'dayTape').forEach(b => { const r = arrays[b.rows || 'days']; if (!Array.isArray(r) || !r.length || r.some(d => !['close', 'changePct', 'high', 'low', 'netBn', 'valueTn', 'jisdor'].every(k => Number.isFinite(d[k])) || d.low > d.close || d.close > d.high)) weeklyBad('day tickets need numeric close, change, range, foreign net, value and JISDOR'); });
          blocks.filter(b => b.type === 'marketTape').forEach(b => { const r = arrays[b.rows], h = b.head || {}; if (!h.key || !h.change || !h.label || !Array.isArray(r) || !r.length || r.some(d => !d.date || !d.label || !d.weekday || !Number.isFinite(d[h.key]) || !Number.isFinite(d[h.change])) || (b.fields || []).some(f => !f.key || !f.label)) weeklyBad('market tickets need a headline index with a numeric close and change for every day, and labelled fields'); });
          blocks.filter(b => b.type === 'checkStamp').forEach(b => { if (!b.previous || !b.verdict || !Array.isArray(b.signposts) || b.signposts.some(s => !['met', 'missed', 'partly'].includes(s.status))) weeklyBad('a call check needs the previous call, a verdict and signposts marked met, missed or partly'); });
          blocks.filter(b => b.type === 'callBoard').forEach(b => { if (!b.call || !b.confidence || !Array.isArray(b.signals) || b.signals.some(s => !['up', 'down', 'flat'].includes(s.tone))) weeklyBad('a call board needs a call, a confidence and signals marked up, down or flat'); });
          blocks.filter(b => b.type === 'pairBars').forEach(b => { const r = arrays[b.rows]; if (!Array.isArray(r) || !r.length || !b.first?.key || !b.second?.key || r.some(x => !x.name || !Number.isFinite(x[b.first.key]) || !Number.isFinite(x[b.second.key]))) weeklyBad('paired bars need named rows with two numeric readings'); });
          blocks.filter(b => b.type === 'weekBand').forEach(b => { const w = arrays[b.rows || 'weekMoves']; if (!w || !['p10', 'p90', 'current'].every(k => Number.isFinite(w[k])) || !Array.isArray(w.moves) || w.moves.at(-1)?.week !== data.weekEnding || w.moves.some(m => !m.label || !Number.isFinite(m.pct))) weeklyBad('the weekly band needs its percentiles and every weekly move up to this week'); });
          blocks.filter(b => b.type === 'lessons').forEach(b => { if (!Array.isArray(b.items) || !b.items.length || b.items.some(i => !i.name || !i.read || !i.was || !i.now)) weeklyBad('each lesson needs a name, what was read, what it was and the figure used now'); });
          blocks.filter(b => b.type === 'frontStrip').forEach(b => { const r = arrays[b.rows]; if (!Array.isArray(r) || r.length < 2 || r.some(x => !x.place || !x.index || !x.when || !Number.isFinite(x.pct))) weeklyBad('the front needs a place, an index, a session and a change for each market'); });
          blocks.filter(b => b.type === 'roundTrip').forEach(b => { const t = arrays[b.rows]; if (!t || !Array.isArray(t.labels) || !Array.isArray(t.series) || !t.series.length || t.series.some(s => !s.name || s.pct?.length !== t.labels.length || !s.pct.every(Number.isFinite))) weeklyBad('the round trip needs one numeric reading per day for each index'); });
          blocks.filter(b => b.type === 'handovers').forEach(b => { const r = arrays[b.rows]; if (!Array.isArray(r) || !r.length || r.some(x => !x.ticker || !x.day || !x.seller || !x.buyer || !x.tag || !Number.isFinite(x.sharePct) || !Number.isFinite(x.valueBn))) weeklyBad('each handover needs a stock, day, seller, buyer, share and value'); });
          blocks.filter(b => b.type === 'monthBars').forEach(b => { if (!/^[a-zA-Z]+$/.test(String(b.rows)) || !Array.isArray(arrays[b.rows]) || !arrays[b.rows].length) weeklyBad(`month bars need observations ${b.rows}`); });
          blocks.filter(b => b.type === 'sectorCards').forEach(b => { const s = arrays[b.rows]; if (!Array.isArray(s) || !s.length || s.some(x => !x.name || !Number.isFinite(x.pct) || !Array.isArray(x.top) || !x.top.length || x.top.some(n => !n.ticker || !Number.isFinite(n.pct)))) weeklyBad(`sector cards need observations ${b.rows} with names`); });
          blocks.filter(b => b.type === 'pointBridge').forEach(b => { const g = (data.observations || {})[b.rows || 'bridge']; if (!g || !Number.isFinite(g.start?.value) || !Number.isFinite(g.end?.value) || !Array.isArray(g.steps) || g.steps.length < 2 || g.steps.some(s => !s.name || !Number.isFinite(s.v)) || Math.abs(g.start.value + g.steps.reduce((a, s) => a + s.v, 0) - g.end.value) > 0.01) weeklyBad('a point bridge needs a start, steps and an end that add up'); });
          blocks.filter(b => b.type === 'monthCloses').forEach(b => { if (!numeric(arrays[b.rows || 'closes'], 'close', 5)) weeklyBad('the month closes chart needs at least five numeric closes'); });
          blocks.filter(b => b.type === 'monthBars').forEach(b => { if (Array.isArray(arrays[b.rows]) && !arrays[b.rows].every(r => Number.isFinite(r[b.value]))) weeklyBad(`month bars need numeric ${b.value} in ${b.rows}`); });
          if (types.has('monthFlows') && !numeric(arrays.foreignFlow, 'netBn', 5)) weeklyBad('the month flows chart needs at least five numeric daily nets');
          if (data.style != null && data.style !== 'crayon') {
            if (!/^[a-z][a-z0-9-]*$/.test(String(data.style))) weeklyBad(`style "${data.style}" is not a valid style name`);
            else for (const asset of [`assets/css/weekly-styles/${data.style}.css`, `assets/js/weekly-styles/${data.style}.js`]) if (!existsExactly(asset)) weeklyBad(`style "${data.style}" needs ${asset}`);
          }
          blocks.filter(b => b.type === 'unitScrolly').forEach(b => {
            const u = arrays[b.units || 'units'];
            if (!u || !Array.isArray(u.rows) || u.rows.length < 10 || u.rows.some(row => typeof row[0] !== 'string' || !Number.isFinite(row[1]))) weeklyBad('the stock squares need rows of ticker and numeric points');
          });
          if (types.has('marketScrolly') || types.has('marketBoard')) {
            const m = arrays.markets;
            if (!Array.isArray(m) || m.length < 2 || m.some(k => !k.id || !k.name || !Number.isFinite(k.monthPct) || !Array.isArray(k.rebased) || k.rebased.length !== m[0].rebased.length || k.rebased.some(p => !p.label || !Number.isFinite(p.value)))) weeklyBad('market observations need a name, a month change and rebased readings of equal length');
            else m.forEach(k => { const implied = (k.rebased.at(-1).value / k.rebased[0].value - 1) * 100; if (Math.abs(implied - k.monthPct) > 0.011) weeklyBad(`market ${k.id} month change ${k.monthPct} does not match its rebased readings`); });
          }
          if (types.has('explorer')) {
            const ex = blocks.filter(b => b.type === 'explorer');
            if (ex.some(b => !Array.isArray(b.controls) || !Array.isArray(b.paths) || !b.paths.length || b.paths.some(p => b.controls.some(c => !c.options.includes(p.needs?.[c.id]))))) weeklyBad('every explorer path must name one listed option for each control');
          }
          const allowedBlocks = ['paragraph', 'heading', 'callout', 'closes', 'flows', 'sectors', 'stocks', 'fxLab', 'table', 'riskChart', 'exitLab', 'sankey', ...(styleBlocks[data.style] || [])];
          const unknownBlock = blocks.find(block => !allowedBlocks.includes(block.type));
          if (unknownBlock) weeklyBad(`unknown block type "${unknownBlock.type}"`);
          const unknownSource = blocks.flatMap(block => Array.isArray(block.sources) ? block.sources : []).find(key => !sources[key]);
          if (unknownSource) weeklyBad(`block refers to unknown source key "${unknownSource}"`);
          if (blocks.some(block => block.sources && !Array.isArray(block.sources))) weeklyBad('a block sources field is not a list');
          if ((types.has('closes') || types.has('fxLab')) && !numeric(arrays.closes, 'close', 2)) weeklyBad('closing observations need at least two numeric close values');
          if (types.has('flows') && !numeric(arrays.foreignFlow, 'netBn', 1)) weeklyBad('foreign-flow observations need numeric netBn values');
          const barSets = (data.sections || []).flatMap(s => (s.blocks || []).filter(b => b.type === 'sectors').map(b => b.rows || 'sectors'));
          barSets.forEach(key => { if (!/^[a-zA-Z]+$/.test(key) || !numeric(arrays[key], 'weekly', 1)) weeklyBad(`bar observations ${key} need numeric weekly values`); });
          if (types.has('stocks') && !numeric(arrays.stocks, 'points', 1)) weeklyBad('stock observations need numeric points values');
          if (types.has('fxLab') && !numeric(arrays.jisdor, 'rate', 2)) weeklyBad('the FX lab needs at least two numeric JISDOR rates');
          if (types.has('sankey')) {
            const k = data.observations && data.observations.sankey;
            const ok = k && Array.isArray(k.nodes) && Array.isArray(k.links) && k.links.every(l => Number.isFinite(l.value) && l.value > 0);
            if (!ok) weeklyBad('sankey observations need nodes and links with positive values');
            else {
              const into = {}, out = {};
              k.links.forEach(l => { out[l.source] = (out[l.source] || 0) + l.value; into[l.target] = (into[l.target] || 0) + l.value; });
              const unbalanced = k.nodes.filter(n => n.col === 1 && Math.abs((into[n.id] || 0) - (out[n.id] || 0)) >= 0.06);
              if (unbalanced.length) weeklyBad('sankey flows do not balance at "' + unbalanced[0].label + '"');
            }
          }
          if (types.has('riskChart') || types.has('exitLab')) {
            const p = data.riskParameters || {};
            if (!['index', 'multiple', 'fx', 'weightPct', 'preShockAdtvTn'].every(k => Number.isFinite(p[k]) && p[k] > 0)) weeklyBad('risk model inputs must be positive finite numbers');
            if (blocks.some(b => b.type === 'riskChart' && !['limits', 'valuation'].includes(b.kind))) weeklyBad('unknown risk chart kind');
          }
        } catch (e) { bad(`weekly data "${dataFile}" is not valid JSON: ${e.message}`); }
      }
    }
  } else if (r.contentUrl) {
    if (!/^(?!\/)(?!.*\.\.)[\w./-]+\.json$/.test(r.contentUrl) || !existsExactly(r.contentUrl)) bad('contentUrl must identify an existing local JSON file');
    else {
      try {
        const scope = { window: {} };
        runInNewContext(read('assets/js/structured-report.js'), scope, { timeout: 1000 });
        const errors = scope.window.LonghandStructured.validate(JSON.parse(read(r.contentUrl)), r.id);
        errors.forEach((message) => bad(`structured report: ${message}`));
      } catch (e) { bad(`structured report could not be validated: ${e.message}`); }
    }
    if (r.pdfUrl && !/^[a-z]+:/i.test(r.pdfUrl) && !existsExactly(r.pdfUrl)) bad('optional PDF does not exist');
  } else if (!r.pdfUrl) {
    bad('has neither pdfUrl, page nor contentUrl');
  } else if (!/^[a-z]+:/i.test(r.pdfUrl) && !existsExactly(r.pdfUrl)) {
    bad(`points to "${r.pdfUrl}", which is not a file in the site (check upper and lower case)`);
  }
}

/* 4. The sitemap lists every report, and only pages that exist */
const sitemap = existsSync(join(root, 'sitemap.xml')) ? read('sitemap.xml') : '';
if (!sitemap) fail('sitemap.xml', 'is missing');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1].trim());
const inSitemap = new Set();
for (const loc of locs) {
  if (!loc.startsWith(site)) { fail('sitemap.xml', `lists ${loc}, which is not on ${site}`); continue; }
  const path = loc.slice(site.length).replace(/&amp;/g, '&');
  inSitemap.add(path);
  const id = /^report\.html\?id=(.+)$/.exec(path);
  if (id) { if (!ids.has(decodeURIComponent(id[1]))) fail('sitemap.xml', `lists report "${id[1]}", which is not in the catalogue`); }
  else if (path && !existsExactly(path.split(/[?#]/)[0])) fail('sitemap.xml', `lists ${path}, which does not exist`);
}
for (const r of reports) {
  if (r.id && !inSitemap.has(reportUrl(r))) fail('sitemap.xml', `is missing the report "${r.id}" (${site}${reportUrl(r)})`);
}

/* The Library's no-JavaScript list names every published report */
const noscript = (read('library.html').match(/<noscript><div class="discovery-noscript">([\s\S]*?)<\/noscript>/) || [])[1] || '';
for (const r of reports) {
  const title = (r.title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  if (r.id && !r.draft && !noscript.includes(`>${title}</a>`)) fail('library.html', `the no-JavaScript list is missing "${r.title}"`);
}

/* 5. Links and files named in the pages exist */
const SKIP = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;   // other sites, mailto:, data: and the like
const pages = tracked.filter((f) => f.endsWith('.html'));

/* The ids each page has: those in its markup, and, by prefix, those its own
   scripts write in as it opens, such as id="src-${...}" */
const anchorsOf = new Map(pages.map((file) => {
  const html = read(file);
  const own = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]));
  const prefixes = [...html.matchAll(/<script[^>]*\ssrc="([^"?#]+)/g)]
    .map((x) => x[1].replace(/^\//, ''))
    .filter((p) => !SKIP.test(p) && existsExactly(p))
    .flatMap((p) => [...read(p).matchAll(/id="([\w-]+)\$\{/g)].map((x) => x[1]));
  return [file, (id) => own.has(id) || prefixes.some((prefix) => id.startsWith(prefix))];
}));

for (const file of pages) {
  for (const [, attr, value] of read(file).matchAll(/\s(href|src)="([^"]*)"/g)) {
    if (!value || SKIP.test(value) || /[$'{}]/.test(value)) continue;   // outside links, and addresses built by scripts
    const [address, fragment = ''] = value.split('#');
    const [path, query = ''] = address.split('?');
    let target = !path ? file
      : path.startsWith('/') ? path.slice(1)
      : relative(root, join(root, dirname(file), path)).split(sep).join('/');
    if (target && path.endsWith('/')) target += '/index.html';   // a folder opens its index.html, if it has one
    if (!target) continue;   // the front page, "/"
    if (!existsExactly(target)) { fail(file, `${attr}="${value}" leads to ${target}, which does not exist as a file (check upper and lower case)`); continue; }
    const id = target === 'report.html' && /(?:^|&)id=([^&]+)/.exec(query);
    if (id && !ids.has(decodeURIComponent(id[1]))) fail(file, `links to report "${id[1]}", which is not in the catalogue`);
    const hasId = anchorsOf.get(target);
    if (fragment && hasId && !hasId(decodeURIComponent(fragment))) fail(file, `links to ${value}, but ${target} has no element with id "${fragment}"`);
  }
}

/* Report */
if (problems.length) {
  const inActions = !!process.env.GITHUB_ACTIONS;
  for (const p of problems) {
    console.log(inActions ? `::error file=${p.file}::${p.message}` : `${p.file}: ${p.message}`);
  }
  console.log(`\n${problems.length} ${problems.length === 1 ? 'problem' : 'problems'} found.`);
  process.exit(1);
}
console.log(`All checks passed: ${tracked.filter((f) => /\.(m?js)$/.test(f)).length} scripts, ${tracked.filter((f) => f.endsWith('.json')).length} JSON files, ${reports.length} catalogue entries, ${locs.length} sitemap pages and the links in ${pages.length} pages.`);
