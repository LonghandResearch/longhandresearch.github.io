"""Build the cleaned inputs in data/processed/ from data/raw/. Nothing here is typed by hand.

Outputs
  monthly_panel.csv   one row per month, one column per series (monthly averages unless the name ends in _eom)
  consensus.csv       every institutional forecast used in the backtest, with the month it was published
  capex_quarterly.csv quarterly figures of the AI-infrastructure spenders from SEC filings

Run from the repository root:
    python outlook-2027/quant/models/build_processed.py
"""
import csv
import io
import json
import zipfile

import numpy as np
import openpyxl
import pandas as pd
import xlrd

import lib

RAW, OUT = lib.RAW, lib.PROCESSED


def fred(series):
    df = pd.read_csv(RAW / f"fred_{series}.csv")
    s = pd.to_numeric(df.iloc[:, 1], errors="coerce")
    s.index = pd.to_datetime(df.iloc[:, 0])
    return s.dropna()


def monthly(s, how="mean"):
    g = s.groupby(s.index.to_period("M"))
    return g.mean() if how == "mean" else g.last()


def pink():
    ws = openpyxl.load_workbook(RAW / "worldbank_pink_sheet_monthly.xlsx", read_only=True, data_only=True)["Monthly Prices"]
    rows = list(ws.iter_rows(values_only=True))
    head = [str(c).replace("*", "").strip() if c else "" for c in rows[4]]
    want = {"copper": "Copper", "nickel": "Nickel", "aluminium": "Aluminum", "coal_au": "Coal, Australian",
            "gold": "Gold", "palm_oil": "Palm oil"}
    out = {k: {} for k in want}
    for r in rows[6:]:
        if not r or not r[0] or "M" not in str(r[0]):
            continue
        p = pd.Period(str(r[0]).replace("M", "-"), freq="M")
        for k, name in want.items():
            v = r[head.index(name)]
            if isinstance(v, (int, float)):
                out[k][p] = float(v)
    return {k: pd.Series(v) for k, v in out.items()}


def shiller():
    sheet = xlrd.open_workbook(str(RAW / "shiller_ie_data.xls")).sheet_by_name("Data")
    rec = {}
    for i in range(8, sheet.nrows):
        v = sheet.row_values(i)
        if not isinstance(v[0], float):
            continue
        year = int(v[0])
        month = int(round((v[0] - year) * 100))
        p = pd.Period(f"{year}-{month:02d}", freq="M")
        num = lambda x: float(x) if isinstance(x, float) else np.nan  # noqa: E731
        rec[p] = {"spx_avg": num(v[1]), "spx_div": num(v[2]), "spx_eps": num(v[3]), "spx_cape": num(v[12])}
    df = pd.DataFrame.from_dict(rec, orient="index")
    return df


def wsts():
    wb = openpyxl.load_workbook(RAW / "wsts_historical_billings.xlsx", read_only=True, data_only=True)
    rows = list(wb["Monthly Data"].iter_rows(values_only=True))
    year, out = None, {"wsts_world": {}, "wsts_asia": {}}
    names = {"Worldwide": "wsts_world", "Asia Pacific": "wsts_asia"}
    for r in rows:
        if not r or r[0] is None:
            continue
        head = str(r[0]).strip()
        if head.isdigit() and len(head) == 4:
            year = int(head)
            continue
        if year and head in names:
            for m in range(1, 13):
                v = r[m] if m < len(r) else None
                if isinstance(v, str):
                    v = v.replace(",", "").strip()
                try:
                    v = float(v)
                except (TypeError, ValueError):
                    continue
                if v > 0:
                    out[names[head]][pd.Period(f"{year}-{m:02d}", freq="M")] = v
    return {k: pd.Series(v) for k, v in out.items()}


def oni():
    """NOAA ONI: three-month seasons, dated at the middle month."""
    centre = dict(zip("DJF JFM FMA MAM AMJ MJJ JJA JAS ASO SON OND NDJ".split(), range(1, 13)))
    out = {}
    for line in (RAW / "noaa_oni.txt").read_text().split("\n")[1:]:
        f = line.split()
        if len(f) == 4:
            out[pd.Period(f"{int(f[1])}-{centre[f[0]]:02d}", freq="M")] = float(f[3])
    return pd.Series(out)


def twse():
    out = {}
    for line in (RAW / "twse_taiex_daily.jsonl").read_text(encoding="utf-8").splitlines():
        for row in json.loads(line).get("data", []):
            out[pd.Timestamp(row[0].replace("/", "-"))] = float(row[4].replace(",", ""))
    return pd.Series(out).sort_index()


def build_panel():
    cols = {}
    sh = shiller()
    for c in sh.columns:
        cols[c] = sh[c]
    cols["nasdaq_eom"] = monthly(fred("NASDAQCOM"), "last")
    cols["nikkei_eom"] = monthly(fred("NIKKEI225"), "last")
    for cc in ["US", "JP", "KR", "CN", "IN", "ID", "EZ"]:
        cols[f"shares_{cc.lower()}"] = monthly(fred(f"SPASTT01{cc}M661N"))
    cols["brent_avg"] = monthly(fred("MCOILBRENTEU"))
    cols["brent_eom"] = monthly(fred("DCOILBRENTEU"), "last")
    cols["gs10"] = monthly(fred("GS10"))
    cols["ust2y"] = monthly(fred("DGS2"))
    cols["fedfunds"] = monthly(fred("FEDFUNDS"))
    mid = ((fred("DFEDTARU") + fred("DFEDTARL")) / 2).dropna()
    cols["ffr_target_mid_eom"] = monthly(mid, "last")
    cols["ecb_dfr_eom"] = monthly(fred("ECBDFR"), "last")
    # Dollar: the discontinued major-currencies index to 2005, the advanced-economies index from 2006,
    # joined on monthly log changes. A proxy for DXY, which FRED does not carry.
    old, new = monthly(fred("DTWEXM")), monthly(fred("DTWEXAFEGS"))
    chg = pd.concat([np.log(old).diff()[: pd.Period("2006-01", "M")], np.log(new).diff()[pd.Period("2006-02", "M"):]])
    level = np.exp(chg.fillna(0).cumsum())
    cols["dxy_proxy"] = level * (new.iloc[-1] / level.iloc[-1])
    cols["usd_broad"] = monthly(fred("DTWEXBGS"))
    for name, sid in [("usdjpy", "EXJPUS"), ("usdkrw", "EXKOUS"), ("usdtwd", "EXTAUS"), ("usdcny", "EXCHUS"),
                      ("usdinr", "EXINUS"), ("eurusd", "EXUSEU"), ("usdidr", "CCUSMA02IDM618N")]:
        cols[name] = monthly(fred(sid))
    cols.update(pink())
    for name, sid in [("cpi_us", "CPIAUCSL"), ("pcepi", "PCEPI"), ("unrate", "UNRATE"), ("hicp_ez", "CP0000EZ19M086NEST"),
                      ("cpi_id", "IDNCPIALLMINMEI"), ("china_cli", "CHNLOLITOAASTSAM"),
                      ("china_imports", "XTIMVA01CNM667S"), ("china_exports", "XTEXVA01CNM667S"), ("usrec", "USREC")]:
        cols[name] = monthly(fred(sid))
    cols["nfci"] = monthly(fred("NFCI"))
    cols["vix"] = monthly(fred("VIXCLS"))
    cols.update(wsts())
    cols["oni"] = oni()
    cols["bund10y"] = monthly(fred("IRLTLT01DEM156N"))
    cols["jgb10y"] = monthly(fred("IRLTLT01JPM156N"))
    cols["taiex_eom"] = monthly(twse(), "last")
    cols["ust10_eom"] = monthly(fred("DGS10"), "last")       # the grading date is a closing price
    cols["sp500_eom"] = monthly(fred("SP500"), "last")       # FRED keeps ten years
    panel = pd.DataFrame(cols).sort_index()
    panel = panel[panel.index >= pd.Period("1960-01", "M")]
    panel.index.name = "month"
    return panel


def build_consensus():
    rows = []

    def add(source, variable, origin, target, value, kind):
        if isinstance(value, (int, float)) and np.isfinite(value):
            rows.append({"source": source, "variable": variable, "origin": str(origin), "target": str(target),
                         "horizon_months": (target - origin).n, "forecast": float(value), "kind": kind})

    wb = openpyxl.load_workbook(RAW / "phil_livingston_medians.xlsx", read_only=True, data_only=True)
    for sheet, variable in [("SPIF", "spx"), ("TBOND", "us10y_point")]:
        data = list(wb[sheet].iter_rows(values_only=True))
        head = data[0]
        i6, i12 = head.index(f"{sheet}_6M"), head.index(f"{sheet}_12M")
        for r in data[1:]:
            if r[0] is None:
                continue
            origin = pd.Period(r[0], freq="M")
            add("Livingston", variable, origin, origin + 6, r[i6], "level")
            add("Livingston", variable, origin, origin + 12, r[i12], "level")

    wb = openpyxl.load_workbook(RAW / "phil_spf_median_level.xlsx", read_only=True, data_only=True)
    data = list(wb["TBOND"].iter_rows(values_only=True))
    head = data[0]
    release_month = {1: 2, 2: 5, 3: 8, 4: 11}
    for r in data[1:]:
        if r[0] is None:
            continue
        year, q = int(r[0]), int(r[1])
        origin = pd.Period(f"{year}-{release_month[q]:02d}", freq="M")
        for h in range(1, 5):
            tq = pd.Period(f"{year}Q{q}", freq="Q") + h
            add("SPF", "us10y_qavg", origin, tq.asfreq("M", "end"), r[head.index(f"TBOND{h + 2}")], "rate")

    for series, variable in [("FEDTARMD", "ffr_mid"), ("UNRATEMD", "unrate_q4"), ("PCECTPIMD", "pce_q4q4")]:
        for path in sorted((RAW / "sep_vintages").glob(f"{series}_*.csv")):
            vintage = path.stem.split("_", 1)[1]
            origin = pd.Period(vintage[:7], freq="M")
            with open(path, encoding="utf-8") as fh:
                for r in list(csv.reader(fh))[1:]:
                    if r[1] in ("", "."):
                        continue
                    target = pd.Period(f"{r[0][:4]}-12", freq="M")
                    if target > origin or (target == origin and origin.month != 12):
                        add("SEP", variable, origin, target, float(r[1]), "rate")

    steo = json.loads((lib.ROOT.parent / "data" / "steo-vintages-2026-12-07.json").read_text(encoding="utf-8"))
    for vintage, v in steo["vintages"].items():
        origin = pd.Period(vintage, freq="M")
        monthly_fc = {pd.Period(m, freq="M"): x for m, x in v.get("brent", [])}  # Brent starts with mid-2012 issues
        for h in (3, 6, 12):
            if origin + h in monthly_fc:
                add("EIA STEO", "brent", origin, origin + h, monthly_fc[origin + h], "level")

    return pd.DataFrame(rows).sort_values(["variable", "source", "origin", "target"])


# --- SEC filings -----------------------------------------------------------
# which XBRL tags carry each item is defined once, in the fetch script
from fetch_data import SEC_TAGS  # noqa: E402

FLOWS = ["capex", "ocf", "debt_issued", "debt_repaid", "interest", "op_income", "equity_issued", "pref_issued",
         "customer_deposits"]
CONCEPTS = {k: SEC_TAGS[k] for k in FLOWS}
STOCKS = {k: v for k, v in SEC_TAGS.items() if k not in FLOWS}


def facts(tic, tag):
    path = RAW / "sec" / f"{tic}_{tag}.json"
    if not path.exists():
        return []
    return json.loads(path.read_bytes())["units"].get("USD", [])


def quarterly_flow(tic, tags):
    """Discrete quarterly values from cumulative year-to-date facts. Later filings win."""
    ytd = {}
    for tag in tags:
        for f in facts(tic, tag):
            if "start" not in f or f.get("form") not in ("10-Q", "10-K", "10-Q/A", "10-K/A", "S-1", "S-1/A", "424B4"):
                continue
            key = (f["start"], f["end"])
            if key not in ytd or (f["filed"], tag == tags[0]) > (ytd[key][1], ytd[key][2]):
                ytd[key] = (f["val"], f["filed"], tag == tags[0])
    out = {}
    for (start, end), (val, _, _) in ytd.items():
        days = (pd.Timestamp(end) - pd.Timestamp(start)).days
        if days <= 100:
            out[pd.Timestamp(end)] = val
    # de-cumulate 6, 9 and 12 month figures against the preceding cumulative figure with the same start
    by_start = {}
    for (start, end), (val, _, _) in ytd.items():
        by_start.setdefault(start, []).append((pd.Timestamp(end), val))
    for start, items in by_start.items():
        items.sort()
        # A cumulative figure with no three-month fact before it (a company that reports no Q1 line) is kept whole
        # at its own quarter end. The split between quarters is then unknown but every four-quarter sum is right.
        first_end, first_val = items[0]
        span = (first_end - pd.Timestamp(start)).days
        if span > 100 and first_end not in out:
            out[first_end] = first_val
        elif 150 < span < 200 and first_end in out:
            # six months reported, only the second quarter as a three-month fact: the first quarter is the difference
            q1_end = first_end - pd.offsets.MonthEnd(3)
            if q1_end not in out:
                out[q1_end] = first_val - out[first_end]
        for (e0, v0), (e1, v1) in zip(items, items[1:]):
            if 60 <= (e1 - e0).days <= 100 and e1 not in out:
                out[e1] = v1 - v0
    return out


def stock(tic, tags):
    out = {}
    for tag in tags:
        for f in facts(tic, tag):
            end = pd.Timestamp(f["end"])
            if end not in out or (f["filed"], tag == tags[0]) > (out[end][1], out[end][2]):
                out[end] = (f["val"], f["filed"], tag == tags[0])
    return {k: v[0] for k, v in out.items()}


def build_capex():
    rows = []
    for tic in ["MSFT", "GOOGL", "AMZN", "META", "ORCL", "CRWV"]:
        data = {k: quarterly_flow(tic, v) for k, v in CONCEPTS.items()}
        data.update({k: stock(tic, v) for k, v in STOCKS.items()})
        for end in sorted(data["capex"]):
            if end < pd.Timestamp("2010-01-01"):
                continue
            row = {"ticker": tic, "period_end": end.date().isoformat(),
                   "calendar_quarter": str((end - pd.Timedelta(days=20)).to_period("Q"))}
            for k, v in data.items():
                row[k + "_usd_m"] = round(v[end] / 1e6, 1) if end in v else ""
            rows.append(row)
    return pd.DataFrame(rows)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    panel = build_panel()
    panel.to_csv(OUT / "monthly_panel.csv", float_format="%.6g", lineterminator="\n")
    cons = build_consensus()
    cons.to_csv(OUT / "consensus.csv", index=False, lineterminator="\n")
    capex = build_capex()
    capex.to_csv(OUT / "capex_quarterly.csv", index=False, lineterminator="\n")
    print("panel", panel.shape, "| consensus", len(cons), "| capex rows", len(capex))
    print(cons.groupby(["source", "variable"]).origin.agg(["count", "min", "max"]))
    last = panel.apply(lambda s: str(s.last_valid_index()))
    print(last.to_string())


if __name__ == "__main__":
    main()
