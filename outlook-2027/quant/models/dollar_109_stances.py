"""Test each regional stance with the dollar index at 109 instead of our base of 105 (22 December 2026).

The first edition said that at 109 most emerging-market calls break. No test stood behind it. This one takes the
US-dollar returns of Stage 3 on our own currency base (outputs/stage3/stance_test.csv, a DXY of 105) and applies the
further currency move from 105 to 109 that Stage 2 measured (outputs/stage2/em_dollar_test.csv). The stand-in is the
US at 64.66% and the simple average of the six other markets, and the grading rule is Stage 3's: an overweight must
beat it, an underweight must lag it and a neutral must land within 5 points. Local-currency returns are held fixed, so
this moves currencies only. It leaves out the index targets and the IHSG.

    python outlook-2027/quant/models/dollar_109_stances.py
"""
import csv
import pathlib

OUT = pathlib.Path(__file__).resolve().parents[1] / "outputs"
US_WEIGHT = 0.6466


def rows(path):
    with open(path, encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


move = {r["market"]: (float(r["currency_vs_dollar_at_rebuilt_105_pct"]), float(r["currency_vs_dollar_at_high_109_pct"]))
        for r in rows(OUT / "stage2" / "em_dollar_test.csv")}
move["Europe"] = move["Euro area"]
right = {"OW": lambda g: g > 0, "UW": lambda g: g < 0, "N": lambda g: abs(g) <= 5}
base = [r for r in rows(OUT / "stage3" / "stance_test.csv") if r["fx_basis"] == "longhand"]
result = []
for case in dict.fromkeys(r["us_case"] for r in base):
    group = [r for r in base if r["us_case"] == case]
    old = {r["market"]: float(r["usd_return_pct"]) for r in group}
    new = {}
    for m, ret in old.items():
        a, b = move[m]
        # Stage 2 stores minus the rise of the dollar against the currency, so the currency's own value is its inverse.
        new[m] = ((1 + ret / 100) * (1 - a / 100) / (1 - b / 100) - 1) * 100
    acwi_105 = float(group[0]["acwi_pct"])
    acwi_109 = acwi_105 + (1 - US_WEIGHT) * (sum(new.values()) - sum(old.values())) / len(old)
    for r in group:
        m, gap = r["market"], new[r["market"]] - acwi_109
        result.append({"us_case": case, "market": m, "usd_return_at_105_pct": round(old[m], 2),
                       "usd_return_at_109_pct": round(new[m], 2), "stand_in_at_109_pct": round(acwi_109, 2),
                       "gap_at_105_pts": r["gap_pts"], "gap_at_109_pts": round(gap, 2),
                       "stance": r["updated_stance_12dec"], "right_at_105": r["updated_right"],
                       "right_at_109": right[r["updated_stance_12dec"]](gap),
                       "original_stance": r["original_stance"], "original_right_at_109": right[r["original_stance"]](gap)})
path = OUT / "stage2" / "dollar_109_stances.csv"
with open(path, "w", encoding="utf-8", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(result[0]), lineterminator="\n")
    w.writeheader()
    w.writerows(result)
for r in result:
    print(f'{r["us_case"][:26]:26s} {r["market"]:10s} {r["gap_at_105_pts"]:>6} -> {r["gap_at_109_pts"]:6.2f}  {r["stance"]} {r["right_at_105"]} -> {r["right_at_109"]}')
