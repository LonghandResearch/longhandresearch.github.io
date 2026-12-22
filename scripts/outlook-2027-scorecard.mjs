// Scorecard of the IHSG weekly calls for the Outlook 2027 report.
// Reads each edition's own closes, so every return is recomputed from the
// published data. The stance for each week is quoted from that edition.
// Grading rule (no invented thresholds):
//   cautious or defensive -> "hit" if IHSG fell over the next week, "miss" if it rose
//   neutral -> no direction to grade; judged only by the edition's own triggers
//   positive or constructive -> "hit" if IHSG rose over the next week
// Stock ratings: see the block above the output, graded from outlook-2027/data/scorecard-ratings-2026-12-08.json.
//   a call written after its week had closed carries `late` and is shown but never counted
// The week to 11 December is also checked against IDX's weekly statistics.
// Run: node scripts/outlook-2027-scorecard.mjs [--json]
import { readFileSync } from 'node:fs';

const calls = [
  { week: '2026-09-25', stance: 'cautious', quote: 'Stay cautious. Add exposure in stages only if more sectors join a price recovery and daily foreign selling eases.' },
  { week: '2026-10-02', stance: 'cautious', quote: 'Stay defensive. Hold off on adding broad exposure until daily foreign selling eases and more than one sector recovers.' },
  { week: '2026-10-09', stance: 'positive', quote: 'Our view is cautiously constructive on breadth, with limited confirmation from foreign flows.' },
  { week: '2026-10-16', stance: 'cautious', quote: 'Our stance is defensive over the next four to twelve weeks.' },
  { week: '2026-10-23', stance: 'cautious', quote: 'Our view stays defensive.' },
  { week: '2026-10-30', stance: 'cautious', quote: 'We would not buy this bounce or this fall.' },
  { week: '2026-11-06', stance: 'cautious', quote: 'Our view stays defensive.' },
  { week: '2026-11-13', stance: 'cautious', quote: 'On the index we stay cautious.' },
  { week: '2026-11-20', stance: 'cautious', quote: 'We would not yet buy the index itself.' },
  { week: '2026-11-27', stance: 'neutral', quote: 'Our view is neutral.' },
  { week: '2026-12-04', stance: 'neutral', quote: 'We stay neutral on both.' },
  { week: '2026-12-11', stance: 'cautious', quote: 'We turn cautious.', late: 'written on 22 December, after the week to 18 December had closed' },
  { week: '2026-12-18', stance: 'cautious', quote: 'We stay cautious.' },
];

const closeOn = (week) => {
  const e = JSON.parse(readFileSync(`weekly/${week}.json`, 'utf8'));
  const row = e.observations.closes.find((r) => r.date === week);
  if (!row) throw new Error(`no close for ${week} in its own edition`);
  return row.close;
};

// IDX's weekly statistics for 7 to 11 December 2026, read before that week had an edition. The edition must agree.
const after = JSON.parse(readFileSync('outlook-2027/data/ihsg-week-2026-12-11.json', 'utf8'));

const rows = calls.map((c, i) => {
  const close = closeOn(c.week);
  const next = calls[i + 1] ? closeOn(calls[i + 1].week) : null;
  if (after.previousClose.date === c.week && (after.previousClose.close !== close || after.week.close !== next)) throw new Error(`the week after ${c.week} differs from IDX's weekly statistics`);
  const ret = next == null ? null : (next / close - 1) * 100;
  let grade = 'pending';
  if (ret != null) {
    if (c.late) grade = 'not counted';
    else if (c.stance === 'cautious') grade = ret < 0 ? 'hit' : 'miss';
    else if (c.stance === 'positive') grade = ret > 0 ? 'hit' : 'miss';
    else grade = 'triggers only';
  }
  return { ...c, close, nextClose: next, nextWeekPct: ret == null ? null : +ret.toFixed(2), grade };
});

const graded = rows.filter((r) => r.grade === 'hit' || r.grade === 'miss');
const hits = graded.filter((r) => r.grade === 'hit').length;
const first = rows[0].close, last = rows[rows.length - 1].close;
const summary = {
  directionalCalls: graded.length,
  hits,
  misses: graded.length - hits,
  ihsgSinceFirstEditionPct: +((last / first - 1) * 100).toFixed(2),
};

// Stock ratings in our reports, marked to a fixed date (outlook-2027/data/scorecard-ratings-2026-12-08.json).
// Interim rule, the sign of each report's own rating key: a BUY or HOLD is right so far if the price
// is above the price at the call, a SELL if it is below. Price change only.
const rf = JSON.parse(readFileSync('outlook-2027/data/scorecard-ratings-2026-12-08.json', 'utf8'));
const ratings = rf.ratings.map((r) => {
  if (r.callPriceCheck.close !== r.callPrice && !r.callPriceCheck.note) throw new Error(`${r.stock}: call price does not match its source`);
  const changePct = (r.mark.close / r.callPrice - 1) * 100;
  const up = r.rating === 'BUY' || r.rating === 'HOLD';
  const grade = (up ? changePct > 0 : changePct < 0) ? 'right' : 'wrong';
  const targetReached = up ? r.mark.close >= r.target : r.mark.close <= r.target;
  const totalReturnPct = r.dividend ? (r.mark.close * r.dividend.totalReturnFactor / r.callPrice - 1) * 100 : null;
  return { stock: r.stock, name: r.name, rating: r.rating, callDate: r.callDate, callPrice: r.callPrice, target: r.target,
    markDate: r.mark.date, markClose: r.mark.close, changePct: +changePct.toFixed(2), grade, targetReached,
    totalReturnPct: totalReturnPct == null ? null : +totalReturnPct.toFixed(2) };
});
const ratingSummary = { rated: ratings.length, fell: ratings.filter((r) => r.changePct < 0).length, right: ratings.filter((r) => r.grade === 'right').length };

if (process.argv.includes('--json')) console.log(JSON.stringify({ rows, summary, ratings, ratingSummary }, null, 1));
else {
  for (const r of rows) console.log(`${r.week}  ${r.stance.padEnd(8)} close ${r.close.toFixed(3).padStart(9)}  next week ${r.nextWeekPct == null ? '   n/a' : (r.nextWeekPct > 0 ? '+' : '') + r.nextWeekPct.toFixed(2) + '%'}  ${r.grade}`);
  console.log(summary);
  for (const r of ratings) console.log(`${r.stock.padEnd(7)} ${r.rating.padEnd(5)} ${r.callDate} ${String(r.callPrice).padStart(8)} -> ${String(r.markClose).padStart(8)}  ${r.changePct.toFixed(2).padStart(7)}%  ${r.grade}${r.targetReached ? ', target reached' : ''}`);
  console.log(ratingSummary);
}
