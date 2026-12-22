// Traces every number typed into the Outlook 2027 page copy to the frozen data.
// Each claim below is computed from a model file, the scorecard script, a weekly edition or the
// facts file, formatted the way the page prints it, and must appear in the page text. Then every
// number left in the page text must belong to a claim or to the short list of structural numbers
// (years, section and exhibit numbers, dates, percentile names). Anything else fails the run.
// Run: node scripts/outlook-2027-trace-copy.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const html0 = readFileSync('outlook-2027.html', 'utf8');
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
// Peaks dated by the month the reading was made, in the 12 months before each recession began
const peaks = po.highestReadingIn12mBeforeRecession.map((r) => r.probability);
claim(pct(Math.min(...peaks), 0), 'lowest reading before a recession');
claim(pct(Math.max(...peaks), 0), 'highest reading before a recession');
if (Math.max(...peaks) >= 0.5) throw new Error('a recession crossed even odds');
if (po.recessions.some((r) => r.maxProbIn12mBeforeOrigin >= 0.5)) throw new Error('a recession crossed even odds by target month');
claim(fix(po.brierLossGapDmT, 2), 'probit Diebold-Mariano t on the Brier gap');
if (Math.abs(po.brierLossGapDmT) >= 1.96) throw new Error('"too little to tell from chance" no longer holds for the yield curve');
claim(pct(po.baseRateAtLastOrigin, 1), 'probit base rate at the last origin');
if (!(pc.probability < po.baseRateAtLastOrigin)) throw new Error('"below the base rate" no longer holds');
claim(String(po.falseAlarmMonthsAbove50pct), 'false alarm months');
claim(monthYear(po.falseAlarmSpan[0]), 'false alarm readings start');
claim(monthYear(po.falseAlarmSpan[1]), 'false alarm readings end');
claim(monthYear(po.falseAlarmTargetSpan[0]), 'false alarm target start');
claim(monthYear(po.falseAlarmTargetSpan[1]), 'false alarm target end');
{
  const [a, b] = po.falseAlarmTargetSpan.map((ym) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)));
  claim(`17 of the ${b - a + 1} months`, 'false alarm months within the target span');
  if (po.falseAlarmMonthsAbove50pct !== 17) throw new Error('17 false alarm months changed');
}
const hi = po.highest;
if (hi.readingMonth !== '2023-05' || hi.targetMonth !== '2024-05') throw new Error('loudest reading moved');
claim(pct(hi.probability, 0), 'loudest reading');
claim(monthYear(pc.spreadMonth), 'probit reading month');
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
claim(fix(varm.main.passThrough12m.ihsg, 2), 'pass through, key figure');
claim(fix(varm.sp500Robustness.passThrough12m.ihsg, 2) + '%', 'pass through on the S&P 500');
if (varm.sp500Robustness.sample[0] !== '2017-01') throw new Error('S&P 500 VAR sample start');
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
// The EIA's own 2027 average, as printed in Table 2 of the December outlook. The simple mean of its
// twelve monthly forecasts is $85.17, which the copy does not use.
{ const t2 = read('outlook-2027/data/eia-steo-2026-12-table2.json');
  if (t2.release !== 'December 2026' || t2.rows.brent['2027'] !== bc.eia2027Average || !/^Table 2 of the December 2026 outlook/.test(bc.eia2027AverageSource)) throw new Error('EIA 2027 average is not the Table 2 figure');
  claim('$' + fix(bc.eia2027Average, 2), 'EIA 2027 average, Table 2 of the December outlook'); }
claim('$' + fix(bc.latestCompleteMonthActual, 2), 'Brent November');
claim('$' + fix(bc.eiaForecastForLatestMonth, 0), 'EIA forecast for November');
if (bc.release !== 'December 2026' || bc.eiaForecastForLatestMonthRelease !== 'November 2026' || bc.latestCompleteMonth !== '2026-11') throw new Error('EIA releases changed (December path, November forecast of November)');
if (bc.chart.eiaPath[0][0] !== '2026-12') throw new Error('EIA path no longer starts in December 2026');
claim('$' + fix(bc.chart.eiaPath[0][1], 0) + ' for December', 'EIA December 2026 forecast, December release');
const lastPath = bc.chart.eiaPath[bc.chart.eiaPath.length - 1];
if (lastPath[0] !== '2027-12') throw new Error('EIA path end');
claim('$' + fix(lastPath[1], 0), 'EIA December 2027');
claim(String(oil.results.brent.releases), 'Brent releases');
claim(String(oil.results.wti.releases), 'WTI releases');
const r12 = bh['12'];
claim(fix(r12.rmsePctEIA / 100, 3), 'year ahead root mean square log error, EIA');
claim(fix(r12.rmsePctNoChange / 100, 3), 'year ahead root mean square log error, no change');
claim(fix((1 - r12.msleRatio_eiaOverNoChange) * 100, 1) + '%', 'EIA ahead of no change a year out');
if (!(bh['1'].msleRatio_eiaOverNoChange < 1)) throw new Error('one month claim');
if (!(Math.abs(bh['1'].msleRatio_eiaOverNoChange - 1 / 3) < 0.03)) throw new Error('"about a third of its squared error"');
if (!(Math.abs(bh['1'].dmT_negativeFavoursEIA) < 1.96)) throw new Error('one month result is now significant');
for (const h of ['3', '6']) if (!(bh[h].msleRatio_eiaOverNoChange > 1)) throw new Error(`EIA beat no change at ${h} months`);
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
// Only calls with a counted grade: 11 December was written late and 18 December is open.
if (weeks.filter((w) => w.grade === 'not counted').map((w) => w.week).join() !== '2026-12-11' || weeks.at(-1).week !== '2026-12-18' || weeks.at(-1).grade !== 'pending') throw new Error('late and open calls changed');
const counted = weeks.filter((w) => ['hit', 'miss', 'triggers only'].includes(w.grade));
const cautious = counted.filter((w) => w.stance === 'cautious').length;
if (cautious !== 8) throw new Error('eight cautious');
let run = 0, best = 0; for (const w of counted) { run = w.stance === 'cautious' ? run + 1 : 0; best = Math.max(best, run); }
if (best !== 6) throw new Error('six in a row');
// The 16 October planning range against the daily closes in later editions
const daily = new Map();
for (const wk of ['2026-10-23', '2026-10-30', '2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27', '2026-12-04', '2026-12-11', '2026-12-18']) {
  for (const r of read(`weekly/${wk}.json`).observations.closes) if (r.date > '2026-10-16') daily.set(r.date, r.close);
}
const closes = [...daily.values()];
const above = closes.filter((c) => c > 5185).length;
if (closes.length !== 45 || above !== 29 || Math.min(...closes) <= 4437) throw new Error(`planning range: ${closes.length} sessions, ${above} above, low ${Math.min(...closes)}`);
claim('4,437', 'planning range low (16 Oct edition)'); claim('5,185', 'planning range high (16 Oct edition)');
claim(String(above), 'sessions above'); claim(String(closes.length), 'sessions');
// The neutral call of 4 December against its own triggers, with the week to 11 December from IDX's
// weekly statistics and BI's JISDOR (ihsg-week-2026-12-11.json). The trigger lines are the edition's own.
{ const wk = read('outlook-2027/data/ihsg-week-2026-12-11.json'), e4 = read('weekly/2026-12-04.json');
  const sign = e4.sections[12].blocks[1].rows, negLine = sign[3][2], recLine = sign[2][2];
  const num = (s) => Number(s.match(/[\d,]+\.?\d*/)[0].replace(/,/g, ''));
  const floor = num(negLine), record = num(recLine);
  if (!/with a new JISDOR record/.test(negLine) || floor !== 5338.457 || record !== wk.jisdorRecordBefore.value) throw new Error('4 December triggers changed');
  const c = Object.fromEntries(wk.closes), j = Object.fromEntries(wk.jisdor);
  const below = wk.closes.filter((r) => r[1] < floor).map((r) => r[0]), jmax = Math.max(...wk.jisdor.filter((r) => r[0] > '2026-12-04').map((r) => r[1]));
  if (below.join() !== '2026-12-09,2026-12-10,2026-12-11' || jmax !== 18423 || j['2026-12-11'] !== jmax || jmax >= record) throw new Error('the week to 11 December no longer reads as written');
  if (wk.foreignNetBn.thisWeek >= 0 || !(wk.foreignNetBn.thisWeek / wk.foreignNetBn.lastWeek > 2)) throw new Error('foreign selling no longer more than twice the week before');
  if (fix((c['2026-12-11'] / wk.previousClose.close - 1) * 100, 2) !== fix(wk.week.changePct, 2) || c['2026-12-11'] !== wk.week.close) throw new Error('week to 11 December does not add up');
  claim(fix(wk.week.close, 3), 'IHSG close 11 December, IDX weekly statistics'); claim(fix(record, 0), 'JISDOR record before the week, 3 December');
  claim(fix(jmax, 0), 'weakest JISDOR fixing of the week, 11 December'); claim('Rp' + fix(Math.abs(wk.foreignNetBn.thisWeek), 2) + 'bn', 'foreign net selling, week to 11 December');
  const m11 = read('weekly/market-2026-12-11.json'), f11 = read('weekly/flowless-2026-12-11.json').totals.allStocksForeignNetBn, f4 = read('weekly/flowless-2026-12-04.json').totals.allStocksForeignNetBn;
  if (m11.weekly.officialNetBn.thisWeek !== wk.foreignNetBn.thisWeek || Math.abs(f11 / f4 - 2) > 0.05) throw new Error('foreign selling with and without the SOHO block no longer reads as written');
  claim('Rp' + fix(m11.negotiated.find((n) => n.ticker === 'SOHO').valueBn, 2) + 'bn', 'SOHO block, IDX ownership reports'); claim('Rp' + fix(Math.abs(f11), 2) + 'bn', 'regular-market estimate, week to 11 December');
  const thu = m11.daily.filter((d) => d.date < '2026-12-11').reduce((a, d) => a + d.officialNetBn, 0);
  if (!/net selling above Rp1tn/.test(sign[0][2]) || !(thu > -1000 && wk.foreignNetBn.thisWeek < -1000)) throw new Error('the foreign selling line was not crossed on Friday');
  claim('Rp1tn', 'foreign selling line, 4 December edition'); claim('22 December', 'date the late editions were written'); claim('18 December', 'last close in the scorecard');
  claim('11 December', 'last session of the week'); claim('9 December', 'closes below the line from this day to the end of the week'); }

// Stock ratings marked to 8 December (scorecard script, from scorecard-ratings-2026-12-08.json)
const rt = sc.ratings, rs = sc.ratingSummary;
if (rs.rated !== 7 || rs.fell !== 7 || rs.right !== 2) throw new Error('"all seven fell, two right" no longer holds');
if (rt.filter((r) => r.grade === 'right').map((r) => r.rating).join() !== 'SELL,SELL') throw new Error('the right calls are no longer the two sells');
const rf = read('outlook-2027/data/scorecard-ratings-2026-12-08.json');
const money = (r, v) => {
  const cur = rf.ratings.find((x) => x.stock === r.stock).currency;
  const d = Number.isInteger(v) ? 0 : 2;
  return cur === 'IDR' ? 'Rp' + fix(v, 0) : cur === 'KRW' ? 'KRW ' + fix(v, 0) : '$' + fix(v, d);
};
for (const r of rt) {
  claim(money(r, r.callPrice), `${r.stock} price at call`);
  claim(money(r, r.target), `${r.stock} target`);
  claim(money(r, r.markClose), `${r.stock} close 8 December`);
  claim(fix(r.changePct, 2) + '%', `${r.stock} change since call`);
  if (r.grade === 'wrong' || r.stock === 'INET') claim(fix(Math.abs(r.changePct), 2) + '%', `${r.stock} change, as a size in prose`);
  if ((r.rating === 'SELL') !== r.targetReached) throw new Error(`${r.stock}: target reached changed`);
}
const by = Object.fromEntries(rt.map((r) => [r.stock, r]));
claim(fix(Math.abs(by['005930'].totalReturnPct), 2) + '%', 'Samsung fall with its dividend');
const mem = ['MU', '000660', '005930'].map((k) => Math.abs(by[k].changePct));
if (Math.min(...mem) < 100 / 3 - 4 || Math.max(...mem) > 100 / 3 + 4) throw new Error('"roughly a third each" no longer holds');
if (Math.min(...mem) !== Math.abs(by['000660'].changePct) || Math.max(...mem) !== Math.abs(by.MU.changePct)) throw new Error('memory range ends changed');
const tsm = rf.ratings.find((x) => x.stock === 'TSM');
const firstBelow = tsm.closesSinceCall.find((c) => c[1] <= tsm.target)[0];
if (firstBelow !== '2026-11-20' || tsm.firstCloseBeyondTarget !== firstBelow) throw new Error('TSM first close below target changed');
claim('20 November', 'TSM first close below target');
const dayMon = (d) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
claim(dayMon(by.NVDA.callDate), 'NVDA call date'); claim(dayMon(by.ADRO.callDate), 'ADRO call date');
// Table 3 and its prose: how far each call got after release (scorecard-paths-2026-12-08.json)
const sp = read('outlook-2027/data/scorecard-paths-2026-12-08.json');
const dayShort = (d) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3)}`;
const rOf = (k) => rf.ratings.find((x) => x.stock === k);
const pathRows = (k) => sp.paths[k].rows;
const reach = {};
for (const k of Object.keys(sp.paths)) {
  const r = rOf(k), rel = sp.paths[k].released, sell = r.rating === 'SELL';
  const w = pathRows(k).filter((x) => x[0] > r.callDate && x[0] >= rel);
  const best = w.reduce((a, x) => (sell ? (x[2] < a[2] ? x : a) : (x[1] > a[1] ? x : a)));
  const worst = w.reduce((a, x) => (sell ? (x[1] > a[1] ? x : a) : (x[2] < a[2] ? x : a)));
  const touch = w.find((x) => (sell ? x[2] <= r.target : x[1] >= r.target));
  const rightCloses = w.filter((x) => (sell ? x[3] < r.callPrice : x[3] > r.callPrice));
  reach[k] = { r, w, sell, best, worst, touch, rightCloses };
  claim(dayShort(rel), `${k} release date`);
  claim(money(r, sell ? best[2] : best[1]), `${k} best price after release`); claim(dayShort(best[0]), `${k} best price date`);
  claim(money(r, sell ? worst[1] : worst[2]), `${k} worst price after release`); claim(dayShort(worst[0]), `${k} worst price date`);
  if (sell !== Boolean(touch)) throw new Error(`${k}: target reached after release changed`);
  if (sell) claim(dayShort(touch[0]), `${k} first trade through target`);
  else claim(fix((r.target / best[1] - 1) * 100, 2) + '%', `${k} short of target at its best`);
}
const gaps = ['ADRO', 'MU', '000660', '005930', 'NVDA'].map((k) => [k, reach[k].r.target / reach[k].best[1] - 1]).sort((a, b) => a[1] - b[1]);
if (gaps[0][0] !== 'MU') throw new Error('Micron is no longer the closest to its target');
if (reach['005930'].rightCloses.length || reach.ADRO.rightCloses.length) throw new Error('Samsung or ADRO closed above the call price');
const skUp = reach['000660'].rightCloses;
if (skUp.length !== 1 || skUp[0][0] !== '2026-10-02') throw new Error('SK hynix closes above the call changed');
claim('KRW ' + fix(skUp[0][3] - reach['000660'].r.callPrice, 0), 'SK hynix margin above the call on 2 October');
const nvUp = reach.NVDA.rightCloses, nvW = reach.NVDA.w;
if (nvUp.length !== 4 || nvUp.some((x, i) => x[0] !== nvW[i][0])) throw new Error('"first four sessions above our price" no longer holds');
const inT = reach.INET.touch;
if (!(inT[1] === 174 && inT[2] === 174 && inT[3] === 174)) throw new Error('INET did not trade at Rp174 all day');
claim('Rp174', 'INET price on 19 October');
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
claim(String(daysBetween(sp.paths.INET.released, inT[0])) + ' days', 'INET days from report to target');
claim(String(reach.INET.w.filter((x) => x[3] <= reach.INET.r.target).length) + ' days', 'INET closes at or below target');
const tsW = reach.TSM.w, tsT = reach.TSM.r.target;
const tsNear = tsW.find((x) => x[0] === '2026-11-05');
const tsMiss = tsW.filter((x) => x[0] < reach.TSM.touch[0] && x[2] - tsT < 0.25);
if (tsMiss.map((x) => x[0]).join() !== '2026-11-05,2026-11-19' || tsNear !== tsMiss[0]) throw new Error('the near misses before 20 November changed');
for (const x of tsMiss) claim('within ' + Math.round((x[2] - tsT) * 100) + ' cents', `TSM near miss on ${x[0]}`);
if (tsW.filter((x) => x[3] < tsT).length !== 5) throw new Error('"closed below it on five days" no longer holds');
const tsUp = tsW.filter((x) => x[3] > reach.TSM.r.callPrice);
if (tsUp.length !== 1 || tsUp[0][0] !== '2026-11-11') throw new Error('TSM close above the call changed');
claim(money(reach.TSM.r, tsUp[0][3]), 'TSM close on 11 November');
// Why the buys went wrong: the reports' own numbers, filings and the market (same file)
const rep = sp.reports, mw = rep.memoryWar.weights.map((v) => v / 100);
const wtd = (k) => mw[0] * rep[k].bear + mw[1] * rep[k].base + mw[2] * rep[k].bull;
if (wtd('MU') !== by.MU.target || wtd('005930') !== by['005930'].target) throw new Error('memory weighting no longer gives the targets');
if (Math.round(wtd('000660') / 1e5) * 1e5 !== by['000660'].target) throw new Error('SK hynix weighting no longer rounds to the target');
claim('$' + fix(wtd('MU'), 0), 'Micron weighted value'); claim('KRW ' + fix(wtd('005930'), 0), 'Samsung weighted value'); claim('KRW ' + fix(wtd('000660'), 0), 'SK hynix weighted value');
claim(fix(by['000660'].target / 1e6, 1) + ' million', 'SK hynix target as the report rounded it');
claim(rep.memoryWar.weights.map((v) => v + '%').join(', ').replace(/, (?=[^,]*$)/, ' and '), 'Memory War scenario weights');
if (fix((by.ADRO.target / by.ADRO.callPrice - 1) * 100, 1) !== String(rep.ADRO.upsidePct)) throw new Error('ADRO upside no longer matches');
claim(String(rep.ADRO.upsidePct) + '%', 'ADRO upside as printed');
if (rep.NVDA.base !== by.NVDA.target) throw new Error('NVDA target is not its base case');
const ev = (d) => { const e = sp.events.find((x) => x.date === d); if (!e) throw new Error(`no event ${d}`); return e; };
claim('$' + ev('2026-11-17').revenueBn + ' billion', 'NVDA Q3 FY27 revenue, 8-K'); claim('$' + rep.NVDA.q3RevenueGuidanceBn + ' billion', 'NVDA Q3 guidance in our report');
for (const d of ['2026-11-08', '2026-11-11', '2026-11-22', '2026-12-04']) claim(dayMon(d), `NVDA filing date ${d}`);
if (rep.NVDA.risksListed.length !== 7) throw new Error('NVDA risk count changed');
const pctDay = (k, d) => { const r = pathRows(k), i = r.findIndex((x) => x[0] === d); return (r[i][3] / r[i - 1][3] - 1) * 100; };
claim(fix(Math.abs(pctDay('NVDA', '2026-11-05')), 2) + '%', 'NVDA fall on 5 November');
const belowBear = (k) => reach[k].w.find((x) => x[3] < rep[k].bear);
if (belowBear('NVDA')[0] !== '2026-11-05' || reach.NVDA.w.indexOf(belowBear('NVDA')) + 1 !== 9) throw new Error('NVDA bear case breach changed ("nine sessions")');
claim('$' + rep.NVDA.bear, 'NVDA bear case');
claim(fix(Math.abs((by.NVDA.markClose / rep.NVDA.bear - 1) * 100), 2) + '%', 'NVDA below its bear case on 8 December');
claim(rep.NVDA.monteCarloAboveCallPct + '%', 'NVDA simulation share above the call price');
const gm17 = ev('2026-11-17');
const gmQ4 = sp.events.find((x) => x.date === '2026-11-17' && x.grossMarginGuidePct).grossMarginGuidePct;
if (!(gmQ4[1] < rep.NVDA.fy28GrossMarginAssumedPct)) throw new Error('Q4 margin guide is no longer below our FY28 assumption');
claim(fix(gmQ4[0], 1) + '% to ' + fix(gmQ4[1], 1) + '%', 'NVDA Q4 FY27 gross margin guide, 8-K'); claim(fix(rep.NVDA.fy28GrossMarginAssumedPct, 1) + '%', 'NVDA FY28 gross margin assumed, report page 2');
if (!gm17) throw new Error('no 17 November event');
claim(fix(Math.abs(pctDay('NVDA', '2026-11-20')), 2) + '%', 'NVDA fall on 20 November'); ev('2026-11-20'); claim(dayMon('2026-11-20'), 'NVDA SEC probe report date');
{ const r6 = pathRows('NVDA').find((x) => x[0] === '2026-11-06');
  if (!pathRows('NVDA').every((x) => x[0] <= '2026-11-06' || x[0] >= '2026-11-09')) throw new Error('a session between 6 and 9 November appeared');
  claim(money(by.NVDA, r6[3]), 'NVDA close on 6 November, last before the investigation'); claim(dayMon('2026-11-06'), 'NVDA last close before the investigation');
  claim(fix(Math.abs((by.NVDA.markClose / r6[3] - 1) * 100), 2) + '%', 'NVDA fall from 6 November to 8 December'); }
if (!rep.dovishOrHawkish || !/October or December/.test(rep.dovishOrHawkish.rateCall)) throw new Error('Dovish or Hawkish call record missing');
claim('9 December', 'FOMC December decision date');
claim(money(by.MU, 1043.96), 'Micron Nasdaq close 21 September'); claim(money(by.MU, 1096.16), 'Micron Nasdaq close 22 September');
{ const mu = pathRows('MU'); if (mu[0][0] !== '2026-09-21' || mu[0][3] !== 1043.96 || mu[1][3] !== 1096.16) throw new Error('Micron reference closes changed'); }
const bp = ['MU', '000660', '005930'].map((k) => Math.abs(rep[k].bearPct));
claim(Math.min(...bp) + '% to ' + Math.max(...bp) + '%', 'Memory War bear cases below the price');
claim(rep.memoryWar.weights[0] + '% weight', 'Memory War bear weight');
const bb = { '000660': '2026-11-06', MU: '2026-11-20', '005930': '2026-11-23' };
for (const [k, d] of Object.entries(bb)) { if (belowBear(k)[0] !== d) throw new Error(`${k} first close below bear changed`); claim(dayMon(d), `${k} first close below bear`); }
const ihx = sp.ihsg.closes;
claim(fix(Math.abs((ihx['2026-12-08'] / ihx['2026-09-03'] - 1) * 100), 2) + '%', 'IHSG 3 September to 8 December');
claim(fix(Math.abs(pctDay('ADRO', '2026-10-16')), 2) + '%', 'ADRO on 16 October');
claim(fix(Math.abs((ihx['2026-10-16'] / ihx['2026-10-15'] - 1) * 100), 2) + '%', 'IHSG on 16 October');
// ADRO third quarter accounts (IDX inline XBRL, US$ thousand) against the report's smelter assumptions
{ const q = rep.ADRO.q3Accounts, m = rep.ADRO.model;
  if (q.aluminiumSales9M[1] !== 0) throw new Error('ADRO had aluminium sales a year earlier');
  const smelt = (u, p) => m.smelterCapacityT * u * p / 1e6;
  if (smelt(m.utilisation2027, m.aluminiumPrice2027) !== m.smelterRevenue2027PrintedMn) throw new Error('ADRO smelter rule no longer gives the printed 2027 revenue');
  const s26 = smelt(m.utilisation2026, m.aluminiumPrice2026);
  if (!(q.aluminiumSales9M[0] / 1e3 > s26)) throw new Error('ADRO nine month aluminium sales no longer above the full year assumption');
  claim('$' + fix(q.aluminiumSales9M[0] / 1e3, 1) + ' million', 'ADRO aluminium sales, nine months to September');
  claim(fix(m.smelterCapacityT, 0) + ' tonne', 'KAI smelter capacity'); claim(fix(m.utilisation2026 * 100, 0) + '%', 'ADRO 2026 smelter use assumed');
  claim('$' + fix(m.aluminiumPrice2026, 0), 'ADRO 2026 aluminium price assumed'); claim('$' + fix(s26, 0) + ' million', 'ADRO 2026 smelter revenue implied by the model');
  claim('$' + fix(q.ppePayments9M[0] / 1e3, 1) + ' million', 'ADRO fixed asset payments, nine months');
  const share = q.ppePayments9M[0] / 1e3 / ((m.capexGuidance2026[0] + m.capexGuidance2026[1]) / 2);
  if (Math.abs(share - 1 / 3) > 0.04) throw new Error('"about a third" of capex guidance no longer holds');
  claim('$' + m.capexGuidance2026[0] + ' million to $' + m.capexGuidance2026[1] + ' million', 'ADRO 2026 capex guidance'); }
// Dividends in the rating windows (ratings file, dividendsChecked)
{ const dc = rf.dividendsChecked; if (!/ex on 9 December 2026/.test(dc) || !/ADS on 10 December 2026/.test(dc)) throw new Error('dividend record changed');
  if (rep.ADRO.dividend.interimFY2026Ex !== '2026-12-09') throw new Error('ADRO interim ex date changed');
  claim('0.2%', 'Micron and NVIDIA dividends as a share of the call price'); claim('10 December', 'TSMC ADS ex-dividend date');
  for (const [k, d] of [['MU', 0.15], ['NVDA', 0.25]]) if (!(d / by[k].callPrice < 0.002)) throw new Error(`${k} dividend no longer under 0.2%`); }
claim(fix(Math.abs(pctDay('TSM', '2026-11-05')), 2) + '%', 'TSM on 5 November'); claim(fix(Math.abs(pctDay('TSM', '2026-11-20')), 2) + '%', 'TSM on 20 November');
// Dovish or Hawkish (24 September): the Fed range and the long end since (series-2026-12-07.json, month end values)
const ser = read('outlook-2027/data/series-2026-12-07.json').series;
const lastRows = (k, from) => ser[k].rows.filter((r) => r[0] >= from);
// The range was 3.75% to 4.00% at the ends of September, October and November and 4.00% to 4.25% in
// December (FRED, read 12 December 2026). The decision record is in scorecard-paths-2026-12-08.json.
const fedLo = lastRows('fred.DFEDTARL', '2026-09'), fedHi = lastRows('fred.DFEDTARU', '2026-09');
const fedAt = (rows, mo) => (rows.find((r) => r[0] === mo) || [])[1];
if (!['2026-09', '2026-10', '2026-11'].every((mo) => fedAt(fedLo, mo) === 3.75 && fedAt(fedHi, mo) === 4) || fedAt(fedLo, '2026-12') !== 4 ||
    fedAt(fedHi, '2026-12') !== 4.25 || fedLo.length !== 4 || ser['fred.DFEDTARU'].lastDaily < '2026-12-10') throw new Error('Fed range path changed');
{ const dec = rep.dovishOrHawkish.decision;
  if (dec.date !== '2026-12-09' || dec.effective !== '2026-12-10' || dec.vote !== '12-0' || dec.range.join() !== '4,4.25' ||
      dec.previousRange.join() !== '3.75,4' || dec.previousRangeFrom !== '2026-09-17' || !/^Right\./.test(rep.dovishOrHawkish.status)) throw new Error('December FOMC record changed');
  if (!/4\.00 to 4\.25% by year end/.test(rep.dovishOrHawkish.rateCall)) throw new Error('Dovish or Hawkish target range changed');
  // The Method and data paragraph names the Fed's own statement as the source of the decision, so the record must list it.
  if (!['monetary20261209a.htm', 'monetary20261209a1.htm'].every((u) => dec.sources.some((x) => x.includes('federalreserve.gov') && x.endsWith(u))) || !dec.sources.some((x) => /^FRED DFEDTARU and DFEDTARL/.test(x)) ||
      !html0.includes('The Fed\'s decision of 9 December is from its own statement and implementation note, and the target range from FRED.')) throw new Error('Fed decision source record or page sentence missing'); }
claim('3.75% to 4.00%', 'fed funds target range, 17 September to 9 December'); claim('4.00% to 4.25%', 'fed funds target range from 10 December, and the report\'s year-end call');
claim('12 votes to none', 'FOMC vote on 9 December, 12-0'); claim('17 September', 'previous range in force from'); claim('10 December', 'new range in force from');
const y10 = Object.fromEntries(ser['fred.DGS10'].rows);
claim(fix(y10['2026-09'], 2) + '%', '10-year yield end September'); claim(fix(y10['2026-10'], 2) + '%', '10-year yield end October');
const wkO = read('weekly/2026-10-02.json').observations.closes.find((r) => r.date === '2026-09-30').close;
const wkN = read('weekly/2026-10-30.json').observations.closes.find((r) => r.date === '2026-10-30').close;
claim(fix(Math.abs((wkN / wkO - 1) * 100), 2) + '%', 'IHSG in October');
const vrc = M('var-transmission').main.residCorr;
claim(fix(vrc.us10y.ihsg, 2), 'VAR residual correlation, 10-year yield and IHSG');
claim(fix(vrc.usEq.ihsg, 2), 'VAR residual correlation, US shares and IHSG');
claim('Six of our eight', 'theme and macro reports without a gradable call (see audit section 33)');

// Jakarta's indices in history (idx-history.json)
const ih = M('idx-history');
const iy = ih.ihsgYears, ytd = iy.ytd2026;
const p2 = (v) => fix(v, 2) + '%';
claim(p2(Math.abs(ytd.returnPct)), 'IHSG 2026 to November');
if (ytd.rankFromWorst !== 4) throw new Error('"fourth worst year" no longer holds');
const worse = iy.yearsWorseThan2026SoFar;
if (worse.map((d) => d.year).join() !== '2008,1991,2000') throw new Error('the three worse years changed');
for (const d of worse) { claim(p2(Math.abs(d.returnPct)), `fall in ${d.year}`); claim(p2(Math.abs(d.nextYearPct)), `year after ${d.year}`); }
claim(String(iy.nextYearSpearman.n), 'pairs of years');
claim(fix(iy.nextYearSpearman.rho, 2), 'year to next rank correlation');
const lcs = ih.largeCaps.summary;
claim(p2(lcs.composite.since2016EndPct), 'IHSG since end 2016');
// The LQ45 and IDX30 have no end of 2016 close, so the page gives them to the nearest whole percent
claim('about ' + fix(Math.abs(lcs.lq45.since2016EndPct), 0) + '%', 'LQ45 since end 2016');
claim('about ' + fix(Math.abs(lcs.idx30.since2016EndPct), 0) + '%', 'IDX30 since end 2016');
if (lcs.lq45.peakMonth !== lcs.idx30.peakMonth) throw new Error('large cap peaks differ');
claim(monthYear(lcs.lq45.peakMonth), 'large cap peak');
claim('about ' + fix(Math.abs(lcs.lq45.fromPeakToNovPct), 0) + '%', 'LQ45 from peak');
claim(monthYear(lcs.composite.peakMonth), 'IHSG peak');
claim(p2(Math.abs(lcs.composite.peakToTroughPct)), 'IHSG peak to October');
claim(String(read('weekly/hsc-2026-10-30.json').membership.tickers.length), 'stocks leaving the IHSG on 2 November');
const secCal = ih.sectors.calendarPct, sn = ih.sectors.names;
const by26 = Object.keys(secCal).sort((a, b) => secCal[a]['2026'] - secCal[b]['2026']);
const by25 = Object.keys(secCal).sort((a, b) => secCal[b]['2025'] - secCal[a]['2025']);
if (!by26.every((c) => secCal[c]['2026'] < 0)) throw new Error('"every sector has fallen" no longer holds');
if (sn[by26[by26.length - 1]] !== 'Financials' || sn[by26[0]] !== 'Technology') throw new Error('least and most fallen sectors changed');
const trio = ['idxtechno', 'idxinfra', 'idxenergy'];
if (by26.slice(0, 3).join() !== trio.join()) throw new Error('the three worst sectors of 2026 changed');
if (!trio.every((c) => by25.slice(0, 4).includes(c))) throw new Error('the trio is not among the four best of 2025');
for (const c of [...trio, 'idxfinance']) claim(p2(Math.abs(secCal[c]['2026'])), `${c} 2026`);
for (const c of trio) claim(p2(secCal[c]['2025']), `${c} 2025`);
claim(fix(secCal.idxtechno['2021'], 1) + '%', 'Technology 2021');
claim(fix(ih.sectors.rank2025Against2026.spearmanRho, 2), 'sector rank correlation 2025 against 2026');
const mm = ih.momentum, m66 = mm.sixSix.full;
claim(fix(m66.longShortMeanMonthlyPct, 2) + '%', 'momentum mean a month');
claim(fix(m66.longShortHitRate * 100, 0) + '%', 'momentum months right');
claim(fix(m66.longShortT, 2), 'momentum t');
claim('1.96', 'two sided 5% critical value of the normal distribution');
claim(p2(mm.sixSixByYearPct['2021']), 'momentum in 2021');
claim(fix(mm.sixSixExcluding2021.meanMonthlyPct, 2) + '%', 'momentum without 2021');
claim(fix(mm.sixSixExcluding2021.t, 2), 'momentum t without 2021');
claim(fix(mm.twelveOneOne.full.longShortMeanMonthlyPct, 2) + '%', 'twelve month version mean');
claim(monthYear(m66.months[0]), 'momentum first month');
const list = (cs) => { const n = cs.map((c) => sn[c]); return n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; };
claim(`favours ${list(mm.signalNow.top)}, and is short ${list(mm.signalNow.bottom)}`, 'momentum signal now');

// US industries (us-industries.json, from the Kenneth French twelve industries)
const usi = M('us-industries'), uc = usi.calendar.pct;
const u26 = Object.keys(uc).sort((a, b) => uc[b]['2026'] - uc[a]['2026']);
const uFell = u26.filter((c) => uc[c]['2026'] < 0);
if (uFell.length !== 2 || u26[0] !== 'Enrgy' || u26[u26.length - 1] !== 'Telcm' || !uFell.includes('Durbl')) throw new Error('the US 2026 leaders and losers changed');
if (usi.calendar.note2026 !== 'January to October 2026.') throw new Error('US 2026 window changed');
claim('Ten of the twelve industries have risen', 'ten US industries up in 2026');
claim(p2(uc.Enrgy['2026']), 'oil, gas and coal 2026');
claim(p2(Math.abs(uc.Telcm['2026'])), 'telephone and television 2026');
claim(p2(Math.abs(uc.Durbl['2026'])), 'consumer durables 2026');
claim(fix(usi.rank2025Against2026.spearmanRho, 2), 'US rank correlation 2025 against 2026');
const yn = usi.yearToNextYear;
if (yn.pairs !== '1927 and 1928 to 2024 and 2025') throw new Error('US year pairs changed');
claim(String(yn.n), 'US year pairs');
claim(fix(yn.meanSpearman, 2), 'US mean year to next year rank link');
claim(fix(yn.t, 2), 'US year to next year t');
if (!(yn.sharePositive > 0.5 && Math.abs(yn.t) < 1.96)) throw new Error('"carried over a little more often, not enough to pass" no longer holds');
const worstPair = yn.rhoBelowMinus05[0];
if (worstPair.from !== 2022 || worstPair.to !== 2023) throw new Error('the deepest US reversal is no longer 2022 to 2023');
claim(fix(worstPair.rho, 2), 'US 2022 to 2023 rank link');
const um = usi.momentum.sixSix;
if (um.full.months[0] !== '1927-06' || um.afterPublication.months[0] !== '1999-08' || um.jakartaWindow.months[0] !== '2019-07') throw new Error('US momentum windows changed');
claim(fix(um.full.longShortMeanMonthlyPct, 2) + '%', 'US momentum since 1927');
claim(fix(um.full.longShortT, 2), 'US momentum t since 1927');
if (!(um.full.longShortT >= 1.96 && um.afterPublication.longShortT < 1.96)) throw new Error('"past the bar since 1927, not since 1999" no longer holds');
claim(fix(um.afterPublication.longShortMeanMonthlyPct, 2) + '%', 'US momentum since publication');
claim(String(um.afterPublication.n), 'US months since publication');
claim(fix(um.afterPublication.longShortT, 2), 'US momentum t since publication');
claim(fix(um.jakartaWindow.longShortMeanMonthlyPct, 2) + '%', 'US momentum in Jakarta window');
claim(fix(um.jakartaWindow.longShortT, 2), 'US momentum t in Jakarta window');
const sig = usi.momentum.signalNow;
if (sig.formedAt !== '2026-10' || [...sig.top].sort().join() !== 'Enrgy,Hlth,NoDur' || [...sig.bottom].sort().join() !== 'Manuf,Telcm,Utils') throw new Error('the US momentum signal changed');
claim('favours healthcare, consumer nondurables and the oil, gas and coal industry, and is short telephone and television, manufacturing and utilities', 'US momentum signal now');

// Growth against the IHSG (growth-market.json)
const gm = M('growth-market'), gy = gm.y2026, gs = gm.sameYear;
claim(fix(gy.gdpJanToSepPct, 2) + '%', 'growth January to September 2026');
if (gy.lastFullYearFaster !== 2013) throw new Error('"No full year after 2013 grew that fast" no longer holds');
if (gy.quarterly.length !== 3 || !gy.quarterly.every((r) => r.yoyPct > 5)) throw new Error('"each of the three quarters grew more than 5%" no longer holds');
for (const r of gy.quarterly) claim(fix(r.yoyPct, 2) + '%', `growth ${r.period}`);
claim('5%', 'every quarter above 5%');
claim(String(gs.n), 'years in the growth test');
claim(fix(gs.spearmanRho, 2), 'growth and IHSG rank correlation');
const pair = (yr) => gm.pairs.find((x) => x[0] === yr);
claim(fix(Math.abs(pair(1998)[1]), 2) + '%', 'GDP 1998'); claim(fix(Math.abs(pair(1998)[2]), 2) + '%', 'IHSG 1998');
claim(fix(pair(1999)[1], 2) + '%', 'GDP 1999'); claim(fix(pair(1999)[2], 2) + '%', 'IHSG 1999');

// Scenarios and calls (scenarios.json)
const scn = M('scenarios');
const badc = Object.fromEntries(scn.badCase.map((b) => [b.key, b]));
claim(fix(scn.crossCheckOverlappingOLS.ihsg, 2) + '%', 'IHSG slope on the Nasdaq over overlapping twelve month windows');
if (!(scn.crossCheckOverlappingOLS.ihsg < varm.main.passThrough12m.ihsg)) throw new Error('"a weaker story" no longer holds');
// "The 1 in 10 broke too often as well"
for (const h of [scn.history.nasdaq, scn.history.ihsg]) if (!(h.worseThanOneIn10.length / h.n > 0.1)) throw new Error('"the 1 in 10 broke too often" no longer holds');
claim(`in ${scn.history.nasdaq.worseThanOneIn10.length} Nasdaq years and ${scn.history.ihsg.worseThanOneIn10.length} IHSG years`, 'years worse than the 1 in 10');
// Board centre, from the stance drift (garch-ranges.json next12mHistVariance)
for (const [k, nm] of [['fred.SP500', 'S&P 500'], ['fred.NASDAQCOM', 'Nasdaq'], ['ihsg', 'IHSG']]) {
  const h = garch.results[k].next12mHistVariance;
  claim(fix((h.level.p50 / h.lastLevel - 1) * 100, 1) + '%', nm + ' board median above the latest level');
  if (Math.abs(h.probRise - M('stance').board[k].probabilityHigher) > 1e-9) throw new Error(nm + ' board odds differ from the stance');
}
for (const k of ['fred.DJIA', 'usdidr']) if (garch.results[k].next12mHistVariance.driftLog !== 0) throw new Error(k + ' should have no drift');
claim(fix(Math.abs(badc['fred.SP500'].oneIn10Pct), 1) + '%', 'S&P 500 1 in 10 fall');
claim(fix(Math.abs(badc['fred.NASDAQCOM'].oneIn10Pct), 1) + '%', 'Nasdaq 1 in 10 fall');
claim(fix(badc.usdidr.oneIn10Pct, 1) + '%', 'rupiah 1 in 10 weakening');
claim(fix(Math.abs(badc['fred.NASDAQCOM'].oneIn20Pct), 1) + '%', 'Nasdaq 1 in 20 fall');
claim(fix(Math.abs(badc.ihsg.oneIn20Pct), 1) + '%', 'IHSG 1 in 20 fall');
claim(fix(Math.abs(badc.ihsg.oneIn10Pct), 1) + '%', 'IHSG 1 in 10 fall');
const hny = scn.history.nasdaq, hiy = scn.history.ihsg;
claim(`${hny.worseThanOneIn20.length} of the ${hny.n} calendar years`, 'Nasdaq years worse than its 1 in 20');
claim(`calendar years from ${hny.years[0]} to ${hny.years[1]}`, 'Nasdaq years counted');
claim(`in ${hiy.worseThanOneIn20.length} of ${hiy.n} years`, 'IHSG years worse than its 1 in 20');
claim(`years since ${hiy.years[0]}`, 'IHSG years counted');
claim(`in ${hiy.worseThanOneIn20.slice(0, -1).join(', ')} and ${hiy.worseThanOneIn20.at(-1)}`, 'IHSG years worse than its 1 in 20, listed');
for (const h of [hny, hiy]) { const r = h.worseThanOneIn20.length / h.n / 0.05; if (r <= 2 || r > 3) throw new Error('"more than twice as often" no longer holds'); }
const vtt = scn.history.ihsgVolTest;
claim(fix(vtt.meanForecastVolHist, 1) + '%', 'IHSG past year volatility, mean forecast');
claim(fix(vtt.meanRealisedVol, 1) + '%', 'IHSG realised volatility, mean');
claim(`on average since ${vtt.first.slice(0, 4)}`, 'IHSG volatility test start');
if (!(vtt.meanForecastVolHist < vtt.meanRealisedVol)) throw new Error('volatility claim');
const soo = scn.outOfSample;
claim(`${soo.n} overlapping`, 'twelve month translation test windows');
if (!(soo.ihsg.oosR2_vsNoChange < 0 && soo.usdidr.oosR2_vsNoChange < 0)) throw new Error('translation claim');
claim(fix(-soo.ihsg.oosR2_vsNoChange * 100, 1) + '%', 'translation, IHSG squared error excess');
claim(fix(-soo.usdidr.oosR2_vsNoChange * 100, 1) + '%', 'translation, rupiah squared error excess');
const rpy = Object.fromEntries(scn.replays.map((r) => [r.year, r]));
claim(fix(Math.abs(rpy[2008].nasdaqPct), 2) + '%', 'Nasdaq 2008');
claim(fix(rpy[2008].ihsgModelPct, 1) + '%', 'model IHSG 2008');
if (!(rpy[2008].ihsgActualPct < rpy[2008].ihsgModelBandPct[0])) throw new Error('"far more than the model" no longer holds');
claim(fix(Math.abs(rpy[2022].nasdaqPct), 2) + '%', 'Nasdaq 2022');
claim(fix(rpy[2022].ihsgActualPct, 2) + '%', 'IHSG 2022');
if (!(rpy[2022].ihsgActualPct > 0)) throw new Error('IHSG 2022 rose');
claim('Saying 50% every time scores 0.25', 'Brier score of a constant 50% forecast, 0.5 squared');
if (scn.calls.filter((c) => c.range).length !== 5 || !scn.calls.filter((c) => c.range).every((c) => c.probability === 0.8)) throw new Error('five range calls at four in five');

// Facts file size
// AI and technology (outlook-2027/data/ai-cyber-2026-12-08.json)
const ai = read('outlook-2027/data/ai-cyber-2026-12-08.json');
const hc = ai.hyperscalerCapexFilings, COS = ['MSFT', 'GOOGL', 'AMZN', 'META'];
const qTot = (qq) => { const i = hc.quarters.indexOf(qq); if (i < 0) throw new Error('no quarter ' + qq); return COS.reduce((s, k) => s + hc[k][i], 0); };
const yTot = (y) => hc.quarters.reduce((s, qq, i) => (qq.startsWith(y) ? s + COS.reduce((a, k) => a + hc[k][i], 0) : s), 0);
const bn1 = (mUsd) => fix(mUsd / 1000, 1);
for (const y of Object.keys(hc.fourCompanyByYear)) if (yTot(y) !== hc.fourCompanyByYear[y]) throw new Error('capex year total ' + y);
claim(bn1(qTot('2026-09')), 'four-company capex, Q3 2026');
claim(bn1(qTot('2025-09')), 'four-company capex, Q3 2025');
if (!(qTot('2026-09') > 2 * qTot('2025-09'))) throw new Error('"more than twice" a year earlier no longer holds');
claim(bn1(yTot('2026')), 'four-company capex, first nine months of 2026');
claim(fix((yTot('2026') / yTot('2025') - 1) * 100, 0) + '%', 'nine months of 2026 against all of 2025');
claim(bn1(qTot('2021-03')), 'four-company capex, Q1 2021');
const ieaBn = (str) => { const mm = str.match(/USD ([\d,]+) billion/); if (!mm) throw new Error('IEA capex text'); return mm[1]; };
claim(ieaBn(ai.hyperscalerCapexIea.capex2025), 'IEA capex 2025, report text');
claim(ieaBn(ai.hyperscalerCapexIea.capex2026), 'IEA hyperscaler capex 2026, report text');
// Chips (WSTS Autumn 2026)
const wt = ai.semiconductors.table;
const segSum = (i) => ['memory', 'logic', 'micro', 'analog', 'discretes', 'optoelectronics', 'sensors'].reduce((s, k) => s + wt[k][i], 0);
wt.total.forEach((v, i) => { if (Math.abs(segSum(i) - v) > 3) throw new Error('WSTS products do not add up in ' + wt.years[i]); });
[1, 2].forEach((i) => { if (Math.abs((wt.total[i] / wt.total[i - 1] - 1) * 100 - wt.totalGrowthPct[i]) > 0.05) throw new Error('WSTS growth rate ' + wt.years[i]); });
claim(fix(wt.total[1] / 1e6, 2), 'WSTS 2026 forecast, trillions');
claim(fix(wt.totalGrowthPct[1], 1) + '%', 'WSTS 2026 growth');
claim(fix(wt.total[2] / 1e6, 2), 'WSTS 2027 forecast, trillions');
claim(fix(wt.totalGrowthPct[2], 1) + '%', 'WSTS 2027 growth');
const rise = wt.total[2] - wt.total[0], memRise = wt.memory[2] - wt.memory[0], logRise = wt.logic[2] - wt.logic[0];
claim(bn1(rise), 'chip sales added 2025 to 2027');
claim(bn1(memRise), 'memory added 2025 to 2027');
claim(pct(memRise / rise, 1), 'memory share of the rise');
claim(bn1(logRise), 'logic added 2025 to 2027');
claim(bn1(rise - memRise - logRise), 'everything else added 2025 to 2027');
claim(String(ai.semiconductors.springRevisionUsdBillion), 'WSTS revision to the 2026 forecast since spring');
// Power (IEA)
const dc = ai.dataCentreElectricity;
claim(String(dc.twh2025), 'data centre TWh 2025');
claim(dc.growth2025Pct + '%', 'data centre growth 2025');
claim(dc.aiFocusedGrowth2025Pct + '%', 'AI data centre growth 2025');
claim(String(dc.twh2030BaseCase), 'data centre TWh 2030');
if (!(dc.twh2030BaseCase / dc.twh2025 > 1.9 && dc.twh2030BaseCase / dc.twh2025 < 2)) throw new Error('"nearly doubles" no longer holds');
claim(dc.shareOfGlobalElectricity2030.replace('around ', ''), 'share of world electricity 2030');
claim(String(dc.earlierEstimate.twh2024), 'data centre TWh 2024');
claim(dc.earlierEstimate.shareOfGlobalElectricity2024Pct + '%', 'share of world electricity 2024');
// Cyber
const cv = ai.cyber.cveRecords, kev = ai.cyber.cisaKev.addedByYear, ic3 = ai.cyber.fbiIc3;
claim(fix(cv.quarters['2026'][2], 0), 'CVE records Q3 2026');
claim(fix(cv.quarters['2025'][2], 0), 'CVE records Q3 2025');
claim(fix(cv.quarters['2026'][2] / cv.quarters['2025'][2], 1), 'CVE Q3 2026 over Q3 2025');
const nine = (y) => cv.quarters[y].slice(0, 3).reduce((a, b) => a + b, 0);
if (!(nine('2026') > 2 * nine('2025'))) throw new Error('"more than doubled in nine months" no longer holds');
const cveRise9 = (nine('2026') / nine('2025') - 1) * 100;
claim(fix(cveRise9, 0) + '%', 'CVE records, first three quarters of 2026 against 2025');
const cve26 = cv.quarters['2026'].reduce((a, b) => a + b, 0);
if (cve26 !== cv['2026'].totalSoFar) throw new Error('CVE 2026 total');
claim(fix(cve26, 0), 'CVE records 2026 to Q3');
claim(fix((cve26 / cv.byYear['2025'] - 1) * 100, 0) + '%', 'CVE 2026 to Q3 over all of 2025');
const kev7 = ai.cyber.cisaKev.addedTo7December;
if (kev7['2026'] !== kev['2026']) throw new Error('KEV 2026 count to 7 December');
claim(String(kev7['2026']), 'KEV added 2026 to 7 December');
claim(String(kev7['2025']), 'KEV added 2025 to 7 December');
const kevRise = (kev7['2026'] / kev7['2025'] - 1) * 100;
claim(fix(kevRise, 0) + '%', 'KEV rise, same dates');
if (!(kevRise < cveRise9 / 2)) throw new Error('"less than half the pace" no longer holds');
claim(fix(ic3.lossesUsdBillion['2025'], 1), 'IC3 losses 2025');
claim(fix(ic3.complaints2025, 0), 'IC3 complaints 2025');
claim(fix(ic3.lossesUsdBillion['2020'], 1), 'IC3 losses 2020');
{ const r = ic3.lossesUsdBillion['2025'] / ic3.lossesUsdBillion['2020']; if (!(r > 4.5 && r < 5.5)) throw new Error('"about five times" no longer holds'); }
claim(ai.cyber.indonesia.ruuKks.fact.match(/(\d+)%/)[1] + '%', 'RUU KKS share of the problem list done');
// Indonesian fraud and traffic counts, and robots (facts file)
const stmt = (key) => facts.find((x) => x.key === key).statement;
const inStmt = (key, t, why) => { if (!stmt(key).includes(t)) throw new Error(`${key}: statement lacks ${t}`); claim(t.replace(/^(up |rose )/, ''), why); };
claim(fix(fact('ojk.iasc.reports'), 0), 'IASC reports to 30 November 2026');
claim(fix(fact('ojk.iasc.accountsBlocked'), 0), 'IASC accounts blocked');
claim('Rp' + fix(fact('ojk.iasc.fundsFrozen'), 2), 'IASC funds frozen');
claim('Rp' + fix(fact('ojk.iasc.fundsReturned'), 2), 'IASC funds returned');
claim('Rp' + fix(fact('ojk.iasc.reportedLosses_2025_12_23'), 0), 'IASC reported losses to 23 December 2025');
claim(fix(fact('bssn.anomalies.2025_janNov'), 1), 'BSSN anomalies, billions');
inStmt('bssn.anomalies.2025_janNov', '94%', 'BSSN malware share');
inStmt('bssn.anomalies.2025_janNov', '10%', 'BSSN coverage');
claim(fix(fact('ifr.installations2025'), 0), 'IFR installations');
inStmt('ifr.installations2025', 'up 11%', 'IFR installations growth');
if (fact('ifr.industrialStock2025') !== 5000000) throw new Error('IFR stock');
claim('5 million', 'IFR operational stock');
claim(fix(fact('ifr.chinaInstallations2025'), 0), 'IFR China');
inStmt('ifr.chinaInstallations2025', '59%', 'IFR China share');
inStmt('ifr.professionalService2025', 'rose 24%', 'IFR service growth');
claim(fix(fact('ifr.professionalService2025'), 0), 'IFR service units');
if (!stmt('ifr.logistics2025').includes('47%')) throw new Error('"almost half" needs the 47% share');
claim(fix(fact('ifr.humanoids2025'), 0), 'IFR humanoids');
{ const r = fact('ifr.installations2025') / fact('ifr.humanoids2025'); if (!(r > 80)) throw new Error('"more than 80 to one" no longer holds'); claim('80', 'factory robots to humanoids, at least'); }

// Budget, BI and the rupiah (indonesia-policy.json, built by outlook-2027-freeze-policy.py)
const ip = M('indonesia-policy'), ips = ip.summary;
const asm = (k) => ip.assumptions.find((a) => a.key === k);
const pc2 = (v) => (Number.isInteger(v) ? String(v) : fix(v, 1)) + '%';
if (asm('growth').budget !== fact('apbn2027.assume.growth') || asm('inflation').budget !== fact('apbn2027.assume.inflation')) throw new Error('budget assumptions');
claim(pc2(fact('apbn2027.assume.growth')), 'budget growth');
claim(pc2(fact('apbn2027.assume.inflation')), 'budget inflation');
claim(fix(fact('apbn2027.assume.usdidr'), 0), 'budget rupiah');
claim(pc2(fact('apbn2027.assume.sbn10y')), 'budget 10-year yield');
claim(fix(fact('apbn2027.deficitPctGdp'), 2) + '%', 'budget deficit');
claim(fix(asm('growth').other, 2) + '%', 'IMF growth 2027');
claim(fix(asm('inflation').other, 2) + '%', 'IMF inflation 2027');
claim(fix(asm('inflation').latest, 2) + '%', 'inflation November 2026');
claim(fix(ip.target.high, 1) + '%', 'BI target ceiling');
claim(fix(ip.target.low, 1) + '%', 'BI target floor');
for (const r of ip.budget2027.sbn10yPress) claim(fix(r.value, 2) + '%', `10-year yield, ${r.outlet}`);
claim(String(-ips.cutsBp), 'BI cuts in basis points');
claim(String(ips.hikesBp), 'BI rises in basis points');
claim(fix(ips.lowRate, 2) + '%', 'BI-Rate low');
claim(fix(ips.rateNow, 2) + '%', 'BI-Rate now');
if (ips.cutCount !== 5 || ips.hikeCount !== 4) throw new Error('"cut five times" or "raised four times" no longer holds');
if (ips.firstCut !== '2025-01-15' || ips.lastCut !== '2025-09-17') throw new Error('"between January and September 2025"');
if (-ips.cutsBp !== ips.hikesBp) throw new Error('"also by 125 basis points" no longer holds');
if (ips.monthsBelowTarget.join() !== '2025-01,2025-02,2025-03') throw new Error('"In early 2025 it ran below the band"');
claim(fix(Math.min(...ip.rows.map((r) => r.cpiYoy)), 2) + '%', 'inflation low, February 2025');
if (ip.rows.find((r) => r.month === '2025-02').cpiYoy !== Math.min(...ip.rows.map((r) => r.cpiYoy))) throw new Error('low is not February 2025');
if (ips.holdsAtLow !== 7) throw new Error('"seven meetings" no longer holds');
claim(fix(ips.rupiahBeforeFirstHike, 0), 'rupiah end April 2026');
claim(fix(ips.rupiahSinceFirstHikePct, 2) + '%', 'rupiah since the first rise');
claim(fix(ips.rupiahChangeYearPct, 2) + '%', 'rupiah over the year to November');
const peakRow = ip.rows.find((r) => r.month === ips.cpiPeak);
claim(fix(peakRow.cpiYoy, 2) + '%', 'inflation peak');
if (ips.monthsAboveTarget.join() !== '2026-01,2026-02') throw new Error('"only in January and February 2026" no longer holds');
{ const lastAtOrBelow = ip.rows.filter((r) => r.rupiah <= fact('apbn2027.assume.usdidr')).pop(); if (lastAtOrBelow.month !== '2026-04') throw new Error('"not since April" no longer holds'); }
{ const pr = asm('rupiah').probBudgetOrStronger; if (!(pr > 0.17 && pr < 0.23)) throw new Error('"about one time in five" no longer holds'); }
{ const gdp = read('outlook-2027/data/indonesia-gdp-2026-12-08.json').annual.rows; const last6 = gdp.filter(([, v]) => v >= 6).pop()[0]; if (last6 !== 2012) throw new Error('"last full year at 6% or more was 2012"'); }
claim(String(facts.length), 'facts count');

// Commodities beyond oil (commodities.json, built by outlook-2027-freeze-commodities.py)
const cm = M('commodities');
const pn = (k) => cm.panels.find((p) => p.key === k);
const gas = pn('gasEurope'), coal = pn('coalAustralia'), cu = pn('copper'), palm = pn('palmOil'), ni = pn('nickel'), au = pn('gold');
if (cm.panels[0].key !== 'gasEurope') throw new Error('"European gas rose most" no longer holds');
if (cm.fallingOnYear.join() !== 'gold') throw new Error('"gold was the only one of six to fall" no longer holds');
claim(fix(gas.changeYearPct, 0) + '%', 'gas on a year, title');
claim(fix(gas.last, 2), 'gas November');
claim(fix(gas.changeYearPct, 1) + '%', 'gas on a year');
if (gas.peak2026[0] !== '2026-10') throw new Error('gas 2026 high is not October');
if (gas.max2021on[0] !== '2022-08') throw new Error('gas high since 2021 is not August 2022');
claim(fix(gas.max2021on[1], 2), 'gas August 2022');
claim(fix(coal.changeYearPct, 1) + '%', 'coal on a year');
claim(fix(coal.last, 1), 'coal November');
if (!(coal.changeYearPct > 0 && cm.panels[1].key === 'coalAustralia')) throw new Error('"energy rose most" needs coal second');
claim(fix(cu.changeYearPct, 1) + '%', 'copper on a year');
if (cu.peak2026[0] !== '2026-10') throw new Error('copper high is not October');
claim(fix(-cu.fromPeak2026Pct, 1) + '%', 'copper below its October high');
claim(fix(palm.changeYearPct, 1) + '%', 'palm oil on a year');
claim(fix(ni.changeYearPct, 1) + '%', 'nickel on a year');
if (ni.peak2026[0] !== '2026-05') throw new Error('nickel high is not May');
claim(fix(-ni.fromPeak2026Pct, 1) + '%', 'nickel May to November');
claim(fix(au.last, 0), 'gold November');
if (au.low2026[0] !== '2026-11') throw new Error('gold November is not its lowest month of 2026');
if (au.peak2026[0] !== '2026-02') throw new Error('gold high is not February');
claim(fix(-au.fromPeak2026Pct, 1) + '%', 'gold below February');
claim(fix(au.peak2026[1], 0), 'gold February');
claim(fix(fact('wgc.centralBanks.q3_2026'), 0), 'WGC central banks Q3');
claim(fix(fact('wgc.centralBanks.ytd_2026'), 0), 'WGC central banks first nine months');
inStmt('wgc.centralBanks.ytd_2026', '6%', 'WGC central banks growth');
const nb = cm.balances.nickel, cb = cm.balances.copper;
claim(fix(nb.years['2026'] * 1000, 0), 'INSG 2026 surplus');
claim(fix(nb.shareOfUsagePct['2026'], 1) + '%', 'INSG 2026 share of usage');
claim(fix(nb.years['2025'] * 1000, 0), 'INSG 2025 surplus');
claim(fix(nb.years['2027'] * 1000, 0), 'INSG 2027 surplus');
claim(fix(nb.shareOfUsagePct['2027'], 1) + '%', 'INSG 2027 share of usage');
claim(fix((fact('insg.production.2027') / fact('insg.production.2026') - 1) * 100, 1) + '%', 'INSG production growth 2027');
claim(fix((fact('insg.usage.2027') / fact('insg.usage.2026') - 1) * 100, 1) + '%', 'INSG usage growth 2027');
if (!(nb.years['2027'] > nb.years['2026'] && cb.years['2027'] > cb.years['2026'])) throw new Error('"bigger surplus in 2027" no longer holds');
claim(fix(cb.years['2026'] * 1000, 0), 'ICSG 2026 surplus');
claim(fix(cb.aprilBalance2026 * 1000, 0), 'ICSG April 2026 surplus');
claim(fix(-cb.oct2025Balance2026 * 1000, 0), 'ICSG October 2025 deficit for 2026, Reuters');
claim(fix(cb.years['2027'] * 1000, 0), 'ICSG 2027 surplus');
claim(fix(fact('icsg.refined.growth2027'), 1) + '%', 'ICSG refined growth 2027');
claim(fix(fact('icsg.usage.growth2027'), 1) + '%', 'ICSG usage growth 2027');
claim(fix(fact('icsg.usage.chinaShare'), 0) + '%', 'ICSG China share');

// Our commodity forecasts (commodity-forecast.json, built by outlook-2027-commodity-forecast.py)
const cf = M('commodity-forecast').results;
const CFK = ['gasEurope', 'coalAustralia', 'palmOil', 'copper', 'nickel', 'gold'];
for (const k of CFK) for (const hn of ['next', 'after']) if (cf[k].test[hn].chosen !== 'rw') throw new Error(`"none beat no change" fails for ${k} ${hn}`);
if (cf.gasEurope.test.next.first !== '1985-01' || cf.coalAustralia.test.next.first !== '1990-01' || cf.gold.test.next.last !== '2025-10') throw new Error('test window');
{
  const all = CFK.flatMap((k) => Object.entries(cf[k].test.next.methods).map(([m, v]) => ({ k, m, ...v })));
  const best = all.reduce((a, b) => (b.msfeRatio < a.msfeRatio ? b : a));
  if (best.k !== 'gold' || best.m !== 'mom') throw new Error('closest is no longer momentum in gold');
  claim(fix((1 - best.msfeRatio) * 100, 0) + '%', 'gold momentum, less squared error');
  claim(fix(best.dmT, 2), 'gold momentum test statistic');
  claim(fix(-1.96, 2), 'the 5% critical value');
  claim('5%', 'size of the test, two sided at -1.96');
  claim(fix(90 - 10, 0) + '%', 'a 10th to 90th percentile band promises 80%');
  if (!(best.ratioByHalf.before > 1)) throw new Error('"before 2005 it did worse" no longer holds');
}
const cfc = (k) => cf[k].current, cfn = (k) => cf[k].current.byHorizon.next;
claim(fix(cfc('gasEurope').avg2026JanNov, 2), 'gas 2026 average to November');
{ const r = cfc('gasEurope').price / cfc('gasEurope').avg2026JanNov; if (!(r > 1.4 && r < 1.6)) throw new Error('"about half as much again"'); }
const chance = (k) => fix(cfn(k).probAboveAvg2026 * 100, 0) + '%';
claim(chance('gasEurope'), 'gas chance 2027 above 2026');
claim(chance('coalAustralia'), 'coal chance');
claim(fix(cfc('gold').avg2026JanNov, 0), 'gold 2026 average to November');
claim(chance('gold'), 'gold chance');
claim(chance('nickel'), 'nickel chance');
claim(chance('copper'), 'copper chance');
claim(chance('palmOil'), 'palm oil chance');
for (const k of ['copper', 'palmOil']) if (Math.abs(cfn(k).probAboveAvg2026 - 0.5) > 0.05) throw new Error(`"coin toss" fails for ${k}`);
claim(fix(cfn('nickel').p10, 0), 'nickel 2027 low');
claim(fix(cfn('nickel').p90, 0), 'nickel 2027 high');
claim(fix(cfn('coalAustralia').p10, 1), 'coal 2027 low');
claim(fix(cfn('coalAustralia').p90, 1), 'coal 2027 high');
{
  const held = (k) => cf[k].test.next.bandCheck.inside * 100;
  const mid = ['copper', 'palmOil', 'nickel'].map(held);
  claim(fix(Math.min(...mid), 0) + '%', 'band held, low of the three');
  claim(fix(Math.max(...mid), 0) + '%', 'band held, high of the three');
  if (fix(held('gasEurope'), 0) !== fix(held('coalAustralia'), 0)) throw new Error('gas and coal band checks differ');
  claim(fix(held('gasEurope'), 0) + '%', 'band held, gas and coal');
  claim(fix(held('gold'), 0) + '%', 'band held, gold');
  if (!(cf.gold.test.next.bandCheck.above > cf.gold.test.next.bandCheck.below)) throw new Error('gold misses not mostly above');
  if (cf.gasEurope.test.next.bandCheck.from !== '2000-01') throw new Error('band check start');
}

// The map of the United States (map-us.json, built by outlook-2027-build-map-us.mjs). Each figure in the
// prose is checked against the note copied from the company's release.
{
  const us = read('outlook-2027/data/map-us.json').sources;
  const has = (k, t) => { if (!us[k].note.includes(t)) throw new Error(`map-us ${k} note lacks "${t}"`); };
  has('meta', '5 gigawatts'); claim('5', 'Meta Richland Parish, gigawatts');
  has('meta', '$50 billion'); claim('$50', 'Meta investment in Louisiana, more than');
  has('google', '$40 billion in Texas through 2027'); claim('$40', 'Google Texas commitment');
  has('micron_ny', '$100 billion'); has('micron_ny', 'up to four fabs'); claim('$100', 'Micron New York complex');
  has('micron_id', 'Two leading-edge memory fabs in Boise'); has('micron_id', 'under construction');
  has('tsmc', 'fifth advanced fab'); has('skhynix', '27 August 2026'); has('samsung', 'through 2025');
}

// The road through 2027 (road-2027.json). The MSCI date in section 01 must match the quote from MSCI's release,
// and the week it lost must be the scorecard week that contains 15 October.
{
  const road = read('outlook-2027/data/road-2027.json');
  const msci = road.stops.find((s) => s.id === 'msci');
  if (!msci.quote.includes('by the end of June 2027') || !msci.source.includes('15 October 2026')) throw new Error('MSCI date');
  if (!html0.includes('MSCI says it will decide by the end of June 2027')) throw new Error('MSCI sentence changed');
}

// Adoption (btos-ai-2026-12-09.json, built by outlook-2027-freeze-btos.mjs). Firms are compared only within one
// wording of the Census question. Adults from the frozen St. Louis Fed survey series.
{
  const bt = read('outlook-2027/data/btos-ai-2026-12-09.json');
  const seg = (k) => bt.firms.segments.find((s) => s.key === k);
  const goods = seg('goods'), fn = seg('functions'), si = seg('si');
  if (goods.from !== '2023-09-11' || !goods.to.startsWith('2025-10') || fn.to.slice(0, 7) !== '2026-10' || si.from !== '2026-10-19') throw new Error('BTOS wording dates');
  claim(fix(goods.first, 1) + '%', 'BTOS first wording, September 2023');
  claim(fix(goods.last, 1) + '%', 'BTOS first wording, end of September 2025');
  claim(fix(fn.first, 1) + '%', 'BTOS second wording, late November 2025');
  claim(fix(fn.last, 1) + '%', 'BTOS second wording, early October 2026');
  if (!bt.firms.periods.find((u) => u.wording === 'functions').start.startsWith('2025-11')) throw new Error('"late November 2025"');
  claim(fix(bt.firms.latest.pct, 1) + '%', 'BTOS newest wording, second half of November 2026');
  claim(fix(bt.firms.latest.nextSixMonthsPct, 1) + '%', 'BTOS expect to use AI in the next six months');
  if (bt.firms.latest.start !== '2026-11-16') throw new Error('"second half of November"');
  { const d = fn.last - fn.first; if (!(d > 6.5 && d < 7.5)) throw new Error('"about seven points in a year"'); }
  if (!(bt.firms.latest.pct >= 22.5 && bt.firms.latest.pct < 27.5)) throw new Error('"one firm in four"');
  const al = bt.people.all, wk = bt.people.work;
  if (al[0][0] !== '2024-07' || al[al.length - 1][0] !== '2026-07' || wk[wk.length - 2][0] !== '2026-04') throw new Error('RPS months');
  claim(fix(al[al.length - 1][1], 1) + '%', 'RPS adults July 2026');
  claim(fix(al[0][1], 1) + '%', 'RPS adults July 2024');
  claim(fix(wk[wk.length - 1][1], 1) + '%', 'RPS work July 2026');
  claim(fix(wk[wk.length - 2][1], 1) + '%', 'RPS work April 2026');
  if (!(al[al.length - 1][1] >= 55 && al[al.length - 1][1] < 65)) throw new Error('"six adults in ten"');
  if (bt.tally.length !== 2) throw new Error('picture panels'); claim('100', 'Out of every 100, the grid size');
}

// Stance (stance.json, built by outlook-2027-stance.mjs)
{
  const st = M('stance'), sp = st.markets.sp500, nq = st.markets.nasdaq, ih = st.markets.ihsg;
  for (const [m, name] of [[sp, 'S&P 500'], [nq, 'Nasdaq'], [ih, 'IHSG']]) {
    claim(String(m.history.upYears), name + ' up years'); claim(String(m.history.n), name + ' years');
    claim(pct(m.outOfSample.brierSkillVsNeutral, 1), name + ' Brier skill against a coin flip');
    claim(fix(m.outOfSample.hlnT, 2), name + ' test statistic');
    claim(pct(m.forecast2027.probabilityHigher, 1), name + ' chance of a higher 2027');
    claim(pct(m.history.wilson90[0], 1), name + ' 90% interval low'); claim(pct(m.history.wilson90[1], 1), name + ' 90% interval high');
    if (!(m.outOfSample.brierSkillVsNeutral > 0)) throw new Error(name + ': the record no longer beats a coin flip');
  }
  if (sp.history.years[0] !== 1872 || nq.history.years[0] !== 1972 || ih.history.years[0] !== 1988 || sp.outOfSample.years[0] !== 1882) throw new Error('stance start years');
  claim(String(nq.outOfSample.n), 'Nasdaq scored years'); claim(String(ih.outOfSample.n), 'IHSG scored years');
  claim(pct(sp.outOfSample.since1951.brierSkillVsNeutral, 1), 'S&P 500 skill since 1951');
  if (!(sp.outOfSample.pValue < 0.05 && nq.outOfSample.pValue >= 0.05 && ih.outOfSample.pValue >= 0.05)) throw new Error('which tests clear the bar');
  claim('1.96', 'the 5% two-sided bar');
  if (st.stance.wallStreet.lean !== 'higher' || st.stance.wallStreet.confidence !== 'low' || st.stance.jakarta.lean !== 'higher' || st.stance.jakarta.confidence !== 'low') throw new Error('stance words');
  const ytd = M('idx-history').ihsgYears.ytd2026;
  if (!(ytd.returnPct < 0)) throw new Error('IHSG 2026 "lost"'); claim(fix(-ytd.returnPct, 2) + '%', 'IHSG 2026 to November, as a loss'); if (ytd.rankFromWorst !== 4) throw new Error('"fourth worst"');
  claim('50%', 'a coin flip as a probability'); claim('90%', 'Wilson interval level');
}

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
  .replace(/\b\d{1,2}(?: (?:and|to) \d{1,2})? (January|February|March|April|May|June|July|August|September|October|November|December|Sep|Oct|Nov|Dec)\b/g, ' ')
  .replace(/\b(18|19|20)\d{2}s?\b/g, ' ')
  .replace(/\b(10th|25th|75th|90th)\b/g, ' ')
  .replace(/\bQ[1-4]\b|\b10-[QK]\b/g, ' ')
  .replace(/S&P 500|LQ45|IDX30|above 50%|GARCH\(1,1\)|\bR²|10 year minus 3 month|10-year|Table \d+|Exhibit \d+|[Ss]ection 0\d|1 in 10|1 in 20|counted as 1 if the event happened and 0 if it did not|90% range|for each 1%|Below 1 means|beyond 2 in size|Beyond 2 in size|four to twelve weeks|three year|ten year|twelve month| = 100|Growth of 100|45 most liquid/g, ' ');
for (const c of [...claims].sort((a, b) => b.text.length - a.text.length)) rest = rest.replace(whole(c.text), ' ');
const stray = rest.match(/[−+]?\$?\d[\d,]*(\.\d+)?%?/g) || [];

for (const c of missing) console.log(`MISSING  ${c.text}  (${c.why})`);
for (const n of stray) {
  const i = rest.indexOf(n);
  console.log(`UNTRACED ${n}  ...${rest.slice(Math.max(0, i - 60), i + 30)}...`);
}
console.log(`${claims.length} claims, ${missing.length} not in the page text (board and chart values are drawn by page.js from the same files), ${stray.length} numbers on the page not traced.`);
process.exit(stray.length ? 1 : 0);
