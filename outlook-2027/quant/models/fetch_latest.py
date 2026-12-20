"""Take a fresh snapshot of the market, funding and policy series that Stages 4 and 5 report as "latest".

Stages 1 to 3 keep reading the raw files in data/raw/ as they were at the book's data cut, so their outputs do not move.
Stages 4 and 5 read the newer snapshot in data/raw/latest/ when it exists and fall back to data/raw/ otherwise.
Unlike fetch_data.py, this script overwrites its own files: a snapshot is the state of the series on the day it was
taken, and git keeps the earlier ones. Every file gets a row in data/raw/sources.csv with the day it was retrieved.

The Yahoo files keep their provider's terms and are committed with the other price files (see README.md).

    python outlook-2027/quant/models/fetch_latest.py [--missing] [--skip-fred]

--missing takes only the files not yet in data/raw/latest/, to carry on after a provider refused some requests.
"""
import csv
import datetime as dt
import hashlib
import json
import re
import sys
import time

from fetch_data import FRED, RAW, TODAY, get

LATEST = RAW / "latest"
FRED_IDS = ["WALCL", "TREAST", "WSHOMCB", "WRESBAL", "WDTGAL", "WTREGEN", "RRPONTSYD", "WLRRAFOIAL", "WCURCIR", "WMTSECL1",
            "WRBWFRBL", "SWPT", "TLAACBW027SBOG", "GDP", "SOFR", "IORB", "EFFR", "SOFR99", "RPONTSYD", "DFII10", "T10YIE",
            "DGS10", "DGS2", "THREEFYTP10", "NFCI", "ANFCI", "NFCICREDIT", "NFCILEVERAGE", "BAA10Y", "DTWEXBGS",
            "DTWEXAFEGS", "DTWEXEMEGS", "DCOILBRENTEU"]
YAHOO = "https://query1.finance.yahoo.com/v8/finance/chart/{}?range=1y&interval=1d"
YAHOO_SYMBOLS = {"^GSPC": "S&P 500", "^JKSE": "IHSG (Jakarta Composite)",
                 "DX-Y.NYB": "ICE US Dollar Index (DXY)"}
TREASURY = ("https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/2026/all"
            "?type={}&field_tdr_date_value=2026&page&_format=csv")
JISDOR = "https://www.bi.go.id/en/statistik/informasi-kurs/jisdor/default.aspx"
DTS = ("https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/operating_cash_balance"
       "?filter=account_type:eq:Treasury%20General%20Account%20(TGA)%20Closing%20Balance"
       "&sort=-record_date&page%5Bsize%5D=60")


def last_dates(name, data):
    """First and last observation date of a file, when it has them."""
    text = data.decode("utf-8", errors="ignore")
    if name.startswith("latest/treasury_") and name.endswith(".csv"):
        days = sorted(dt.datetime.strptime(r.split(",")[0], "%m/%d/%Y").date().isoformat() for r in text.splitlines()[1:] if r)
        return days[0], days[-1]
    if name.endswith("bi_jisdor.html"):
        days = [dt.datetime.strptime(d, "%d %B %Y").date().isoformat()
                for d in re.findall(r"(\d{1,2} [A-Z][a-z]+ \d{4})\s*</td>\s*<td[^>]*>\s*Rp", text)]
        return (min(days), max(days)) if days else ("", "")
    if name.endswith(".csv"):
        rows = [r for r in text.splitlines()[1:] if r and not r.split(",")[1:] == ["."]]
        return rows[0].split(",")[0], rows[-1].split(",")[0]
    if name.startswith("latest/yahoo_"):
        res = json.loads(text)["chart"]["result"][0]
        stamps = [t for t, c in zip(res["timestamp"], res["indicators"]["quote"][0]["close"]) if c is not None]
        f = lambda t: dt.datetime.fromtimestamp(t, dt.timezone.utc).date().isoformat()  # noqa: E731
        return f(stamps[0]), f(stamps[-1])
    if name.endswith(".json"):
        days = sorted(r["record_date"] for r in json.loads(text)["data"])
        return days[0], days[-1]
    return "", ""


def main():
    LATEST.mkdir(exist_ok=True)
    log_path = RAW / "sources.csv"
    with open(log_path, encoding="utf-8", newline="") as fh:
        log = {r["file"]: r for r in csv.DictReader(fh)}
    jobs = [(f"latest/fred_{i}.csv", FRED + i, f"FRED_{i}_LATEST", "FRED, Federal Reserve Bank of St. Louis",
             f"{i}, snapshot of {TODAY}") for i in FRED_IDS]
    jobs += [(f"latest/yahoo_{s.replace('^', '').replace('=', '').replace('-', '_').replace('.', '_')}_1y.json",
              YAHOO.format(s.replace("^", "%5E").replace("=", "%3D")), "YAHOO_" + s, "Yahoo Finance chart API",
              f"{label}, daily close, one year") for s, label in YAHOO_SYMBOLS.items()]
    jobs += [("latest/treasury_par_yield_2026.csv", TREASURY.format("daily_treasury_yield_curve"), "TREASURY_PAR_YIELD",
              "US Department of the Treasury", "Daily Treasury par yield curve rates, 2026"),
             ("latest/treasury_real_yield_2026.csv", TREASURY.format("daily_treasury_real_yield_curve"),
              "TREASURY_REAL_YIELD", "US Department of the Treasury", "Daily Treasury par real yield curve rates, 2026")]
    jobs += [("latest/nyfed_treasury_operations.html",
              "https://www.newyorkfed.org/markets/domestic-market-operations/monetary-policy-implementation/"
              "treasury-securities/treasury-securities-operational-details", "NYFED_TREASURY_OPERATIONS",
              "Federal Reserve Bank of New York", "Treasury securities operations: planned monthly amounts of reserve "
              "management and reinvestment purchases"),
             ("latest/bi_rate_release_2026-12-16.html",
              "https://www.bi.go.id/en/publikasi/ruang-media/news-release/Pages/sp_2827126.aspx", "BI_RATE_20261216",
              "Bank Indonesia", "Press release of 16 December 2026: BI-Rate raised 25 bps to 6.25%")]
    jobs += [("latest/bi_jisdor.html", JISDOR, "BI_JISDOR", "Bank Indonesia", "JISDOR, the latest fixings printed on the page"),
             ("latest/treasury_dts_tga.json", DTS, "TREASURY_DTS_TGA", "US Treasury Fiscal Data",
              "Daily Treasury Statement, Treasury General Account closing balance")]
    failed = []
    for name, url, series, source, desc in jobs:
        if "--missing" in sys.argv and (RAW / name).exists():
            continue
        if "--skip-fred" in sys.argv and name.startswith("latest/fred_"):
            continue
        try:
            data = get(url, tries=2, timeout=40)
        except RuntimeError as err:                      # a refusal is reported and not worked around
            failed.append((name, str(err)[-80:]))
            print(f"{name:42} NOT TAKEN: {str(err)[-60:]}")
            continue
        finally:
            time.sleep(2)                                # one request every two seconds at most
        (RAW / name).write_bytes(data)
        first, last = last_dates(name, data)
        log[name] = {"series": series, "file": name, "source": source, "description": desc, "url": url, "retrieved": TODAY,
                     "first_obs": first, "last_obs": last, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
        print(f"{name:42} {first:>10} to {last}")
    for path in sorted(LATEST.glob("fred_*.csv")):                # files taken by hand while FRED was refusing a script
        name = "latest/" + path.name
        if name not in log:
            data = path.read_bytes()
            first, last = last_dates(name, data)
            log[name] = {"series": f"FRED_{path.stem[5:]}_LATEST", "file": name, "source": "FRED, Federal Reserve Bank of St. Louis",
                         "description": f"{path.stem[5:]}, one polite request answered from FRED's cache",
                         "url": FRED + path.stem[5:], "retrieved": dt.date.fromtimestamp(path.stat().st_mtime).isoformat(),
                         "first_obs": first, "last_obs": last, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    with open(log_path, "w", encoding="utf-8", newline="") as fh:
        cols = ["series", "file", "source", "description", "url", "retrieved", "first_obs", "last_obs", "bytes", "sha256"]
        w = csv.DictWriter(fh, fieldnames=cols, lineterminator="\n")
        w.writeheader()
        for k in sorted(log):
            w.writerow(log[k])
    print(f"{len(log)} files logged, {len(failed)} not taken")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
