"""Download the non-FRED source data for Stage 5 (liquidity). The FRED series are listed in fetch_data.py.

Same rules as fetch_data.py: a file that exists is never overwritten, and every file gets a row in data/raw/sources.csv.

    python outlook-2027/quant/models/fetch_data.py
    python outlook-2027/quant/models/fetch_liquidity.py
"""
import csv
import hashlib

from fetch_data import RAW, TODAY, get

FED = "https://www.federalreserve.gov/newsevents/pressreleases/"
BIS = "https://stats.bis.org/api/v1/data/WS_GLI/{}/all?format=csv&startPeriod=2000-Q1"
MSPD = ("https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/debt/mspd/mspd_table_1"
        "?filter=security_type_desc:eq:Total%20Marketable&sort=record_date&page%5Bsize%5D=1000")
FILES = [  # file, url, series, source, description
    ("fomc_statement_2026-12-09.html", FED + "monetary20261209a.htm", "FOMC_STATEMENT_20261209",
     "Federal Reserve Board", "FOMC statement of 9 December 2026"),
    ("fomc_implementation_2026-12-09.html", FED + "monetary20261209a1.htm", "FOMC_IMPLEMENTATION_20261209",
     "Federal Reserve Board", "Implementation note of 9 December 2026"),
    ("fomc_projections_2026-12-09.csv",
     "https://alfred.stlouisfed.org/graph/alfredgraph.csv?id=FEDTARMD&vintage_date=2026-12-09",
     "SEP_FEDTARMD_2026-12-09", "ALFRED (FOMC projections vintage)",
     "Median federal funds rate projection published 9 December 2026"),
    ("treasury_borrowing_2026-11-02.html", "https://home.treasury.gov/news/press-releases/sb0675/",
     "TREASURY_BORROWING_20261102", "US Department of the Treasury", "Marketable borrowing estimates, 2 November 2026"),
    ("treasury_refunding_2026-11-04.html", "https://home.treasury.gov/news/press-releases/sb0678",
     "TREASURY_REFUNDING_20261104", "US Department of the Treasury", "Quarterly refunding statement, 4 November 2026"),
    ("treasury_mspd_marketable.json", MSPD, "TREASURY_MSPD_MARKETABLE", "US Treasury Fiscal Data",
     "Total marketable debt outstanding, month end"),
    ("djppr_nonresident_sbn_2026.pdf",
     "https://api-djppr.kemenkeu.go.id/web/api/v1/media/D6D3E821-39C3-4B9C-BE9F-FBEF93895A73", "DJPPR_SBN_NONRESIDENT",
     "DJPPR, Ministry of Finance of Indonesia", "Tradable government securities held by non-residents, monthly 2026"),
    ("bis_gli_usd_nonus.csv", BIS.format("Q.USD.3P.N.A.I.B.USD"), "BIS_GLI_USD_NONUS", "BIS global liquidity indicators",
     "US dollar credit to non-bank borrowers outside the United States, amounts"),
    ("bis_gli_usd_nonus_yoy.csv", BIS.format("Q.USD.3P.N.A.I.B.771"), "BIS_GLI_USD_NONUS_YOY",
     "BIS global liquidity indicators", "The same, annual growth"),
    ("bis_gli_usd_eme.csv", BIS.format("Q.USD.4T.N.A.I.B.USD"), "BIS_GLI_USD_EME", "BIS global liquidity indicators",
     "US dollar credit to non-bank borrowers in emerging market economies, amounts"),
    ("bis_gli_usd_eme_yoy.csv", BIS.format("Q.USD.4T.N.A.I.B.771"), "BIS_GLI_USD_EME_YOY",
     "BIS global liquidity indicators", "The same, annual growth"),
]


def main():
    log_path = RAW / "sources.csv"
    with open(log_path, encoding="utf-8", newline="") as fh:
        log = {r["file"]: r for r in csv.DictReader(fh)}
    for name, url, series, source, desc in FILES:
        path = RAW / name
        if not path.exists():
            path.write_bytes(get(url))
        if name not in log:
            data = path.read_bytes()
            log[name] = {"series": series, "file": name, "source": source, "description": desc, "url": url,
                         "retrieved": TODAY, "first_obs": "", "last_obs": "", "bytes": len(data),
                         "sha256": hashlib.sha256(data).hexdigest()}
    with open(log_path, "w", encoding="utf-8", newline="") as fh:
        cols = ["series", "file", "source", "description", "url", "retrieved", "first_obs", "last_obs", "bytes", "sha256"]
        w = csv.DictWriter(fh, fieldnames=cols, lineterminator="\n")
        w.writeheader()
        for k in sorted(log):
            w.writerow(log[k])
    print(f"{len(log)} files logged")


if __name__ == "__main__":
    main()
