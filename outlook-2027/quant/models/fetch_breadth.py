"""Download the source data for Stage 4 (earnings revisions and market breadth).

Same rules as fetch_data.py: a file that exists is never overwritten, and every file gets a row in data/raw/sources.csv.
Bulk responses are kept verbatim, one per line, in gzip files.

The price and holdings files (Yahoo, State Street) keep their providers' terms and are committed separately so they
can be dropped before the branch is pushed. See README.md.

Company-level analyst revision counts were tried from Nasdaq's analyst pages and are not part of the data: the service
refused further requests, and the script does not try again or work around the refusal.

    python outlook-2027/quant/models/fetch_breadth.py
"""
import csv
import datetime as dt
import gzip
import hashlib
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor

from fetch_data import RAW, TODAY, get

HOLDINGS = "https://www.ssga.com/library-content/products/fund-data/etfs/us/holdings-daily-us-en-spy.xlsx"
WIKI = "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies"
SPARK = "https://query1.finance.yahoo.com/v7/finance/spark?symbols={}&range=5y&interval=1d"
CHART = "https://query1.finance.yahoo.com/v8/finance/chart/{}?range=max&interval=1mo"
CONCEPT = "https://data.sec.gov/api/xbrl/companyconcept/CIK{:010d}/us-gaap/{}.json"
EARNINGS_TAGS = ["NetIncomeLoss", "ProfitLoss", "NetIncomeLossAvailableToCommonStockholdersBasic",
                 "OperatingIncomeLoss", "NonoperatingIncomeExpense"]
INDEXES = ["^GSPC", "^SPXEW"]


def gz_write(path, lines):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "wb") as fh, gzip.GzipFile(filename="", fileobj=fh, mode="wb", mtime=0) as z:
        z.write(("\n".join(lines) + "\n").encode("utf-8"))


def gz_lines(path):
    with gzip.open(path, "rt", encoding="utf-8") as fh:
        return [ln for ln in fh.read().split("\n") if ln]


def entry(name, series, source, description, url, first="", last=""):
    data = (RAW / name).read_bytes()
    retrieved = dt.date.fromtimestamp((RAW / name).stat().st_mtime).isoformat()      # the day the file was saved
    return {"series": series, "file": name, "source": source, "description": description, "url": url,
            "retrieved": retrieved, "first_obs": first, "last_obs": last, "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest()}


def holdings_tickers():
    import openpyxl
    rows = list(openpyxl.load_workbook(RAW / "ssga_spy_holdings.xlsx", read_only=True, data_only=True).worksheets[0]
                .iter_rows(values_only=True))
    head = next(i for i, r in enumerate(rows) if r and r[0] == "Name")
    out = []
    for r in rows[head + 1:]:
        if not r or not r[1]:
            break
        ticker = str(r[1]).strip()
        if ticker != "-" and re.fullmatch(r"[A-Z]{1,5}(\.[A-Z])?", ticker):
            out.append(ticker)
    return out, str(rows[2][1])


def fetch_sec(tickers, log):
    """Every reported value of net income, operating income and non-operating income of each member, from the SEC.
    A company that does not use a tag has no line for it. The SEC allows ten requests a second."""
    from breadth import members
    held = members()[0]
    ciks = sorted({int(c) for c in held.cik if c})
    for tag in EARNINGS_TAGS:
        name = f"sec_{tag}.jsonl.gz"
        path = RAW / name
        if path.exists() and name in log:
            continue
        if not path.exists():
            def one(cik):
                try:
                    body = get(CONCEPT.format(cik, tag), tries=3, timeout=60).decode("utf-8")
                    return cik, body.replace("\r", "").replace("\n", "")
                except RuntimeError:
                    return cik, None
                finally:
                    time.sleep(0.5)

            with ThreadPoolExecutor(max_workers=4) as pool:
                got = dict(pool.map(one, ciks))
            gz_write(path, [got[c] for c in ciks if got[c]])
            print(f"  {name}: {sum(bool(v) for v in got.values())} of {len(ciks)} companies report this tag", flush=True)
        log[name] = entry(name, f"SEC_{tag}", "SEC EDGAR XBRL company concept API",
                          f"{tag} of each S&P 500 company, all filings", CONCEPT.format(0, tag).replace("0000000000", "<ten-digit CIK>"))


def main():
    log_path = RAW / "sources.csv"
    with open(log_path, encoding="utf-8", newline="") as fh:
        log = {r["file"]: r for r in csv.DictReader(fh)}

    for name, url, series, source, desc in [
            ("ssga_spy_holdings.xlsx", HOLDINGS, "SPY_HOLDINGS", "State Street SPDR S&P 500 ETF Trust",
             "Daily holdings and weights of SPY"),
            ("wikipedia_sp500.html", WIKI, "SP500_CONSTITUENTS", "Wikipedia, List of S&P 500 companies",
             "Ticker, GICS sector and SEC CIK of each constituent")]:
        path = RAW / name
        if not path.exists():
            path.write_bytes(get(url))
            log.pop(name, None)                       # a file taken now gets a new row
        if name not in log:
            log[name] = entry(name, series, source, desc, url)

    tickers, as_of = holdings_tickers()
    log["ssga_spy_holdings.xlsx"]["last_obs"] = as_of.replace("As of ", "")
    print(len(tickers), "tickers,", as_of)

    fetch_sec(tickers, log)

    symbols = [t.replace(".", "-") for t in tickers] + INDEXES
    price_file = "yahoo_sp500_close_5y.jsonl.gz"
    if not (RAW / price_file).exists():
        log.pop(price_file, None)
        lines = []
        for i in range(0, len(symbols), 20):
            batch = ",".join(s.replace("^", "%5E") for s in symbols[i:i + 20])
            lines.append(get(SPARK.format(batch)).decode("utf-8").replace("\n", ""))
            time.sleep(0.5)
        gz_write(RAW / price_file, lines)
    if price_file not in log:
        log[price_file] = entry(price_file, "YAHOO_SP500_CLOSE", "Yahoo Finance chart API (spark)",
                                "Daily split-adjusted closes, five years, S&P 500 constituents as of the holdings date, "
                                "S&P 500 and S&P 500 Equal Weight indexes", SPARK.format("..."))

    for t in ["RSP", "SPY"]:
        name = f"yahoo_{t}_monthly.json"
        if not (RAW / name).exists():
            (RAW / name).write_bytes(get(CHART.format(t)))
            log.pop(name, None)
        if name not in log:
            log[name] = entry(name, f"YAHOO_{t}", "Yahoo Finance chart API",
                              f"{t} monthly close and dividend-adjusted close since listing", CHART.format(t))

    with open(log_path, "w", encoding="utf-8", newline="") as fh:
        cols = ["series", "file", "source", "description", "url", "retrieved", "first_obs", "last_obs", "bytes", "sha256"]
        w = csv.DictWriter(fh, fieldnames=cols, lineterminator="\n")
        w.writeheader()
        for k in sorted(log):
            w.writerow(log[k])
    print(f"{len(log)} files logged")


if __name__ == "__main__":
    main()
