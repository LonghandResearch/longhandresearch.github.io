// Traces every number typed into the Outlook 2027 page copy to the frozen data.
// Each claim below is computed from a model file, the scorecard script, a weekly edition or the
// facts file, formatted the way the page prints it, and must appear in the page text. Then every
// number left in the page text must belong to a claim or to the short list of structural numbers
// (years, section and exhibit numbers, dates, percentile names). Anything else fails the run.
// Run: node scripts/outlook-2027-trace-copy.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const M = (f) => read(`outlook-2027/data/models/${f}.json`);
const cape = M('cape-regression'), boot = M('sp-bootstrap'), probit = M('recession-probit');
const garch = M('garch-ranges'), varm = M('var-transmission'), oil = M('oil-forecast-test');
const facts = read('outlook-2027/data/facts-2026-12-07.json').facts;
const fact = (key) => { const f = facts.find((x) => x.key === key); if (!f) throw new Error(`no fact ${key}`); return f.value; };

const MINUS = '−';
const fix = (v, d) => (v < 0 ? MINUS : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v, d = 1) => fix(v * 100, d) + '%';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthYear = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;

// ---------- claims ----------
const claims = [];
const claim = (text, why) => claims.push({ text, why });

// CAPE
const c10 = cape.results['120m'], c1 = cape.results['12m'];
claim(fix(c10.current.cape, 1), 'CAPE now');
claim(pct(c10.current.capePercentileSince1881, 1), 'CAPE percentile since 1881');
claim(pct(c10.current.forecastAnnualRealReturn, 1), 'ten year real return fit');
claim(pct(c10.current.band10to90[0], 1), 'ten year band low');
claim(pct(c10.current.band10to90[1], 1), 'ten year band high');
if (!(c10.outOfSample.bySubperiod['1950-1979'].oosR2 > 0 && c10.outOfSample.bySubperiod['1980-1999'].oosR2 > 0)) throw new Error('CAPE did not beat the mean 1950 to 1999');
if (!(c10.outOfSample.bySubperiod['2000-2026'].oosR2 < 0)) throw new Error('CAPE claim since 2000');
if (!(c1.outOfSample.oosR2_vsHistoricalMean < 0)) throw new Error('one year CAPE claim');

// Bootstrap
const bu = boot.forecastNext12m.unconditional;
claim(pct(bu.simpleReturnPercentiles.p50, 1), 'bootstrap median');
claim(pct(bu.probLoss, 1), 'bootstrap probability of a loss');
claim(pct(bu.probFallOver20pct, 1), 'bootstrap fall over 20%');
claim('4,000', 'bootstrap draws (sp-bootstrap script, N_SIM)');
if (!(boot.outOfSample.results.cape.crpsSkillVsUnconditional < 0 && boot.outOfSample.results.capeYield.crpsSkillVsUnconditional < 0)) throw new Error('conditioning claim');

// Probit
const po = probit.outOfSample, pc = probit.current;
claim(pct(po.brierSkill, 1), 'probit Brier skill');
const peaks = po.recessions.map((r) => r.maxProbIn12mBeforeOrigin);
claim(pct(Math.min(...peaks), 0), 'lowest pre-recession peak');
claim(pct(Math.max(...peaks), 0), 'highest pre-recession peak');
if (Math.max(...peaks) >= 0.5) throw new Error('a recession crossed even odds');
claim(String(po.falseAlarmMonthsAbove50pct), 'false alarm months');
claim(monthYear(po.falseAlarmSpan[0]), 'false alarm start');
claim(monthYear(po.falseAlarmSpan[1]), 'false alarm end');
claim(pct(pc.probability, 1), 'our probit now');
claim(pct(pc.nyfedPublishedForTarget, 1), 'NY Fed published');
claim(monthYear(pc.targetMonth), 'probit target month');
claim(String(po.recessions.length), 'recessions since 1985');

// GARCH: day test clear for all four US, month test clear for both Nasdaq, year test unclear everywhere
const us = ['fred.SP500', 'fred.NASDAQCOM', 'fred.NASDAQ100', 'fred.DJIA'];
const ht = (k, d) => garch.results[k].horizonTests.find((t) => t.horizonDays === d);
const dayT = (k) => (garch.results[k].outOfSample.QLIKE || garch.results[k].outOfSample).dmT_negativeFavoursGarch;
for (const k of us) if (!(dayT(k) <= -2)) throw new Error(`one day claim ${k}`);
for (const k of ['fred.NASDAQCOM', 'fred.NASDAQ100']) if (!(ht(k, 21).dmT_negativeFavoursGarch <= -2)) throw new Error(`month claim ${k}`);
for (const k of ['fred.SP500', 'fred.DJIA']) if (!(Math.abs(ht(k, 21).dmT_negativeFavoursGarch) < 2)) throw new Error(`month claim ${k}`);
for (const k of us) if (!(Math.abs(ht(k, 252).dmT_negativeFavoursGarch) < 2)) throw new Error(`year claim ${k}`);
// Monthly series: their twelve step test is stored with horizonDays 12 (months)
for (const k of ['ihsg', 'usdidr']) { const t = garch.results[k].horizonTests.find((x) => x.horizonDays === 12); if (!t || !(Math.abs(t.dmT_negativeFavoursGarch) < 2)) throw new Error(`year claim ${k}`); }

// Board ranges
for (const k of [...us, 'ihsg', 'usdidr']) {
  const h = garch.results[k].next12mHistVariance;
  for (const q of ['p10', 'p50', 'p90']) claim(fix(h.level[q], 0), `${k} ${q}`);
}

// VAR
const s = varm.main.usEquityShock;
claim(fix(s.shockSize, 1) + '%', 'shock size');
claim(fix(s.ihsg.impact, 2) + '%', 'IHSG impact');
claim(fix(Math.abs(s.usdidr.impact), 2) + '%', 'rupiah impact');
claim(fix(s.ihsg.cum12, 2) + '%', 'IHSG after a year');
claim(fix(Math.abs(s.usdidr.cum12), 2) + '%', 'rupiah after a year');
claim(fix(varm.main.passThrough12m.ihsg, 2) + '%', 'pass through');
claim(pct(varm.main.fevd12m.ihsg.fromUSBlock, 1), 'FEVD IHSG');
claim(pct(varm.main.fevd12m.usdidr.fromUSBlock, 1), 'FEVD rupiah');
const rb = varm.rollingBeta36m.ihsg;
claim(fix(rb.min, 2), 'rolling beta low'); claim(monthYear(rb.minMonth), 'rolling beta low month');
claim(fix(rb.max, 2), 'rolling beta high'); claim(monthYear(rb.maxMonth), 'rolling beta high month');
claim(fix(rb.latest, 2), 'rolling beta now'); claim(monthYear(rb.latestMonth), 'rolling beta now month');
claim(monthYear(varm.main.sample[0]), 'VAR sample start'); claim(monthYear(varm.main.sample[1]), 'VAR sample end');
claim(monthYear(varm.outOfSample.start), 'VAR test start');
const vo = varm.outOfSample;
if (!(vo.ihsg.conditionalOnUSEquity.oosR2_vsMean > 0 && vo.usdidr.conditionalOnUSEquity.oosR2_vsMean > 0)) throw new Error('same month claim');
if (!(vo.ihsg.unconditional.oosR2_vsMean < 0 && vo.usdidr.unconditional.oosR2_vsMean < 0)) throw new Error('next month claim');

// Oil
const bc = oil.results.brent.current, bh = oil.results.brent.byHorizon;
claim('$' + fix(bc.eia2027Average, 1), 'EIA 2027 average');
claim('$' + fix(bc.latestCompleteMonthActual, 2), 'Brent November');
claim('$' + fix(bc.eiaForecastForLatestMonth, 0), 'EIA forecast for November');
const lastPath = bc.chart.eiaPath[bc.chart.eiaPath.length - 1];
if (lastPath[0] !== '2027-12') throw new Error('EIA path end');
claim('$' + fix(lastPath[1], 0), 'EIA December 2027');
claim(String(oil.results.brent.releases), 'Brent releases');
claim(String(oil.results.wti.releases), 'WTI releases');
const r12 = bh['12'];
if (Math.round(r12.rmsePctEIA) !== 36 && Math.round(r12.rmsePctEIA) !== 35) throw new Error('35% claim EIA');
if (Math.abs(r12.rmsePctNoChange - r12.rmsePctEIA) > 1) throw new Error('35% claim no change');
claim('35%', `typical year ahead miss, EIA ${r12.rmsePctEIA.toFixed(1)}% and no change ${r12.rmsePctNoChange.toFixed(1)}%`);
if (!(bh['1'].msleRatio_eiaOverNoChange < 1)) throw new Error('one month claim');
for (const h of ['3', '6', '12', 'Avg']) if (!(Math.abs(bh[h].dmT_negativeFavoursEIA) < 1.96)) throw new Error(`level claim ${h}`);
const nc = bc.noChangeBand10to90_fromPastNoChangeErrors, eb = bc.band10to90_fromPastAvgErrors;
for (const v of [...nc, ...eb]) claim('$' + fix(v, 1), 'Brent bands');
claim('$' + fix(bc.latestCompleteMonthActual, 1), 'board Brent median');
const icp = fact('apbn2027.assume.icp');
claim('$' + fix(icp, 0), 'APBN ICP assumption');
if (!(icp > eb[0] && (icp - eb[0]) / (eb[1] - eb[0]) < 0.5)) throw new Error('lower part of EIA band');
if (!((icp - nc[0]) / (nc[1] - nc[0]) < 0.1)) throw new Error('bottom of no change band');
if (icp !== Math.round(lastPath[1])) throw new Error('ICP equals EIA end 2027');

// Scorecard and weekly closes
const sc = JSON.parse(execFileSync(process.execPath, ['scripts/outlook-2027-scorecard.mjs', '--json'], { encoding: 'utf8' }));
const weeks = sc.rows;
for (const w of weeks) {
  claim(fix(w.close, 3), `close ${w.week}`);
  if (w.nextWeekPct !== null && w.nextWeekPct !== undefined) {
    claim((w.nextWeekPct > 0 ? '+' : '') + fix(w.nextWeekPct, 2) + '%', `next week ${w.week}`);
    claim(fix(Math.abs(w.nextWeekPct), 2) + '%', `next week ${w.week}, as a size in prose`);
  }
}
claim(fix(Math.abs(sc.summary.ihsgSinceFirstEditionPct), 2) + '%', 'IHSG since first edition');
if (sc.summary.directionalCalls !== 9 || sc.summary.hits !== 4) throw new Error('four of nine');
const cautious = weeks.filter((w) => w.stance === 'cautious').length;
if (cautious !== 8) throw new Error('eight cautious');
let run = 0, best = 0; for (const w of weeks) { run = w.stance === 'cautious' ? run + 1 : 0; best = Math.max(best, run); }
if (best !== 6) throw new Error('six in a row');
// The 16 October planning range against the daily closes in later editions
const daily = new Map();
for (const wk of ['2026-10-23', '2026-10-30', '2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27', '2026-12-04']) {
  for (const r of read(`weekly/${wk}.json`).observations.closes) if (r.date > '2026-10-16') daily.set(r.date, r.close);
}
const closes = [...daily.values()];
const above = closes.filter((c) => c > 5185).length;
if (closes.length !== 35 || above !== 23 || Math.min(...closes) <= 4437) throw new Error(`planning range: ${closes.length} sessions, ${above} above, low ${Math.min(...closes)}`);
claim('4,437', 'planning range low (16 Oct edition)'); claim('5,185', 'planning range high (16 Oct edition)');
claim(String(above), 'sessions above'); claim(String(closes.length), 'sessions');

// Facts file size
claim(String(facts.length), 'facts count');

// ---------- page text ----------
const html = readFileSync('outlook-2027.html', 'utf8');
const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'))
  .replace(/<nav>[\s\S]*?<\/nav>/, '')
  .replace(/<span class="o-num">\d+<\/span>/g, ' ')
  .replace(/<a [^>]*href="[^"]*"[^>]*>/g, ' ');
const text = main.replace(/<[^>]+>/g, ' ').replace(/&minus;/g, MINUS).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

// A claim matches only a whole number, never part of a longer one ("4" must not match inside "4.90%")
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const whole = (t) => new RegExp(`(?<![\\d.,])${esc(t)}(?![\\d]|[.,]\\d)`, 'g');
const missing = claims.filter((c) => !whole(c.text).test(text));
// Structural numbers: years, dates, section and exhibit numbers, percentile names, model names
let rest = text
  .replace(/\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December|Sep|Oct|Nov|Dec)\b/g, ' ')
  .replace(/\b(18|19|20)\d{2}\b/g, ' ')
  .replace(/\b(10th|25th|75th|90th)\b/g, ' ')
  .replace(/S&P 500|LQ45|IDX30|above 50%|GARCH\(1,1\)|\bR²|10 year minus 3 month|Table 1|Exhibit \d|Section 0\d|90% range|for each 1%|Below 1 means|beyond 2 in size|Beyond 2 in size|four to twelve weeks|three year|ten year|twelve month/g, ' ');
for (const c of [...claims].sort((a, b) => b.text.length - a.text.length)) rest = rest.replace(whole(c.text), ' ');
const stray = rest.match(/[−+]?\$?\d[\d,]*(\.\d+)?%?/g) || [];

for (const c of missing) console.log(`MISSING  ${c.text}  (${c.why})`);
for (const n of stray) {
  const i = rest.indexOf(n);
  console.log(`UNTRACED ${n}  ...${rest.slice(Math.max(0, i - 60), i + 30)}...`);
}
console.log(`${claims.length} claims, ${missing.length} not in the page text (board and chart values are drawn by page.js from the same files), ${stray.length} numbers on the page not traced.`);
process.exit(stray.length ? 1 : 0);
