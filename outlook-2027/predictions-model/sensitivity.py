"""Sensitivity of the scorecard to the scenario weights.
Reruns model.py with one weight shifted at a time and compares each call's probability
with the base run. Writes outputs/sensitivity.csv. Run: python3 -I sensitivity.py
"""
import json, copy, subprocess, csv, os, tempfile, sys
here = os.path.dirname(os.path.abspath(__file__))
base = json.load(open(os.path.join(here, "inputs.json")))

def shift_rates(d, k):
    for row in d["drivers"]["RATES"]["cond_energy"].values():
        row[0] -= k; row[2] += k
SHIFTS = [
    ("AI bear 25% to 35%", lambda d: d["drivers"]["AI"].__setitem__("probs", [0.35, 0.45, 0.20])),
    ("AI bull 20% to 30%", lambda d: d["drivers"]["AI"].__setitem__("probs", [0.25, 0.45, 0.30])),
    ("Oil shock 30% to 45%", lambda d: d["drivers"]["ENERGY"].__setitem__("probs", [0.15, 0.40, 0.45])),
    ("Oil low case 20% to 35%", lambda d: d["drivers"]["ENERGY"].__setitem__("probs", [0.35, 0.45, 0.20])),
    ("Fed high case +10 pts", lambda d: shift_rates(d, 0.10)),
    ("MSCI Standalone 55% to 80%", lambda d: d["independent_factors"]["MSCI"].__setitem__("p", 0.80)),
    ("MSCI Standalone 55% to 30%", lambda d: d["independent_factors"]["MSCI"].__setitem__("p", 0.30)),
]

def run(inp):
    with tempfile.TemporaryDirectory() as t:
        fi = os.path.join(t, "in.json"); json.dump(inp, open(fi, "w"))
        subprocess.run([sys.executable, "-I", os.path.join(here, "model.py"), fi, os.path.join(t, "o")], check=True, capture_output=True)
        return {r["id"]: float(r["prob_model"]) for r in csv.DictReader(open(os.path.join(t, "o", "calls.csv")))}

p0 = run(base)
rows = []
for name, f in SHIFTS:
    d = copy.deepcopy(base); f(d); p = run(d)
    diff = {k: (p[k] - p0[k]) * 100 for k in p0}
    big = sorted(diff, key=lambda k: -abs(diff[k]))
    rows.append([name, round(sum(p.values()) - sum(p0.values()), 2), sum(1 for v in diff.values() if abs(v) >= 5),
                 sum(1 for v in diff.values() if abs(v) >= 10), "; ".join(f"{k} {diff[k]:+.0f}" for k in big[:3])])
with open(os.path.join(here, "outputs", "sensitivity.csv"), "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["shift", "change_in_expected_hits", "calls_moving_5pts_or_more", "calls_moving_10pts_or_more", "largest_moves_pts"]); w.writerows(rows)
for r in rows: print(r)
