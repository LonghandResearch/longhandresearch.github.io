"""Download the source data used by the quant scripts into data/raw/ and record it in data/raw/sources.csv.

A file that already exists is never overwritten: raw data stays exactly as downloaded. To take a newer copy,
delete the file (git keeps the old one) and run again.

Run from the repository root:
    python outlook-2027/quant/models/fetch_data.py
"""
import csv
import datetime as dt
import hashlib
import io
import json
import pathlib
import sys
import time
import urllib.request
import zipfile

RAW = pathlib.Path(__file__).resolve().parents[1] / "data" / "raw"
UA = "LonghandResearch-quant/1.0 (research script)"
TODAY = dt.date.today().isoformat()

FRED = "https://fred.stlouisfed.org/graph/fredgraph.csv?id="
ALFRED = "https://alfred.stlouisfed.org/graph/alfredgraph.csv?id={}&vintage_date={}"

# id -> (description, unit)
FRED_SERIES = {
    "MCOILBRENTEU": ("Brent spot, monthly average", "USD/bbl"),
    "DCOILBRENTEU": ("Brent spot, daily", "USD/bbl"),
    "GS10": ("US 10-year Treasury yield, monthly average", "%"),
    "DGS10": ("US 10-year Treasury yield, daily", "%"),
    "DGS2": ("US 2-year Treasury yield, daily", "%"),
    "FEDFUNDS": ("Effective federal funds rate, monthly average", "%"),
    "DFEDTARU": ("Federal funds target range, upper limit", "%"),
    "DFEDTARL": ("Federal funds target range, lower limit", "%"),
    "ECBDFR": ("ECB deposit facility rate", "%"),
    "DTWEXBGS": ("Nominal broad US dollar index, daily (2006 on)", "index"),
    "DTWEXAFEGS": ("Nominal advanced foreign economies US dollar index, daily", "index"),
    "DTWEXM": ("Nominal major currencies US dollar index, daily (discontinued 2019)", "index"),
    "EXJPUS": ("Japanese yen per US dollar, monthly", "JPY/USD"),
    "EXKOUS": ("Korean won per US dollar, monthly", "KRW/USD"),
    "EXTAUS": ("New Taiwan dollar per US dollar, monthly", "TWD/USD"),
    "EXCHUS": ("Chinese yuan per US dollar, monthly", "CNY/USD"),
    "EXINUS": ("Indian rupee per US dollar, monthly", "INR/USD"),
    "EXUSEU": ("US dollars per euro, monthly", "USD/EUR"),
    "CCUSMA02IDM618N": ("Indonesian rupiah per US dollar, monthly average (OECD)", "IDR/USD"),
    "DEXINUS": ("Indian rupee per US dollar, daily", "INR/USD"),
    "NASDAQCOM": ("Nasdaq Composite, daily close", "index"),
    "NIKKEI225": ("Nikkei 225, daily close", "index"),
    "SPASTT01USM661N": ("OECD share price index, United States, monthly average", "index 2015=100"),
    "SPASTT01JPM661N": ("OECD share price index, Japan, monthly average", "index 2015=100"),
    "SPASTT01KRM661N": ("OECD share price index, Korea, monthly average", "index 2015=100"),
    "SPASTT01CNM661N": ("OECD share price index, China, monthly average", "index 2015=100"),
    "SPASTT01INM661N": ("OECD share price index, India, monthly average", "index 2015=100"),
    "SPASTT01IDM661N": ("OECD share price index, Indonesia, monthly average", "index 2015=100"),
    "SPASTT01EZM661N": ("OECD share price index, Euro area, monthly average", "index 2015=100"),
    "CPIAUCSL": ("US CPI, all urban consumers, seasonally adjusted", "index"),
    "PCEPI": ("US PCE price index", "index"),
    "UNRATE": ("US unemployment rate", "%"),
    "CP0000EZ19M086NEST": ("Euro area HICP, all items", "index"),
    "IDNCPIALLMINMEI": ("Indonesia CPI, all items (OECD)", "index"),
    "CHNLOLITOAASTSAM": ("OECD composite leading indicator, China, amplitude adjusted", "index, 100 = trend"),
    "XTIMVA01CNM667S": ("China goods imports, value, seasonally adjusted (OECD)", "USD"),
    "XTEXVA01CNM667S": ("China goods exports, value, seasonally adjusted (OECD)", "USD"),
    "NFCI": ("Chicago Fed National Financial Conditions Index, weekly", "index"),
    "VIXCLS": ("CBOE VIX, daily close", "index"),
    "USREC": ("NBER recession indicator", "0/1"),
    "BAMLH0A0HYM2": ("ICE BofA US high yield option-adjusted spread (FRED keeps about three years)", "%"),
    "BAMLC0A0CM": ("ICE BofA US corporate (investment grade) option-adjusted spread", "%"),
    "BAMLH0A3HYC": ("ICE BofA US CCC and lower option-adjusted spread", "%"),
    "BAMLC0A4CBBB": ("ICE BofA US BBB option-adjusted spread", "%"),
    "WALCL": ("Federal Reserve total assets, weekly", "USD m"),
    "BAA10Y": ("Moody's Baa corporate yield less 10-year Treasury", "%"),
    "AAA10Y": ("Moody's Aaa corporate yield less 10-year Treasury", "%"),
    "DRTSCILM": ("SLOOS: net share of banks tightening C&I standards, large and medium firms", "%"),
    "DRTSCIS": ("SLOOS: net share of banks tightening C&I standards, small firms", "%"),
    "DRSDCILM": ("SLOOS: net share of banks reporting stronger C&I demand, large and medium firms", "%"),
    "DRBLACBS": ("Delinquency rate on business loans, all commercial banks", "%"),
    "CORBLACBS": ("Charge-off rate on business loans, all commercial banks", "%"),
    "DRCRELEXFACBS": ("Delinquency rate on commercial real estate loans excluding farmland", "%"),
    "LNFACBW027NBOG": ("Loans to nondepository financial institutions, all commercial banks, weekly", "USD bn"),
    "TOTLL": ("Loans and leases, all commercial banks, weekly", "USD bn"),
    "NFCICREDIT": ("Chicago Fed NFCI credit subindex", "index"),
    "NFCILEVERAGE": ("Chicago Fed NFCI leverage subindex", "index"),
    "GFDEGDQ188S": ("US federal debt, total public debt as share of GDP", "%"),
    "FYFSGDA188S": ("US federal surplus or deficit as share of GDP", "%"),
    "FYOIGDA188S": ("US federal interest outlays, gross of interest received, as share of GDP", "%"),
    "SP500": ("S&P 500, daily close (FRED keeps ten years)", "index"),
    "NCBEILQ027S": ("US nonfinancial corporate equities, market value (flow of funds)", "USD m"),
    "BCNSDODNS": ("US nonfinancial corporate business debt securities and loans", "USD bn"),
    "IRLTLT01DEM156N": ("Germany 10-year government bond yield, monthly (OECD)", "%"),
    "IRLTLT01JPM156N": ("Japan 10-year government bond yield, monthly (OECD)", "%"),
    # Stage 5, liquidity
    "WRESBAL": ("Reserve balances with Federal Reserve Banks, weekly average", "USD m"),
    "WTREGEN": ("Treasury General Account, weekly average", "USD m"),
    "WDTGAL": ("Treasury General Account, Wednesday level", "USD m"),
    "RRPONTSYD": ("Overnight reverse repurchase agreements, daily", "USD bn"),
    "WLRRAFOIAL": ("Reverse repurchase agreements with foreign official accounts, Wednesday level", "USD m"),
    "TREAST": ("Federal Reserve holdings of Treasury securities, Wednesday level", "USD m"),
    "WSHOMCB": ("Federal Reserve holdings of mortgage-backed securities, Wednesday level", "USD m"),
    "SOFR": ("Secured overnight financing rate", "%"),
    "SOFR99": ("SOFR, 99th percentile", "%"),
    "IORB": ("Interest rate on reserve balances", "%"),
    "EFFR": ("Effective federal funds rate, daily", "%"),
    "RPONTSYD": ("Overnight repurchase agreements bought by the Federal Reserve, Treasury collateral", "USD bn"),
    "SWPT": ("Central bank liquidity swaps, Wednesday level", "USD m"),
    "WMTSECL1": ("Marketable securities held in custody for foreign official accounts, Wednesday level", "USD m"),
    "ANFCI": ("Chicago Fed Adjusted National Financial Conditions Index, weekly", "index"),
    "DFII10": ("US 10-year TIPS yield, daily", "%"),
    "T10YIE": ("US 10-year breakeven inflation rate, daily", "%"),
    "THREEFYTP10": ("Kim-Wright 10-year term premium, daily", "%"),
    "GDP": ("US gross domestic product, quarterly, annualised", "USD bn"),
    "TLAACBW027SBOG": ("Total assets, all commercial banks in the US, weekly", "USD bn"),
    "DTWEXEMEGS": ("Nominal emerging market economies US dollar index, daily", "index"),
    "WCURCIR": ("Currency in circulation, weekly", "USD bn"),
    "WRBWFRBL": ("Reserve balances with Federal Reserve Banks, Wednesday level", "USD m"),
}
SEP_DATES = [
    # Summary of Economic Projections release dates (FOMC meetings with projections)
    "2012-03-13", "2012-06-20", "2012-09-13", "2012-12-12", "2013-03-20", "2013-06-19", "2013-09-18", "2013-12-18",
    "2014-03-19", "2014-06-18", "2014-09-17", "2014-12-17", "2015-03-18", "2015-06-17", "2015-09-17", "2015-12-16",
    "2016-03-16", "2016-06-15", "2016-09-21", "2016-12-14", "2017-03-15", "2017-06-14", "2017-09-20", "2017-12-13",
    "2018-03-21", "2018-06-13", "2018-09-26", "2018-12-19", "2019-03-20", "2019-06-19", "2019-09-18", "2019-12-11",
    "2020-06-10", "2020-09-16", "2020-12-16", "2021-03-17", "2021-06-16", "2021-09-22", "2021-12-15",
    "2022-03-16", "2022-06-15", "2022-09-21", "2022-12-14", "2023-03-22", "2023-06-14", "2023-09-20", "2023-12-13",
    "2024-03-20", "2024-06-12", "2024-09-18", "2024-12-18", "2025-03-19", "2025-06-18", "2025-09-17", "2025-12-10",
]
SEP_SERIES = {"FEDTARMD": "SEP median federal funds rate projection", "UNRATEMD": "SEP median unemployment projection",
              "PCECTPIMD": "SEP median PCE inflation projection"}

PHIL = "https://www.philadelphiafed.org/-/media/FRBP/Assets/Surveys-And-Data/"
OTHER = [
    # series id, file name, URL, source, description
    ("WB_PINK", "worldbank_pink_sheet_monthly.xlsx",
     "https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx",
     "World Bank Commodity Markets (Pink Sheet)", "Monthly commodity prices: Brent, coal, copper, nickel, aluminium, gold, palm oil and others"),
    ("NOAA_ONI", "noaa_oni.txt", "https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt",
     "NOAA Climate Prediction Center", "Oceanic Nino Index, three-month running mean SST anomaly, Nino 3.4"),
    ("WSTS_BILLINGS", "wsts_historical_billings.xlsx",
     "https://www.wsts.org/esraCMS/extension/media/f/WST/7923/WSTS-Historical-Billings-Report-Oct_2026.xlsx",
     "World Semiconductor Trade Statistics", "Monthly semiconductor billings by region to October 2026"),
    ("SPF_MEDIAN_LEVEL", "phil_spf_median_level.xlsx",
     PHIL + "survey-of-professional-forecasters/historical-data/medianLevel.xlsx",
     "Federal Reserve Bank of Philadelphia, Survey of Professional Forecasters", "Median forecasts, levels"),
    ("SPF_RELEASE_DATES", "phil_spf_release_dates.txt",
     PHIL + "survey-of-professional-forecasters/spf-release-dates.txt",
     "Federal Reserve Bank of Philadelphia", "Survey deadline and release dates"),
    ("LIV_MEDIANS", "phil_livingston_medians.xlsx", PHIL + "livingston-survey/historical-data/medians.xlsx",
     "Federal Reserve Bank of Philadelphia, Livingston Survey", "Median forecasts, semiannual"),
    ("LIV_SPI", "phil_livingston_spi_medians.xls", PHIL + "livingston-survey/historical-data/SPI_Medians.xls",
     "Federal Reserve Bank of Philadelphia, Livingston Survey", "Median stock price index (S&P 500) forecasts"),
    ("SHILLER", "shiller_ie_data.xls", "https://img1.wsimg.com/blobby/go/e5e77e0b-59d1-44d9-ab25-4763ac982e53/downloads/0d0587e6-7cac-4f90-aca1-314aab25f4ae/ie_data.xls",
     "Robert J. Shiller, online data (file linked from shillerdata.com)", "S&P composite price, earnings, dividends, CPI and CAPE, monthly from 1871"),
    ("FED_EBP", "fed_excess_bond_premium.csv", "https://www.federalreserve.gov/econres/notes/feds-notes/ebp_csv.csv",
     "Federal Reserve Board, FEDS Notes (Gilchrist-Zakrajsek)", "GZ credit spread and excess bond premium, monthly from 1973"),
    ("USDA_PSD_OILSEEDS", "usda_psd_oilseeds.zip",
     "https://apps.fas.usda.gov/psdonline/downloads/psd_oilseeds_csv.zip",
     "USDA Foreign Agricultural Service, PSD Online", "Oilseed and vegetable oil production by country and market year"),
]
SEC_CIK = {"MSFT": "0000789019", "GOOGL": "0001652044", "AMZN": "0001018724", "META": "0001326801",
           "ORCL": "0001341439", "CRWV": "0001769628"}
SEC_TAGS = {
    "capex": ["PaymentsToAcquirePropertyPlantAndEquipment", "PaymentsToAcquireProductiveAssets"],
    "ocf": ["NetCashProvidedByUsedInOperatingActivities"],
    "debt_issued": ["ProceedsFromIssuanceOfLongTermDebt", "ProceedsFromDebtNetOfIssuanceCosts",
                    "ProceedsFromIssuanceOfDebt", "ProceedsFromIssuanceOfSeniorLongTermDebt"],
    "debt_repaid": ["RepaymentsOfLongTermDebt", "RepaymentsOfDebt", "RepaymentsOfDebtAndCapitalLeaseObligations",
                    "RepaymentsOfDebtMaturingInMoreThanThreeMonths"],
    "lt_debt": ["LongTermDebtNoncurrent", "LongTermDebt", "LongTermNotesAndLoans"],
    "debt_current": ["LongTermDebtCurrent", "NotesPayableCurrent"],
    "debt_face": ["DebtInstrumentCarryingAmount"],
    "due_12m": ["LongTermDebtMaturitiesRepaymentsOfPrincipalInNextTwelveMonths"],
    "due_y2": ["LongTermDebtMaturitiesRepaymentsOfPrincipalInYearTwo"],
    "due_y3": ["LongTermDebtMaturitiesRepaymentsOfPrincipalInYearThree"],
    "due_y4": ["LongTermDebtMaturitiesRepaymentsOfPrincipalInYearFour"],
    "due_y5": ["LongTermDebtMaturitiesRepaymentsOfPrincipalInYearFive"],
    "purchase_oblig": ["UnrecordedUnconditionalPurchaseObligationBalanceSheetAmount"],
    "equity_issued": ["ProceedsFromIssuanceOfCommonStock"],
    "pref_issued": ["ProceedsFromIssuanceOfConvertiblePreferredStock"],
    "customer_deposits": ["ProceedsFromDepositsFromCustomers"],
    "lease_liab": ["OperatingLeaseLiabilityNoncurrent"],
    "interest": ["InterestExpense", "InterestExpenseNonoperating", "InterestExpenseDebt"],
    "op_income": ["OperatingIncomeLoss"],
    "cash": ["CashAndCashEquivalentsAtCarryingValue"],
    "st_invest": ["MarketableSecuritiesCurrent", "ShortTermInvestments"],
}


def get(url, tries=3, timeout=90):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            err = e
            if getattr(e, "code", None) == 404:
                break
            time.sleep(2 * (i + 1))
    raise RuntimeError(f"{url}: {err}")


TWSE = "https://www.twse.com.tw/rwd/en/TAIEX/MI_5MINS_HIST?response=json&date={}01"
TWSE_FILE = "twse_taiex_daily.jsonl"


def fetch_twse(log):
    """TAIEX daily history, one exchange response per month, each kept verbatim on its own line."""
    path = RAW / TWSE_FILE
    if not path.exists():
        lines = []
        month = dt.date(2004, 1, 1)
        while month <= dt.date.today():
            data = get(TWSE.format(month.strftime("%Y%m")))
            lines.append(data.decode("utf-8").strip().replace("\r", "").replace("\n", ""))
            month = (month + dt.timedelta(days=32)).replace(day=1)
            time.sleep(0.35)
        path.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    elif TWSE_FILE in log:
        return
    data = path.read_bytes()
    days = [row[0] for ln in data.decode("utf-8").splitlines() for row in json.loads(ln).get("data", [])]
    log[TWSE_FILE] = {"series": "TWSE_TAIEX", "file": TWSE_FILE, "source": "Taiwan Stock Exchange",
                      "description": "TAIEX daily open, high, low and close", "url": TWSE.format("YYYYMM"),
                      "retrieved": TODAY, "first_obs": days[0], "last_obs": days[-1], "bytes": len(data),
                      "sha256": hashlib.sha256(data).hexdigest()}


def fred_span(data):
    rows = list(csv.reader(io.StringIO(data.decode("utf-8"))))[1:]
    dates = [r[0] for r in rows if len(r) > 1 and r[1] not in ("", ".")]
    return (dates[0], dates[-1]) if dates else ("", "")


def span_of(series, data):
    """First and last observation in the file, where the format allows it."""
    try:
        if series.startswith(("FRED_", "SEP_")):
            return fred_span(data)
        if series == "NOAA_ONI":
            lines = data.decode("ascii").split("\n")[1:]
            rows = [ln.split() for ln in lines if ln.strip()]
            return (f"{rows[0][0]} {rows[0][1]}", f"{rows[-1][0]} {rows[-1][1]}")
        if series.startswith("SEC_"):
            facts = json.loads(data)["units"]["USD"]
            ends = sorted(f["end"] for f in facts)
            return (ends[0], ends[-1])
        import openpyxl
        if series == "WB_PINK":
            ws = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)["Monthly Prices"]
            d = [str(r[0]) for r in ws.iter_rows(values_only=True) if r[0] and str(r[0])[:1] in "12" and "M" in str(r[0])]
            return (d[0], d[-1])
        if series in ("SPF_MEDIAN_LEVEL", "LIV_MEDIANS"):
            wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
            rows = list(wb[wb.sheetnames[0]].iter_rows(values_only=True))[1:]
            rows = [r for r in rows if r and r[0] is not None]
            if series == "LIV_MEDIANS":
                return (str(rows[0][0])[:10], str(rows[-1][0])[:10])
            return (f"{rows[0][0]}Q{rows[0][1]}", f"{rows[-1][0]}Q{rows[-1][1]}")
    except Exception as e:  # noqa: BLE001
        print("  span not parsed for", series, e, file=sys.stderr)
    return ("", "")


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    log_path = RAW / "sources.csv"
    log = {}
    if log_path.exists():
        with open(log_path, encoding="utf-8", newline="") as fh:
            log = {r["file"]: r for r in csv.DictReader(fh)}

    jobs = [(f"FRED_{k}", f"fred_{k}.csv", FRED + k, "FRED, Federal Reserve Bank of St. Louis", f"{d} [{u}]")
            for k, (d, u) in FRED_SERIES.items()]
    for k, desc in SEP_SERIES.items():
        jobs += [(f"SEP_{k}_{d}", f"sep_vintages/{k}_{d}.csv", ALFRED.format(k, d), "ALFRED (FOMC projections vintage)",
                  f"{desc}, as published on {d}") for d in SEP_DATES]
    jobs += OTHER
    for tic, cik in SEC_CIK.items():
        for item, tags in SEC_TAGS.items():
            for tag in tags:
                jobs.append((f"SEC_{tic}_{tag}", f"sec/{tic}_{tag}.json",
                             f"https://data.sec.gov/api/xbrl/companyconcept/CIK{cik}/us-gaap/{tag}.json",
                             "SEC EDGAR XBRL company concept API", f"{tic} {item} ({tag})"))

    failed = []
    for series, name, url, source, desc in jobs:
        path = RAW / name
        if path.exists() and name in log:
            continue
        if not path.exists():
            try:
                data = get(url)
            except RuntimeError as e:
                failed.append((series, str(e)))
                continue
            if data[:200].lstrip().lower().startswith((b"<!doctype", b"<html")):
                failed.append((series, "returned an HTML page, not data"))
                continue
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
            time.sleep(0.15)
        data = path.read_bytes()
        first, last = span_of(series, data)
        log[name] = {"series": series, "file": name, "source": source, "description": desc, "url": url,
                     "retrieved": TODAY, "first_obs": first, "last_obs": last,
                     "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}

    try:
        fetch_twse(log)
    except RuntimeError as e:
        failed.append(("TWSE_TAIEX", str(e)))

    with open(log_path, "w", encoding="utf-8", newline="") as fh:
        cols = ["series", "file", "source", "description", "url", "retrieved", "first_obs", "last_obs", "bytes", "sha256"]
        w = csv.DictWriter(fh, fieldnames=cols, lineterminator="\n")
        w.writeheader()
        for k in sorted(log):
            w.writerow(log[k])
    print(f"{len(log)} files logged in {log_path}")
    for s, e in failed:
        print("NOT FETCHED", s, "|", e[:160])


if __name__ == "__main__":
    main()
