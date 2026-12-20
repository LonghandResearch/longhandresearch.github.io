"""Score the forecast register (Brier, log loss, calibration). Run from this folder.

Reads, never edits:
  forecast_register_original.csv  frozen original record (v1.0, 12 Dec 2026)
  forecast_register_updates.csv   append-only update record (U001...)
  forecast_outcomes.csv           outcomes, one row per forecast_id once it resolves
                                  (columns: forecast_id, evaluation_date, actual_outcome, source);
                                  actual_outcome is 1 or 0 (hit or miss under the event definition in force)
Writes forecast_scores_<date>.csv with both records side by side. The original record is scored on its own
probabilities; the updated record applies every update row in order (probability_pct, event_definition,
stance) and is scored on those. Outcomes are judged against each record's own event definition, so where an
update changed the band, enter the outcome that applies to the updated definition in actual_outcome_updated."""
import csv, math, datetime, os

orig = list(csv.DictReader(open('forecast_register_original.csv')))
# calls added after the freeze (second revision): scored beside the original, which stays untouched
if os.path.exists('forecast_register_additions.csv'):
    adds = list(csv.DictReader(open('forecast_register_additions.csv')))
    for r in adds:
        r['_addition'] = '1'
    orig += adds
ups = list(csv.DictReader(open('forecast_register_updates.csv')))
upd = {r['forecast_id']: dict(r) for r in orig}
for u in ups:
    r = upd[u['forecast_id']]
    f = u['field_changed']
    if f.startswith('expected_value_p50'):
        r['expected_value_p50'] = u['updated_value']
    elif f in r:
        r[f] = u['updated_value']
    else:
        raise SystemExit(f'{u["update_id"]}: unknown field {f}')
changed = sorted({u['forecast_id'] for u in ups})
outc = {}
if os.path.exists('forecast_outcomes.csv'):
    for r in csv.DictReader(open('forecast_outcomes.csv')):
        outc[r['forecast_id']] = r
print(f'register {len(orig)} rows (original and additions, which have no frozen original); {len(ups)} update rows touching {len(changed)} forecasts; {len(outc)} outcomes')

def score(p, o):
    p = float(p) / 100
    pc = min(max(p, 1e-6), 1 - 1e-6)
    return round((p - o) ** 2, 4), round(-(o * math.log(pc) + (1 - o) * math.log(1 - pc)), 4)

def oc(v):
    v = (v or '').strip().lower()
    return 1.0 if v in ('1', 'yes', 'true', 'hit') else 0.0 if v in ('0', 'no', 'false', 'miss') else None

rows = []
for r in orig:
    fid = r['forecast_id']
    if fid not in outc:
        continue
    o_orig = oc(outc[fid].get('actual_outcome'))
    o_upd = oc(outc[fid].get('actual_outcome_updated')) if outc[fid].get('actual_outcome_updated') else o_orig
    added = bool(r.get('_addition'))     # calls added after the freeze have no original to score against
    row = {'forecast_id': fid, 'record': 'addition' if added else 'original', 'evaluation_date': outc[fid].get('evaluation_date', ''),
           'p_original': '' if added else r['probability_pct'], 'p_updated': upd[fid]['probability_pct'],
           'event_original': r['event_definition'], 'event_updated': upd[fid]['event_definition'],
           'outcome_original': o_orig, 'outcome_updated': o_upd}
    if not added and r['probability_pct'].strip() and o_orig is not None:
        row['brier_original'], row['logloss_original'] = score(r['probability_pct'], o_orig)
    if upd[fid]['probability_pct'].strip() and o_upd is not None:
        row['brier_updated'], row['logloss_updated'] = score(upd[fid]['probability_pct'], o_upd)
    rows.append(row)

if not rows:
    print('no outcomes yet')
else:
    fn = f'forecast_scores_{datetime.date.today()}.csv'
    keys = ['forecast_id', 'record', 'evaluation_date', 'p_original', 'p_updated', 'event_original', 'event_updated',
            'outcome_original', 'outcome_updated', 'brier_original', 'logloss_original', 'brier_updated', 'logloss_updated']
    with open(fn, 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=keys, lineterminator='\n'); w.writeheader(); w.writerows(rows)
    for rec in ('original', 'updated'):
        b = [x[f'brier_{rec}'] for x in rows if f'brier_{rec}' in x]
        if b:
            print(f'{rec}: {len(b)} scored, mean Brier {sum(b)/len(b):.4f}')
    print('wrote', fn)
