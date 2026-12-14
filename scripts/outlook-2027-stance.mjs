// Stance model for Longhand Outlook 2027: does each market's history of up years beat a coin flip?
//
// Question for each market: will the index end the calendar year higher than it started it?
// Two forecasters are scored out of sample, one year at a time, using only years already known:
//   neutral    p = 0.5 every year (what "neutral" means as a probability)
//   base rate  p = share of the earlier years that rose (expanding window)
// Score: the Brier score (Brier 1950), the mean of (p − outcome)². Skill against neutral is
// 1 − Brier(base rate) / Brier(neutral). Significance: the Diebold and Mariano (1995) test on
// the yearly loss differences, with the Harvey, Leybourne and Newbold (1997) small-sample
// correction, against Student t with n − 1 degrees of freedom. Annual forecasts one year ahead do
// not overlap, so no autocorrelation correction is needed (h = 1).
//
// Full-sample shares carry a Wilson score interval (Wilson 1927) at 90% and an exact one-sided
// binomial test against one half.
//
// Stance rule, the same one every model in this outlook faces: the base rate earns a say only if it
// beat the simple rule (here neutral) on years it had not seen. Direction is the side of one half
// its 2027 probability falls on. Confidence is "moderate" if the test is significant at 5% two-sided,
// "low" otherwise. Where two indices make up one market and disagree, the market is neutral, and
// where both agree it takes the lower of their two confidences.
//
// Drift for the range board. The same question in size, not sign: does the historical mean of a
// market's yearly log change beat a forecast of no change (zero drift)? Expanding window, one year
// ahead, squared error, the same Diebold and Mariano test with the HLN correction. This is the
// prevailing mean benchmark of Goyal and Welch (2008). Skill is the out-of-sample R² against zero,
// 1 − MSE(mean) / MSE(zero) (Campbell and Thompson 2008).
//
// The board's centre. A market gets a drift only where both tests have a say: its base rate beat a
// coin flip and its mean beat zero. The size of the drift is then set so that the board's own chance
// of a rise equals the tested base rate: with the board's normal spread sigma, drift = sigma × Φ⁻¹(p).
// We do not use the mean itself as the drift because it is not robust here: the IHSG's mean log change
// carries 1988 (+269%) and has a standard error of about six points, and at the board's narrow
// one-year spread it would put the chance of a rise far above the record's. Matching the probability
// keeps the board and section 01 on one answer. The Nasdaq 100 (FRED, December closes from 1986) is
// scored for the board only. The Dow has ten years in our frozen file, too few to test, so it keeps
// no drift, and so do the rupiah and Brent, which have no stance.
//
// Data, all already frozen for this outlook:
//   S&P 500   Shiller's monthly averages (series-2026-12-07.json, shiller.price), December to December
//   Nasdaq    FRED NASDAQCOM month-end closes (same file), December closes
//   IHSG      year-end closes in models/idx-history.json (ihsgYears.returnsPct)
// 2026 is not scored because the year has not ended.
//
// Run: node scripts/outlook-2027-stance.mjs          print and write outlook-2027/data/models/stance.json
//      node scripts/outlook-2027-stance.mjs --print  print only
import fs from 'node:fs';
import crypto from 'node:crypto';

const SERIES = 'outlook-2027/data/series-2026-12-07.json';
const IDX = 'outlook-2027/data/models/idx-history.json';
const OUT = 'outlook-2027/data/models/stance.json';
const LAST = 2025; // last complete calendar year
const MIN_HISTORY = 10; // years of history before the first scored forecast

// ---------- statistics ----------
function logGamma(x) { // Lanczos approximation, g = 7, n = 9
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  x -= 1; let a = c[0]; const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function betacf(a, b, x) { // continued fraction for the incomplete beta (Numerical Recipes 6.4)
  const MAXIT = 300, EPS = 3e-14, FPMIN = 1e-300;
  let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
    const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function ibeta(a, b, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
const tTwoSided = (t, df) => ibeta(df / 2, 0.5, df / (df + t * t)); // P(|T| > |t|)
function binomUpper(k, n) { // P(X >= k), X ~ Binomial(n, 1/2)
  let s = 0;
  for (let i = k; i <= n; i++) s += Math.exp(logGamma(n + 1) - logGamma(i + 1) - logGamma(n - i + 1) - n * Math.LN2);
  return Math.min(1, s);
}
function wilson(k, n, z) {
  const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [c - h, c + h];
}
const Z90 = 1.6448536269514722; // standard normal 95th percentile, for a two-sided 90% interval

// ---------- data ----------
const S = JSON.parse(fs.readFileSync(SERIES, 'utf8')).series;
const idx = JSON.parse(fs.readFileSync(IDX, 'utf8'));
const decemberOf = (rows) => Object.fromEntries(rows.filter(([d]) => d.endsWith('-12')).map(([d, v]) => [+d.slice(0, 4), v]));
function yearly(dec) { // calendar-year change from one December value to the next
  const out = {};
  for (const y of Object.keys(dec).map(Number)) if (dec[y - 1] !== undefined && y <= LAST) out[y] = dec[y] / dec[y - 1] - 1;
  return out;
}
const markets = {
  sp500: { label: 'S&P 500', basis: 'December average to December average, Shiller monthly data', returns: yearly(decemberOf(S['shiller.price'].rows)) },
  nasdaq: { label: 'Nasdaq Composite', basis: 'December close to December close, FRED NASDAQCOM month-end values', returns: yearly(decemberOf(S['fred.NASDAQCOM'].rows)) },
  ihsg: { label: 'IHSG', basis: 'Year-end close to year-end close, idx-history.json', returns: Object.fromEntries(Object.entries(idx.ihsgYears.returnsPct).filter(([y]) => +y <= LAST).map(([y, v]) => [+y, v / 100])) },
};

const driftOnly = {
  nasdaq100: { label: 'Nasdaq 100', basis: 'December close to December close, FRED NASDAQ100 month-end values', returns: yearly(decemberOf(S['fred.NASDAQ100'].rows)) },
};

// ---------- drift test: historical mean against zero ----------
function driftTest(m) {
  const years = Object.keys(m.returns).map(Number).sort((a, b) => a - b);
  const g = years.map((y) => Math.log(1 + m.returns[y]));
  const rows = [];
  for (let i = MIN_HISTORY; i < years.length; i++) {
    const mu = g.slice(0, i).reduce((a, b) => a + b, 0) / i;
    rows.push({ year: years[i], forecast: mu, actual: g[i], lossMean: (g[i] - mu) ** 2, lossZero: g[i] ** 2 });
  }
  const T = rows.length, d = rows.map((r) => r.lossZero - r.lossMean);
  const dbar = d.reduce((a, b) => a + b, 0) / T, varD = d.reduce((a, b) => a + (b - dbar) ** 2, 0) / T;
  const hln = dbar / Math.sqrt(varD / T) * Math.sqrt((T - 1) / T);
  const mseMean = rows.reduce((a, r) => a + r.lossMean, 0) / T, mseZero = rows.reduce((a, r) => a + r.lossZero, 0) / T;
  const skill = 1 - mseMean / mseZero, n = g.length;
  const mean = g.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(g.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  return {
    label: m.label, basis: m.basis, years: [years[0], years.at(-1)], n,
    meanLogChange: mean, sdLogChange: sd, meanStandardError: sd / Math.sqrt(n),
    outOfSample: { years: [rows[0].year, rows.at(-1).year], n: T, mseMean, mseZero, r2VsZero: skill, hlnT: hln, pValue: tTwoSided(hln, T - 1) },
    beatsZero: skill > 0,
  };
}

// ---------- the test ----------
function score(name, m) {
  const years = Object.keys(m.returns).map(Number).sort((a, b) => a - b);
  const up = years.map((y) => (m.returns[y] > 0 ? 1 : 0));
  const k = up.reduce((a, b) => a + b, 0), n = years.length;
  const rows = [];
  for (let i = MIN_HISTORY; i < n; i++) {
    const p = up.slice(0, i).reduce((a, b) => a + b, 0) / i;
    rows.push({ year: years[i], p, up: up[i], lossBase: (p - up[i]) ** 2, lossNeutral: 0.25 });
  }
  const T = rows.length;
  const d = rows.map((r) => r.lossNeutral - r.lossBase); // positive when the base rate did better
  const dbar = d.reduce((a, b) => a + b, 0) / T;
  const varD = d.reduce((a, b) => a + (b - dbar) ** 2, 0) / T; // h = 1: no autocovariance terms
  const dm = dbar / Math.sqrt(varD / T);
  const hln = dm * Math.sqrt((T - 1) / T); // HLN correction for h = 1
  const pValue = tTwoSided(hln, T - 1);
  const brierBase = rows.reduce((a, r) => a + r.lossBase, 0) / T;
  const hitRate = rows.filter((r) => (r.p > 0.5 ? 1 : 0) === r.up).length / T;
  // since 1950 for the S&P 500, matching the other Wall Street tests
  const sub = name === 'sp500' ? rows.filter((r) => r.year >= 1951) : null;
  const subStats = sub && (() => {
    const dd = sub.map((r) => r.lossNeutral - r.lossBase), mm = dd.reduce((a, b) => a + b, 0) / dd.length;
    const vv = dd.reduce((a, b) => a + (b - mm) ** 2, 0) / dd.length, t = mm / Math.sqrt(vv / dd.length) * Math.sqrt((dd.length - 1) / dd.length);
    return { years: [sub[0].year, sub.at(-1).year], n: sub.length, brierSkillVsNeutral: 1 - (sub.reduce((a, r) => a + r.lossBase, 0) / sub.length) / 0.25, hlnT: t, pValue: tTwoSided(t, dd.length - 1), upYears: sub.filter((r) => r.up).length };
  })();
  const p2027 = k / n;
  const sig = pValue < 0.05;
  const skill = 1 - brierBase / 0.25;
  return {
    label: m.label, basis: m.basis,
    history: { years: [years[0], years.at(-1)], n, upYears: k, share: p2027, wilson90: wilson(k, n, Z90), binomialOneSidedP: binomUpper(k, n), medianChangePct: median(years.map((y) => m.returns[y] * 100)) },
    outOfSample: { years: [rows[0].year, rows.at(-1).year], n: T, firstForecastUses: MIN_HISTORY + ' years of history', brierBaseRate: brierBase, brierNeutral: 0.25, brierSkillVsNeutral: skill, dmT: dm, hlnT: hln, pValue, hitRateOfBaseRateSide: hitRate, upYears: rows.filter((r) => r.up).length, since1951: subStats },
    forecast2027: { probabilityHigher: p2027, from: 'share of up years ' + years[0] + ' to ' + years.at(-1) },
    lean: skill > 0 ? (p2027 > 0.5 ? 'higher' : p2027 < 0.5 ? 'lower' : 'none') : 'none',
    confidence: skill > 0 ? (sig ? 'moderate' : 'low') : 'none',
    rows,
  };
}
function median(a) { const s = [...a].sort((x, y) => x - y), h = s.length / 2; return s.length % 2 ? s[Math.floor(h)] : (s[h - 1] + s[h]) / 2; }

const res = Object.fromEntries(Object.entries(markets).map(([k, m]) => [k, score(k, m)]));
const rank = { none: 0, low: 1, moderate: 2 };
function combine(keys) {
  const leans = keys.map((k) => res[k].lean), confs = keys.map((k) => res[k].confidence);
  if (leans.some((l) => l === 'none') || new Set(leans).size > 1) return { lean: 'none', confidence: 'low', note: 'The indices disagree or one has no say, so the market is neutral.' };
  const conf = confs.reduce((a, b) => (rank[b] < rank[a] ? b : a));
  return { lean: leans[0], confidence: conf, note: 'Both indices lean the same way. The market takes the lower of their confidences.' };
}
const boardOnly = Object.fromEntries(Object.entries(driftOnly).map(([k, m]) => [k, score(k, m)]));
const drift = Object.fromEntries([...Object.entries(markets), ...Object.entries(driftOnly)].map(([k, m]) => [k, driftTest(m)]));
const stance = { wallStreet: { ...combine(['sp500', 'nasdaq']), from: ['sp500', 'nasdaq'] }, jakarta: { ...combine(['ihsg']), from: ['ihsg'] } };

const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const model = {
  model: 'Stance: base rate of up years against a coin flip',
  method: 'Expanding-window base rate of up calendar years against p = 0.5, one year ahead, scored with the Brier score. Diebold and Mariano (1995) test with the Harvey, Leybourne and Newbold (1997) correction, Student t with n − 1 degrees of freedom. Wilson 90% interval and exact one-sided binomial test on the full-sample share. ' + MIN_HISTORY + ' years of history before the first scored year.',
  rule: 'The base rate earns a say only if its Brier score beat 0.25 out of sample. Lean follows the side of one half its 2027 probability falls on. Confidence is moderate if the test is significant at 5% two-sided, low otherwise. A market made of two indices is neutral if they disagree and otherwise takes the lower confidence.',
  inputs: { series: { file: SERIES, sha256: sha(SERIES) }, idxHistory: { file: IDX, sha256: sha(IDX) } },
  markets: res,
  stance,
  board: Object.fromEntries([['fred.SP500', 'sp500', res.sp500], ['fred.NASDAQCOM', 'nasdaq', res.nasdaq], ['fred.NASDAQ100', 'nasdaq100', boardOnly.nasdaq100], ['ihsg', 'ihsg', res.ihsg]].map(([key, k, r]) => [key, {
    from: k, probabilityHigher: r.forecast2027.probabilityHigher, baseRateSkill: r.outOfSample.brierSkillVsNeutral, baseRateT: r.outOfSample.hlnT,
    meanSkill: drift[k].outOfSample.r2VsZero, meanT: drift[k].outOfSample.hlnT,
    applies: r.outOfSample.brierSkillVsNeutral > 0 && drift[k].outOfSample.r2VsZero > 0,
  }])),
  boardOnlyScores: Object.fromEntries(Object.entries(boardOnly).map(([k, r]) => [k, { label: r.label, basis: r.basis, history: r.history, outOfSample: r.outOfSample }])),
  drift: { method: 'Prevailing historical mean of yearly log changes against zero drift, expanding window from ' + MIN_HISTORY + ' years, squared error, Diebold and Mariano test with the HLN correction. This test decides whether a market gets a drift. Its size comes from the board block.', markets: drift },
  calls: [
    { id: 'stance-sp', call: 'The S&P 500\'s December 2027 average is above its December 2026 average', probability: res.sp500.forecast2027.probabilityHigher, resolves: 'January 2028, on Shiller\'s monthly S&P 500 data', source: 'stance.json, markets.sp500.forecast2027' },
    { id: 'stance-nasdaq', call: 'The Nasdaq Composite ends 2027 above its last close of 2026', probability: res.nasdaq.forecast2027.probabilityHigher, resolves: 'Last close of 2027 against the last close of 2026, FRED NASDAQCOM', source: 'stance.json, markets.nasdaq.forecast2027' },
    { id: 'stance-ihsg', call: 'The IHSG ends 2027 above its last close of 2026', probability: res.ihsg.forecast2027.probabilityHigher, resolves: 'IDX close on the last trading day of 2027 against that of 2026', source: 'stance.json, markets.ihsg.forecast2027' },
  ],
  note: 'Shiller monthly values are averages of daily closes, so the S&P 500 test is average to average. The base rate says nothing about how far a market moves. The drift block sets the centre of the range board and the board measures the spread.',
};

const show2 = (r) => { const o = r.outOfSample; return `${r.label} up ${r.history.upYears}/${r.history.n} = ${(r.history.share * 100).toFixed(1)}% | OOS ${o.years.join('-')} n ${o.n}: skill ${(o.brierSkillVsNeutral * 100).toFixed(1)}%, t ${o.hlnT.toFixed(2)}, p ${o.pValue.toFixed(3)}`; };
const show = (k) => { const r = res[k], o = r.outOfSample; return `${r.label.padEnd(17)} up ${r.history.upYears}/${r.history.n} = ${(r.history.share * 100).toFixed(1)}% [90% ${r.history.wilson90.map((v) => (v * 100).toFixed(1)).join(' to ')}], binom p ${r.history.binomialOneSidedP.toExponential(2)} | OOS ${o.years.join('-')} n ${o.n}: Brier ${o.brierBaseRate.toFixed(4)} vs 0.25, skill ${(o.brierSkillVsNeutral * 100).toFixed(1)}%, HLN t ${o.hlnT.toFixed(2)}, p ${o.pValue.toFixed(3)} -> ${r.lean}, ${r.confidence}`; };
for (const k of Object.keys(res)) console.log(show(k));
if (res.sp500.outOfSample.since1951) { const s = res.sp500.outOfSample.since1951; console.log(`S&P 500 since 1951: n ${s.n}, skill ${(s.brierSkillVsNeutral * 100).toFixed(1)}%, t ${s.hlnT.toFixed(2)}, p ${s.pValue.toFixed(3)}`); }
for (const [k, v] of Object.entries(drift)) console.log(`drift ${k.padEnd(10)} mean log ${(v.meanLogChange * 100).toFixed(2)}% (se ${(v.meanStandardError * 100).toFixed(2)}) | OOS ${v.outOfSample.years.join('-')} n ${v.outOfSample.n}: R2 vs zero ${(v.outOfSample.r2VsZero * 100).toFixed(1)}%, t ${v.outOfSample.hlnT.toFixed(2)}, p ${v.outOfSample.pValue.toFixed(3)} -> ${v.beatsZero ? 'beats zero' : 'no'}`);
for (const [k, v] of Object.entries(boardOnly)) console.log('board only: ' + show2(v));
console.log('Wall Street:', stance.wallStreet.lean, stance.wallStreet.confidence, '| Jakarta:', stance.jakarta.lean, stance.jakarta.confidence);
if (!process.argv.includes('--print')) { fs.writeFileSync(OUT, JSON.stringify(model, null, 1) + '\n'); console.log('Wrote', OUT); }
