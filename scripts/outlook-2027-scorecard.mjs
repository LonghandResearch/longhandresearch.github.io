// Scorecard of the IHSG weekly calls for the Outlook 2027 report.
// Reads each edition's own closes, so every return is recomputed from the
// published data. The stance for each week is quoted from that edition.
// Grading rule (no invented thresholds):
//   cautious or defensive -> "hit" if IHSG fell over the next week, "miss" if it rose
//   neutral -> no direction to grade; judged only by the edition's own triggers
//   positive or constructive -> "hit" if IHSG rose over the next week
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
];

const closeOn = (week) => {
  const e = JSON.parse(readFileSync(`weekly/${week}.json`, 'utf8'));
  const row = e.observations.closes.find((r) => r.date === week);
  if (!row) throw new Error(`no close for ${week} in its own edition`);
  return row.close;
};

const rows = calls.map((c, i) => {
  const close = closeOn(c.week);
  const next = calls[i + 1] ? closeOn(calls[i + 1].week) : null;
  const ret = next == null ? null : (next / close - 1) * 100;
  let grade = 'pending';
  if (ret != null) {
    if (c.stance === 'cautious') grade = ret < 0 ? 'hit' : 'miss';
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

if (process.argv.includes('--json')) console.log(JSON.stringify({ rows, summary }, null, 1));
else {
  for (const r of rows) console.log(`${r.week}  ${r.stance.padEnd(8)} close ${r.close.toFixed(3).padStart(9)}  next week ${r.nextWeekPct == null ? '   n/a' : (r.nextWeekPct > 0 ? '+' : '') + r.nextWeekPct.toFixed(2) + '%'}  ${r.grade}`);
  console.log(summary);
}
