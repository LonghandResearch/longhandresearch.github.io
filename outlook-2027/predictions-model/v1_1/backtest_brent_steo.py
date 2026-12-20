"""Backtest: EIA STEO December forecast of next-year average Brent vs the actual calendar-year average.
Forecast vintages: Table 2 'Brent Spot Average' annual value in each December STEO PDF,
https://www.eia.gov/outlooks/steo/archives/decYY.pdf, read on 12 Dec 2026 with a text-extraction tool
(WebFetch). The headline sentence of each issue was read alongside and agrees with the table value
to the rounding shown, except Dec 2025 (no annual sentence; the 1Q26 sentence says $55/b).
Verify the table values against the PDFs before quoting them in print.
Actuals: calendar-year mean of FRED MCOILBRENTEU monthly averages (audit/brent.txt). 2026 uses
Jan-Nov only (11 months), so that row is provisional.
Run: python3 -I backtest_brent_steo.py
"""
import os, csv, numpy as np
here = os.path.dirname(os.path.abspath(__file__))
STEO = {  # target year: (STEO December issue, table value $/b, headline sentence value)
    2016: ("dec15", 55.78, "$56/b"), 2017: ("dec16", 51.66, "$52/b"), 2018: ("dec17", 57.26, "$57/b"),
    2019: ("dec18", 61.00, "$61"), 2020: ("dec19", 60.51, "$61/b"), 2021: ("dec20", 48.53, "$49/b"),
    2022: ("dec21", 70.05, "$70/b"), 2023: ("dec22", 92.36, "$92/b"), 2024: ("dec23", 82.57, "$83/b"),
    2025: ("dec24", 73.58, "$74/b"), 2026: ("dec25", 55.08, "none (1Q26: $55/b)")}
raw = open(os.path.join(here, "..", "..", "audit", "brent.txt")).read().strip().split(",")
m = {x.split(":")[0]: float(x.split(":")[1]) for x in raw}
rows, errs = [], []
for y, (iss, f, txt) in STEO.items():
    vals = [v for k, v in m.items() if k.startswith(str(y))]
    act = float(np.mean(vals)); n = len(vals)
    le = float(np.log(act / f)); errs.append((y, le, act - f, n))
    rows.append([y, iss, f, txt, round(act, 2), n, round(act - f, 2), round(le, 3),
                 f"https://www.eia.gov/outlooks/steo/archives/{iss}.pdf"])
full = [e for e in errs if e[3] == 12]
def stats(sel):
    le = np.array([e[1] for e in sel]); de = np.array([e[2] for e in sel])
    return dict(n=len(sel), mae_usd=round(float(np.mean(np.abs(de))), 2), rmse_log=round(float(np.sqrt(np.mean(le ** 2))), 3),
                sd_log=round(float(le.std(ddof=1)), 3), mean_log=round(float(le.mean()), 3))
s_full = stats(full); s_all = stats(errs)
s_ex = stats([e for e in full if e[0] not in (2020, 2021, 2022)])
out = os.path.join(here, "outputs", "backtest_brent_steo.csv")
with open(out, "w", newline="") as fh:
    w = csv.writer(fh)
    w.writerow(["target_year", "steo_issue", "steo_dec_forecast_usd", "steo_headline_sentence", "actual_avg_usd",
                "months_in_actual", "error_usd", "log_error", "source"])
    w.writerows(rows)
    w.writerow([]); w.writerow(["summary", "2016-2025 (complete years)", *s_full.items()])
    w.writerow(["summary", "2016-2025 excl. 2020-2022", *s_ex.items()])
    w.writerow(["summary", "2016-2026 (2026 = Jan-Nov)", *s_all.items()])
for r in rows: print(r[:8])
print("2016-2025", s_full); print("ex 2020-22", s_ex); print("incl 2026 partial", s_all)
