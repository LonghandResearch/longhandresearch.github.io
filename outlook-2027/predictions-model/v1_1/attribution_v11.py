"""Attribution and sensitivity for v1.1.
Reruns model_v11.py with each v1.1 change switched off in turn (others on), and with the
Longhand-assumption parameters moved, and reports every call's model probability.
Writes outputs/attribution_v11.csv. Run from this folder: python3 -I attribution_v11.py
Note: a rerun changes the random draw order, so differences under about 0.5 point are noise.
"""
import json, copy, subprocess, csv, os, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__))
base = json.load(open(os.path.join(here, "inputs_v11.json")))
v10 = json.load(open(os.path.join(here, "..", "inputs.json")))


def no_brent(d):
    d["continuous_calls"]["E8"] = copy.deepcopy(v10["continuous_calls"]["E8"])


def no_t(d):
    for grp in ("continuous_calls", "market_calls"):
        for k, c in d[grp].items():
            if k != "E8" and c.get("error", {}).get("dist") == "student_t":
                c.pop("error")
    d["continuous_calls"]["E8"]["error"]["dist"] = "normal"


def no_usd(d):
    for grp in ("continuous_calls", "macro_estimates"):
        for c in d[grp].values():
            c.pop("USD", None); c.pop("USD_RESID", None)


def no_china(d):
    d["independent_factors"]["CHINA"]["corr_AI_state"] = 0.0


def set_(path, val):
    def f(d):
        x = d
        for p in path[:-1]: x = x[p]
        x[path[-1]] = val
    return f


def usd_share(phi):
    def f(d):
        import math
        for grp in ("continuous_calls", "macro_estimates"):
            for c in d[grp].values():
                for k in ("USD", "USD_RESID"):
                    if k in c:
                        c[k] = math.copysign(math.sqrt(phi) * c["sd"], c[k])
    return f


RUNS = [("v1.1 base", lambda d: None),
        ("off: Brent widening", no_brent), ("off: Student-t", no_t), ("off: USD factor", no_usd), ("off: China-AI corr", no_china),
        ("Brent sd_log 0.24 (total ~0.30)", set_(["continuous_calls", "E8", "error", "sd"], 0.24)),
        ("Brent sd_log 0.33 (total ~0.37)", set_(["continuous_calls", "E8", "error", "sd"], 0.33)),
        ("USD corr RATES 0.16 (GS10 check), ENERGY-high 0", lambda d: (set_(["usd_factor", "corr_RATES_state"], 0.16)(d), set_(["usd_factor", "corr_ENERGY_high"], 0.0)(d))),
        ("USD loading share 25% instead of 10%", usd_share(0.25)),
        ("China-AI rho 0.5", set_(["independent_factors", "CHINA", "corr_AI_state"], 0.5))]


def run(d):
    with tempfile.TemporaryDirectory() as t:
        fi = os.path.join(t, "in.json"); json.dump(d, open(fi, "w"))
        subprocess.run([sys.executable, "-I", os.path.join(here, "model_v11.py"), fi, os.path.join(t, "o")], check=True, capture_output=True)
        p = {r["id"]: float(r["prob_v11_model"]) for r in csv.DictReader(open(os.path.join(t, "o", "calls_v11.csv")))}
        s = json.load(open(os.path.join(t, "o", "summary_v11.json")))
        return p, s


res = []
for name, f in RUNS:
    d = copy.deepcopy(base); f(d); res.append((name, *run(d)))
ids = list(res[0][1])
v10m = {r["id"]: float(r["prob_model"]) for r in csv.DictReader(open(os.path.join(here, "..", "outputs", "calls.csv")))}
with open(os.path.join(here, "outputs", "attribution_v11.csv"), "w", newline="") as fh:
    w = csv.writer(fh)
    w.writerow(["id", "v1.0 model"] + [r[0] for r in res])
    for k in ids:
        w.writerow([k, v10m[k]] + [round(r[1][k], 3) for r in res])
    w.writerow(["E8 Brent log sd", 0.202] + [r[2]["brent_check"].get("E8_brent_log_sd", "") for r in res])
    w.writerow(["N_eff", 51.3] + [r[2]["effective_independent_bets"] for r in res])
    w.writerow(["hits p10/p90", "34/46"] + ["%d/%d" % (r[2]["hits_p10_p50_p90"][0], r[2]["hits_p10_p50_p90"][2]) for r in res])
for name, p, s in res:
    print(name, s["brent_check"].get("E8_brent_log_sd"), s["effective_independent_bets"], s["hits_p10_p50_p90"])
