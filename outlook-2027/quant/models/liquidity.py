"""Stage 5: global liquidity and financial conditions.

Fed balance sheet and plumbing, reserves to March 2027, Treasury supply, financial conditions, dollar funding and
dollar credit, the measured links from liquidity to asset prices and to the rupiah and IHSG, and one diffusion reading.

    python outlook-2027/quant/models/liquidity.py
"""
import html
import io
import json
import re

import numpy as np
import pandas as pd
from scipy import stats

import build_processed as bp
import lib

RAW, OUT = lib.RAW, lib.OUTPUTS / "stage5"
INPUTS = RAW / "report_inputs"
BOOK_CUT = "2026-12-11"        # the data cut of the book and of Stages 1 to 3
CUT = "2026-12-18"             # the last close, and the date of the newest files in data/raw/latest/
LATEST = RAW / "latest"
TREASURY_FILE = {"DGS10": ("treasury_par_yield_2026.csv", "10 Yr"), "DFII10": ("treasury_real_yield_2026.csv", "10 YR")}
summary = []


def note(section, metric, value, unit, as_of, kind, source):
    summary.append({"section": section, "metric": metric, "value": value, "unit": unit, "as_of": as_of,
                    "kind": kind, "source": source})


def read_fred(path):
    df = pd.read_csv(path)
    s = pd.to_numeric(df.iloc[:, 1], errors="coerce")
    s.index = pd.to_datetime(df.iloc[:, 0])
    return s.dropna()


def fred(series, until=CUT):
    """A FRED series from the newest file held. Where FRED would not answer a request for a newer file, the 10-year
    yields (which are the Treasury's own series) are extended from the Treasury's published curves."""
    path = LATEST / f"fred_{series}.csv"
    s = read_fred(path) if path.exists() else bp.fred(series)
    if series in TREASURY_FILE and (LATEST / TREASURY_FILE[series][0]).exists():
        file, column = TREASURY_FILE[series]
        t = pd.read_csv(LATEST / file)
        ext = pd.to_numeric(t[column], errors="coerce")
        ext.index = pd.to_datetime(t["Date"], format="%m/%d/%Y")
        ext = ext.dropna().sort_index()
        s = pd.concat([s, ext[ext.index > s.index[-1]]]).sort_index()
    return s[s.index <= until]


def yahoo_close(name):
    """Daily closes from a Yahoo chart file, dated in the market's own time zone."""
    res = json.loads((LATEST / name).read_text(encoding="utf-8"))["chart"]["result"][0]
    offset = res["meta"].get("gmtoffset", 0)
    days = pd.to_datetime([t + offset for t in res["timestamp"]], unit="s").normalize()
    s = pd.Series(res["indicators"]["quote"][0]["close"], index=days, dtype=float).dropna()
    return s[~s.index.duplicated(keep="last")]


def jisdor_series():
    """JISDOR fixings printed on the Bank Indonesia page, newest first."""
    page = (LATEST / "bi_jisdor.html").read_text(encoding="utf-8", errors="ignore")
    pairs = re.findall(r"(\d{1,2} [A-Z][a-z]+ \d{4})\s*</td>\s*<td[^>]*>\s*Rp\s*([\d,]+\.\d\d)", page)
    s = pd.Series({pd.to_datetime(d, format="%d %B %Y"): float(v.replace(",", "")) for d, v in pairs}).sort_index()
    assert len(s) >= 10, len(s)
    return s


def nyfed_schedule():
    """Planned monthly purchases of the New York Fed's Treasury securities desk, from its own page."""
    t = text_of("latest/nyfed_treasury_operations.html")
    rows = []
    for m in re.finditer(r"(\d{1,2}/\d{1,2}/\d{4}) - (\d{1,2}/\d{1,2}/\d{4}) The Desk plans to conduct approximately \$([\d.]+) "
                         r"billion in reinvestment purchases and (?:an additional approximately \$([\d.]+) billion in "
                         r"reserve management purchases|no reserve management purchases)", t):
        a, b, reinvest, rmp = m.groups()
        rows.append({"from": pd.to_datetime(a, format="%m/%d/%Y"), "to": pd.to_datetime(b, format="%m/%d/%Y"),
                     "reinvestment_usd_bn": float(reinvest), "reserve_management_usd_bn": float(rmp or 0)})
    out = pd.DataFrame(rows).sort_values("from", ascending=False).reset_index(drop=True)
    assert len(out) >= 5 and out.loc[0, "to"] >= pd.Timestamp("2027-01-01"), out
    return out


def on(s, date):
    """Latest value on or before a date."""
    return s[s.index <= date].iloc[-1]


def change(s, weeks):
    return s.iloc[-1] - on(s, s.index[-1] - pd.Timedelta(weeks=weeks))


def day(ts):
    return ts.strftime("%Y-%m-%d")


def pct_rank(s, value):
    return float((s < value).mean() * 100)


def text_of(name):
    page = (RAW / name).read_text(encoding="utf-8-sig")
    page = re.sub(r"<script.*?</script>|<style.*?</style>", "", page, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", page)))


# --- plumbing ----------------------------------------------------------------

def plumbing():
    series = {"assets": fred("WALCL") / 1000, "treasuries": fred("TREAST") / 1000, "mbs": fred("WSHOMCB") / 1000,
              "reserves": fred("WRBWFRBL") / 1000, "reserves_avg": fred("WRESBAL") / 1000, "tga": fred("WDTGAL") / 1000, "tga_avg": fred("WTREGEN") / 1000,
              "onrrp": fred("RRPONTSYD"), "foreign_rrp": fred("WLRRAFOIAL") / 1000, "currency": fred("WCURCIR") / 1000,
              "custody": fred("WMTSECL1") / 1000, "swaps": fred("SWPT") / 1000}
    labels = {"assets": "Federal Reserve total assets", "treasuries": "Treasury securities held by the Federal Reserve",
              "mbs": "mortgage-backed securities held by the Federal Reserve",
              "reserves": "bank reserves, Wednesday level", "reserves_avg": "bank reserves, weekly average", "tga": "Treasury General Account, Wednesday",
              "onrrp": "overnight reverse repo", "foreign_rrp": "reverse repo with foreign official accounts",
              "currency": "currency in circulation",
              "custody": "Treasuries and other securities held in custody for foreign officials",
              "swaps": "central bank liquidity swaps"}
    rows = []
    for key, label in labels.items():
        s = series[key]
        last = day(s.index[-1])
        rows.append({"indicator": label, "latest_usd_bn": s.iloc[-1], "date": last, "change_13w_usd_bn": change(s, 13),
                     "change_52w_usd_bn": change(s, 52)})
        note("plumbing", label, s.iloc[-1], "USD bn", last, "actual", "FRED, H.4.1")
        note("plumbing", label + ": change over 52 weeks", change(s, 52), "USD bn", last, "actual", "FRED, H.4.1")
        note("plumbing", label + ": change over 13 weeks", change(s, 13), "USD bn", last, "actual", "FRED, H.4.1")
        note("plumbing", label + ": change over 26 weeks", change(s, 26), "USD bn", last, "actual", "FRED, H.4.1")
    lib.write_csv(pd.DataFrame(rows), OUT / "plumbing.csv")

    net = (series["assets"] - series["tga"] - series["onrrp"].reindex(series["assets"].index, method="ffill")).dropna()
    weekly = pd.DataFrame({"assets": series["assets"], "tga": series["tga"],
                           "onrrp": series["onrrp"].reindex(series["assets"].index, method="ffill"),
                           "reserves": series["reserves"].reindex(series["assets"].index, method="ffill"),
                           "net_liquidity": net}).loc["2019-01-01":]
    weekly.index.name = "date"
    lib.write_csv(weekly.reset_index().assign(date=lambda d: d.date.dt.strftime("%Y-%m-%d")), OUT / "plumbing_weekly.csv")
    for metric, value in [("Fed assets less TGA and overnight reverse repo", net.iloc[-1]),
                          ("the same: change over 13 weeks", change(net, 13)),
                          ("the same: change over 26 weeks", change(net, 26)),
                          ("the same: change over 52 weeks", change(net, 52))]:
        note("plumbing", metric, value, "USD bn", day(net.index[-1]), "model", "FRED, market convention")

    # how ample are reserves: against bank assets, with September 2019 as the measured scarcity case
    banks = fred("TLAACBW027SBOG")
    ratio = (series["reserves"] / banks.reindex(series["reserves"].index, method="ffill") * 100).dropna()
    squeeze = on(ratio, pd.Timestamp("2019-09-18"))
    for metric, value, unit, when in [
            ("reserves as a share of bank assets", ratio.iloc[-1], "%", day(ratio.index[-1])),
            ("the same in the week of the September 2019 repo spike", squeeze, "%", "2019-09-18"),
            ("the same on 9 December, the last reading inside the book's data cut", on(ratio, pd.Timestamp("2026-12-09")), "%",
             "2026-12-09"),
            ("the same, percentile since 2009", pct_rank(ratio.loc["2009-01-01":], ratio.iloc[-1]), "percentile",
             day(ratio.index[-1])),
            ("reserves above the September 2019 share, in dollars",
             (ratio.iloc[-1] - squeeze) / 100 * banks.iloc[-1], "USD bn", day(ratio.index[-1])),
            ("reserves as a share of GDP", series["reserves"].iloc[-1] / fred("GDP").iloc[-1] * 100, "%",
             day(series["reserves"].index[-1]))]:
        note("reserves", metric, value, unit, when, "actual", "FRED, H.4.1 and H.8")
    return series, ratio, banks


# --- funding -----------------------------------------------------------------

def funding():
    sofr, iorb, effr, sofr99 = fred("SOFR"), fred("IORB"), fred("EFFR"), fred("SOFR99")
    f = pd.DataFrame({"sofr": sofr, "iorb": iorb, "effr": effr, "sofr99": sofr99}).dropna()
    spread = (f.sofr - f.iorb) * 100
    tail = (f.sofr99 - f.iorb) * 100
    out = pd.DataFrame({"sofr_less_iorb_bp": spread, "effr_less_iorb_bp": (f.effr - f.iorb) * 100,
                        "sofr99_less_iorb_bp": tail}).loc["2021-07-29":]
    out.index.name = "date"
    lib.write_csv(out.reset_index().assign(date=lambda d: d.date.dt.strftime("%Y-%m-%d")), OUT / "funding_daily.csv")
    last = day(f.index[-1])
    quarter = spread.iloc[-63:]
    srf = fred("RPONTSYD")
    for metric, value, unit in [
            ("SOFR less the rate on reserves, latest", spread.iloc[-1], "bp"),
            ("SOFR less the rate on reserves, 20-day average", spread.iloc[-20:].mean(), "bp"),
            ("days SOFR was above the rate on reserves, last 63 trading days", (quarter > 0).mean() * 100, "%"),
            ("99th percentile SOFR less the rate on reserves, latest", tail.iloc[-1], "bp"),
            ("effective federal funds rate less the rate on reserves", (f.effr.iloc[-1] - f.iorb.iloc[-1]) * 100, "bp"),
            ("Fed repo operations, largest day in the last 13 weeks", srf.iloc[-65:].max(), "USD bn")]:
        note("funding", metric, value, unit, last, "actual", "FRED")
    peak = quarter.idxmax()
    note("funding", "largest SOFR less the rate on reserves in the last 63 trading days", quarter.max(), "bp", day(peak),
         "actual", "FRED")
    note("funding", "99th percentile SOFR less the rate on reserves on that day", tail.loc[peak], "bp", day(peak), "actual", "FRED")
    note("funding", "Fed repo operations on the largest day in the last 13 weeks", srf.iloc[-65:].max(), "USD bn",
         day(srf.iloc[-65:].idxmax()), "actual", "FRED")
    return peak


# --- Treasury supply and reserves to March -----------------------------------

def treasury(series, ratio, banks):
    t = text_of("treasury_borrowing_2026-11-02.html")

    def find(pattern):
        m = re.search(pattern, t)
        assert m, pattern
        return float(m.group(1).replace(",", ""))

    q4 = find(r"October.{1,3}December 2026 quarter, Treasury expects to borrow \$(\d[\d,]*) billion")
    q4_cash = find(r"expects to borrow \$618 billion in privately-held net marketable debt, assuming an end-of-December "
                   r"cash balance of \$(\d+) billion")
    q1 = find(r"January.{1,3}March 2027 quarter, Treasury expects to borrow \$(\d[\d,]*) billion")
    q1_cash = find(r"assuming an end-of-March cash balance of \$(\d+\.\d+) trillion") * 1000
    q3 = find(r"July.{1,3}September 2026 quarter, Treasury borrowed \$(\d[\d,]*) billion")
    mspd = json.loads((RAW / "treasury_mspd_marketable.json").read_text(encoding="utf-8"))["data"]
    debt = pd.Series({pd.Timestamp(r["record_date"]): float(r["total_mil_amt"]) / 1000 for r in mspd}).sort_index()
    issued = debt.diff(12).dropna()
    tga = series["tga"]
    rows = [("net borrowing, July to September 2026", q3, "actual"),
            ("net borrowing estimate, October to December 2026", q4, "consensus"),
            ("cash balance assumed, end December 2026", q4_cash, "assumption"),
            ("net borrowing estimate, January to March 2027", q1, "consensus"),
            ("cash balance assumed, end March 2027", q1_cash, "assumption"),
            ("cash balance rise from the last Wednesday to the March assumption", q1_cash - tga.iloc[-1], "model"),
            ("total marketable debt", debt.iloc[-1], "actual"),
            ("total marketable debt, growth over 12 months", issued.iloc[-1], "actual"),
            ("the same, average of the previous five years", issued.iloc[-61:-1].mean(), "actual")]
    for metric, value, kind in rows:
        note("treasury", metric, value, "USD bn", day(debt.index[-1]), kind, "US Treasury")
    lib.write_csv(pd.DataFrame(rows, columns=["metric", "usd_bn", "kind"]), OUT / "treasury_supply.csv")
    dts = json.loads((LATEST / "treasury_dts_tga.json").read_text(encoding="utf-8"))["data"]   # a closing balance row keeps its value in open_today_bal
    last = max(dts, key=lambda r: r["record_date"])
    note("treasury", "Treasury General Account, daily statement closing balance", float(last["open_today_bal"]) / 1000,
         "USD bn", last["record_date"], "actual", "US Treasury, Daily Treasury Statement")
    reserve_path(series, banks, q1_cash)


def reserve_path(series, banks, tga_march):
    """Reserves at the end of March 2027 from the balance sheet identity: reserves change by the Fed's net securities
    purchases, less the rise in the Treasury's cash, less the growth of currency. Everything else is held flat.
    Reserves and the Treasury's account are both Wednesday levels. The main set starts on the latest Wednesday (16
    December, published on 17 December). The second set starts on 9 December, the last reading inside the book's data
    cut, to show what one week changed."""
    names = [("reserves", "WRBWFRBL"), ("tga", "WDTGAL"), ("treasuries", "TREAST"), ("mbs", "WSHOMCB"),
             ("assets", "WALCL"), ("currency", "WCURCIR")]
    book = {k: fred(f, BOOK_CUT) / 1000 for k, f in names}
    book["banks"] = fred("TLAACBW027SBOG", BOOK_CUT)
    latest = {"reserves": series["reserves"], "tga": series["tga"], "treasuries": series["treasuries"],
              "mbs": series["mbs"], "assets": series["assets"], "currency": series["currency"], "banks": banks}
    schedule = nyfed_schedule()
    rmp_month = float(schedule.loc[0, "reserve_management_usd_bn"])
    rows = []
    for label, d in [("from 16 December", latest), ("from 9 December", book)]:
        reserves = d["reserves"]
        start = reserves.index[-1]
        weeks = (pd.Timestamp("2027-03-31") - start).days / 7
        securities = d["treasuries"] + d["mbs"]
        pace_13 = change(securities, 13) / 13
        pace_52 = change(d["assets"], 52) / 52
        cash = change(d["currency"], 52) / 52 * weeks
        bank_assets = d["banks"].iloc[-1] * (d["banks"].iloc[-1] / on(d["banks"], d["banks"].index[-1] - pd.Timedelta(weeks=52))) ** (weeks / 52)
        tga_now = d["tga"].iloc[-1]
        announced = rmp_month * weeks / (365.25 / 12 / 7)
        for case, bought, tga in [
                ("Fed buys at the pace of the last 13 weeks, Treasury cash reaches $1.0tn", pace_13 * weeks, tga_march),
                ("Fed buys at the pace its balance sheet grew over the last year, Treasury cash reaches $1.0tn",
                 pace_52 * weeks, tga_march),
                ("Fed stops buying, Treasury cash reaches $1.0tn", 0.0, tga_march),
                ("Fed buys at the pace of the last 13 weeks, Treasury cash stays where it is", pace_13 * weeks, tga_now),
                ("Fed keeps to its announced reserve management purchases of $10bn a month, Treasury cash reaches $1.0tn",
                 announced, tga_march)]:
            level = reserves.iloc[-1] + bought - (tga - tga_now) - cash
            rows.append({"start": label, "case": case, "reserves_start_usd_bn": reserves.iloc[-1],
                         "treasury_cash_start_usd_bn": tga_now, "securities_change_usd_bn": bought,
                         "treasury_cash_change_usd_bn": tga - tga_now, "currency_change_usd_bn": cash,
                         "reserves_end_march_usd_bn": level, "share_of_bank_assets_pct": level / bank_assets * 100})
            tag = "" if label == "from 16 December" else " (from 9 December)"
            note("reserves to March", case + ": reserves at end March 2027" + tag, level, "USD bn", "2027-03-31", "model",
                 "Longhand balance sheet arithmetic")
            note("reserves to March", case + ": share of bank assets" + tag, level / bank_assets * 100, "%", "2027-03-31",
                 "model", "Longhand balance sheet arithmetic")
        tag = "" if label == "from 16 December" else ", from 9 December"
        for line in (2900, 3000):
            need = line - (reserves.iloc[-1] - (tga_march - tga_now) - cash)
            note("reserves to March", f"net Fed purchases needed by end March to hold reserves at ${line:,}bn{tag}", need,
                 "USD bn", "2027-03-31", "model", "Longhand balance sheet arithmetic")
            note("reserves to March", f"the same, per month{tag}", need / (weeks / 4.345), "USD bn", "2027-03-31", "model",
                 "Longhand balance sheet arithmetic")
        note("reserves to March", f"Treasury cash rise to the March assumption{tag}", tga_march - tga_now, "USD bn",
             day(start), "model", "US Treasury, FRED")
        note("reserves to March", f"reserves, Wednesday level{tag}", reserves.iloc[-1], "USD bn", day(start), "actual",
             "FRED, H.4.1")
        note("reserves to March", f"Treasury General Account, Wednesday{tag}", tga_now, "USD bn", day(start), "actual",
             "FRED, H.4.1")
        note("reserves to March", f"weekly pace of Fed securities holdings, last 13 weeks{tag}", pace_13, "USD bn",
             day(start), "actual", "FRED, H.4.1")
        note("reserves to March", f"weekly pace of Fed total assets, last 52 weeks{tag}", pace_52, "USD bn", day(start),
             "actual", "FRED, H.4.1")
        note("reserves to March", f"currency growth to end March at its 52-week pace{tag}", cash, "USD bn", "2027-03-31",
             "model", "Longhand")
        note("reserves to March", f"weeks from the last reading to end March{tag}", weeks, "weeks", "2027-03-31", "model",
             "Longhand")
    lib.write_csv(pd.DataFrame(rows), OUT / "reserve_path.csv")
    note("reserves to March", "Treasury cash change from 9 to 16 December", latest["tga"].iloc[-1] - book["tga"].iloc[-1], "USD bn",
         day(latest["tga"].index[-1]), "actual", "FRED, H.4.1")
    note("reserves to March", "reserves change from 9 to 16 December", latest["reserves"].iloc[-1] - book["reserves"].iloc[-1],
         "USD bn", day(latest["reserves"].index[-1]), "actual", "FRED, H.4.1")
    # what the New York Fed has announced
    out = schedule.assign(**{"from": schedule["from"].dt.strftime("%Y-%m-%d"), "to": schedule["to"].dt.strftime("%Y-%m-%d")})
    lib.write_csv(out, OUT / "nyfed_purchase_schedule.csv")
    no_rmp = 0
    for _, r in schedule.iloc[1:].iterrows():                   # months in a row before the current one with none planned
        if r.reserve_management_usd_bn > 0:
            break
        no_rmp += 1
    for metric, value, unit in [
            ("reserve management purchases planned, current monthly period", rmp_month, "USD bn"),
            ("reinvestment purchases planned, current monthly period", float(schedule.loc[0, "reinvestment_usd_bn"]), "USD bn"),
            ("monthly periods in a row before it with no reserve management purchases", no_rmp, "count")]:
        note("fed purchases", metric, value, unit, day(schedule.loc[0, "from"]), "actual", "Federal Reserve Bank of New York")


def scarcity(series, banks):
    """Where funding pressure showed up. SOFR above the rate on reserves, by the level of reserves, since 2024."""
    f = pd.DataFrame({"sofr": fred("SOFR"), "iorb": fred("IORB")}).dropna()
    f["spread_bp"] = (f.sofr - f.iorb) * 100
    res = series["reserves"].reindex(f.index, method="ffill")
    f["reserves"] = res
    f["share"] = res / banks.reindex(f.index, method="ffill") * 100
    f = f.loc["2024-01-01":].dropna()
    f["band"] = pd.cut(f.reserves, [2000, 2900, 3000, 3100, 3200, 3300, 3500, 4000],
                       labels=["under 2,900", "2,900 to 3,000", "3,000 to 3,100", "3,100 to 3,200", "3,200 to 3,300",
                               "3,300 to 3,500", "3,500 and over"])
    g = f.groupby("band", observed=True)
    out = pd.DataFrame({"reserves_band_usd_bn": g.size().index.astype(str), "days": g.size().values,
                        "average_sofr_less_iorb_bp": g.spread_bp.mean().values,
                        "share_of_days_sofr_above_iorb_pct": g.spread_bp.apply(lambda x: (x > 0).mean() * 100).values,
                        "average_share_of_bank_assets_pct": g.share.mean().values})
    lib.write_csv(out, OUT / "reserves_vs_funding.csv")
    f["share_band"] = pd.cut(f.share, [0, 11.5, 12, 12.5, 13, 14, 20],
                             labels=["under 11.5", "11.5 to 12", "12 to 12.5", "12.5 to 13", "13 to 14", "14 and over"])
    h = f.groupby("share_band", observed=True)
    by_share = pd.DataFrame({"reserves_share_of_bank_assets_band_pct": h.size().index.astype(str), "days": h.size().values,
                             "average_sofr_less_iorb_bp": h.spread_bp.mean().values,
                             "share_of_days_sofr_above_iorb_pct": h.spread_bp.apply(lambda x: (x > 0).mean() * 100).values,
                             "average_reserves_usd_bn": h.reserves.mean().values})
    lib.write_csv(by_share, OUT / "reserves_share_vs_funding.csv")
    low = f[f.reserves < 2900]
    gaps = low.index.to_series().diff().dt.days.fillna(99) > 10
    episodes = int(gaps.sum())
    note("reserves to March", "separate episodes with reserves under $2.9tn since 2024", episodes, "count", day(f.index[-1]),
         "actual", "FRED")
    note("reserves to March", "days with reserves under $2.9tn since 2024", len(low), "count", day(f.index[-1]), "actual", "FRED")
    note("reserves to March", "of those, days SOFR was above the rate on reserves", int((low.spread_bp > 0).sum()), "count",
         day(f.index[-1]), "actual", "FRED")
    note("reserves to March", "lowest weekly reserves since 2024", f.reserves.min(), "USD bn", day(f.reserves.idxmin()),
         "actual", "FRED")
    note("reserves to March", "share of bank assets at that low", f.loc[f.reserves.idxmin(), "share"], "%",
         day(f.reserves.idxmin()), "actual", "FRED")
    note("reserves to March", "lowest share of bank assets since 2024", f.share.min(), "%", day(f.share.idxmin()), "actual", "FRED")
    note("reserves to March", "share of bank assets, latest", f.share.iloc[-1], "%", day(f.index[-1]), "actual", "FRED")
    note("reserves to March", "days SOFR sat above the rate on reserves when reserves were under $2.9tn",
         (low.spread_bp > 0).mean() * 100 if len(low) else float("nan"), "%", day(f.index[-1]), "actual", "FRED")


# --- conditions and prices ---------------------------------------------------

def conditions():
    daily = {"10-year real yield (TIPS)": (fred("DFII10"), "%", "2003-01-01"),
             "10-year breakeven inflation": (fred("T10YIE"), "%", "2003-01-01"),
             "10-year Treasury yield": (fred("DGS10"), "%", "1962-01-01"),
             "10-year term premium (Kim-Wright)": (fred("THREEFYTP10"), "%", "1990-01-01"),
             "Chicago Fed financial conditions (NFCI)": (fred("NFCI"), "index", "1971-01-01"),
             "Chicago Fed adjusted conditions (ANFCI)": (fred("ANFCI"), "index", "1971-01-01"),
             "NFCI credit subindex": (fred("NFCICREDIT"), "index", "1971-01-01"),
             "NFCI leverage subindex": (fred("NFCILEVERAGE"), "index", "1971-01-01"),
             "Baa spread over the 10-year Treasury": (fred("BAA10Y"), "%", "1986-01-01"),
             "broad dollar index": (fred("DTWEXBGS"), "index", "2006-01-01"),
             "advanced-economies dollar index": (fred("DTWEXAFEGS"), "index", "2006-01-01"),
             "emerging-market dollar index": (fred("DTWEXEMEGS"), "index", "2006-01-01")}
    rows = []
    for name, (s, unit, since) in daily.items():
        s = s.loc[since:]
        weeks13, weeks26 = change(s, 13), change(s, 26)
        if unit == "index" and "dollar" in name:
            weeks13 = (s.iloc[-1] / on(s, s.index[-1] - pd.Timedelta(weeks=13)) - 1) * 100
            weeks26 = (s.iloc[-1] / on(s, s.index[-1] - pd.Timedelta(weeks=26)) - 1) * 100
            moved, moved_unit = weeks13, "%"
        else:
            moved, moved_unit = weeks13, "points"
        last = day(s.index[-1])
        rows.append({"indicator": name, "latest": s.iloc[-1], "unit": unit, "date": last, "change_13w": moved,
                     "change_unit": moved_unit, "percentile_since": int(since[:4]),
                     "percentile": pct_rank(s, s.iloc[-1])})
        note("conditions", name, s.iloc[-1], unit, last, "actual", "FRED")
        note("conditions", name + ": change over 13 weeks", moved, moved_unit, last, "actual", "FRED")
        note("conditions", name + ": change over 26 weeks", weeks26, moved_unit, last, "actual", "FRED")
        note("conditions", name + f": percentile since {since[:4]}", pct_rank(s, s.iloc[-1]), "percentile", last,
             "actual", "FRED")
    # the dollar index traders watch, to the last close
    dxy = yahoo_close("yahoo_DX_Y_NYB_1y.json")
    last = day(dxy.index[-1])
    d13 = (dxy.iloc[-1] / on(dxy, dxy.index[-1] - pd.Timedelta(weeks=13)) - 1) * 100
    d26 = (dxy.iloc[-1] / on(dxy, dxy.index[-1] - pd.Timedelta(weeks=26)) - 1) * 100
    rows.append({"indicator": "dollar index (DXY)", "latest": dxy.iloc[-1], "unit": "index", "date": last, "change_13w": d13,
                 "change_unit": "%", "percentile_since": "", "percentile": ""})
    note("conditions", "dollar index (DXY)", dxy.iloc[-1], "index", last, "actual", "Yahoo Finance, ICE")
    note("conditions", "dollar index (DXY): change over 13 weeks", d13, "%", last, "actual", "Yahoo Finance, ICE")
    note("conditions", "dollar index (DXY): change over 26 weeks", d26, "%", last, "actual", "Yahoo Finance, ICE")
    note("conditions", "dollar index (DXY): one-year high", dxy.max(), "index", day(dxy.idxmax()), "actual", "Yahoo Finance, ICE")
    lib.write_csv(pd.DataFrame(rows), OUT / "conditions.csv")


def fed_path():
    t = text_of("fomc_implementation_2026-12-09.html")
    lower, upper = re.search(r"target range of (\d+(?:-\d/\d)?) to (\d+(?:-\d/\d)?) percent", t).groups()

    def rate(x):
        whole, _, frac = x.partition("-")
        return float(whole) + (int(frac[0]) / int(frac[-1]) if frac else 0.0)

    sep = pd.read_csv(RAW / "fomc_projections_2026-12-09.csv")
    median = {int(str(d)[:4]): float(v) for d, v in zip(sep.iloc[:, 0], sep.iloc[:, 1]) if str(v) not in ("", ".")}
    for metric, value in [("federal funds target range, lower limit, from 10 December 2026", rate(lower)),
                          ("federal funds target range, upper limit", rate(upper)),
                          ("FOMC median projection, end 2027", median[2027])]:
        note("rates", metric, value, "%", "2026-12-09", "consensus" if "projection" in metric else "actual",
             "Federal Reserve")


def bank_indonesia():
    t = text_of("latest/bi_rate_release_2026-12-16.html")
    m = re.search(r"decided to raise the BI-Rate by (\d+) bps to (\d+\.\d+)%, the Deposit Facility rate by \d+ bps to "
                  r"(\d+\.\d+)% and the Lending Facility rate by \d+ bps to (\d+\.\d+)%", t)
    assert m, "BI release text changed"
    hike, rate, deposit, lending = (float(x) for x in m.groups())
    for metric, value, unit in [("BI-Rate after the meeting of 15 and 16 December", rate, "%"),
                                ("BI-Rate increase at that meeting", hike, "bp"),
                                ("BI Deposit Facility rate", deposit, "%"), ("BI Lending Facility rate", lending, "%")]:
        note("bank indonesia", metric, value, unit, "2026-12-16", "actual", "Bank Indonesia")


def dollar_credit():
    rows = []
    for area, stem in [("outside the US", "bis_gli_usd_nonus"), ("emerging market economies", "bis_gli_usd_eme")]:
        level = pd.read_csv(RAW / f"{stem}.csv").set_index("TIME_PERIOD").OBS_VALUE / 1e6
        growth = pd.read_csv(RAW / f"{stem}_yoy.csv").set_index("TIME_PERIOD").OBS_VALUE
        last = level.index[-1]
        rows.append({"borrowers": area, "quarter": last, "usd_tn": level.iloc[-1], "growth_yoy_pct": growth.iloc[-1],
                     "growth_10y_average_pct": growth.iloc[-40:].mean()})
        for metric, value, unit in [(f"dollar credit to non-banks, {area}", level.iloc[-1], "USD tn"),
                                    (f"dollar credit to non-banks, {area}: growth over a year", growth.iloc[-1], "%"),
                                    (f"dollar credit to non-banks, {area}: average growth over 10 years",
                                     growth.iloc[-40:].mean(), "%")]:
            note("dollar credit", metric, value, unit, last, "actual", "BIS global liquidity indicators")
    lib.write_csv(pd.DataFrame(rows), OUT / "dollar_credit.csv")


# --- measured links ----------------------------------------------------------

def quarterly_table():
    """Quarter-end values of monthly averages, then changes over the quarter. 2003 to the third quarter of 2026."""
    panel = lib.panel()

    def monthly_mean(s):
        return s.groupby(s.index.to_period("M")).mean()

    level = pd.DataFrame({
        "net_liquidity": monthly_mean((fred("WALCL") - fred("WTREGEN")
                                       - fred("RRPONTSYD").reindex(fred("WALCL").index, method="ffill").fillna(0) * 1000
                                       ).dropna()),
        "reserves": monthly_mean(fred("WRESBAL")),
        "nfci": panel.nfci, "real10y": monthly_mean(fred("DFII10")), "dollar": panel.dxy_proxy,
        "baa_spread": monthly_mean(fred("BAA10Y")), "sp500": panel.spx_avg, "cape": panel.spx_cape,
        "eme_dollar": monthly_mean(fred("DTWEXEMEGS")), "usdidr": panel.usdidr, "ihsg": panel.shares_id,
        "copper": panel.copper})
    q = level[level.index.month.isin([3, 6, 9, 12])].loc["2002-12":"2026-09"]
    logs = ["net_liquidity", "reserves", "dollar", "sp500", "cape", "eme_dollar", "usdidr", "ihsg", "copper"]
    diffs = ["nfci", "real10y", "baa_spread"]
    out = pd.concat([np.log(q[logs]).diff() * 100, q[diffs].diff()], axis=1).iloc[1:]
    return out


def links(table):
    drivers = {"net_liquidity": "Fed net liquidity", "reserves": "bank reserves", "nfci": "financial conditions (NFCI)",
               "real10y": "10-year real yield", "dollar": "dollar index"}
    outcomes = {"sp500": "S&P 500", "cape": "S&P 500 multiple (CAPE)", "baa_spread": "Baa spread",
                "eme_dollar": "emerging-market dollar index", "usdidr": "rupiah per dollar", "ihsg": "IHSG",
                "copper": "copper"}
    rows = []
    for d, dname in drivers.items():
        for o, oname in outcomes.items():
            both = table[[d, o]].dropna()
            lead = pd.concat([table[d], table[o].shift(-1)], axis=1).dropna()
            r, p = stats.pearsonr(both[d], both[o])
            rl, pl = stats.pearsonr(lead[d], lead[o])
            first, second = both.loc[:"2014-12"], both.loc["2015-03":]
            calm = both[~both.index.year.isin([2008, 2009, 2020])]
            rc, pc = stats.pearsonr(calm[d], calm[o])
            rows.append({"driver": dname, "outcome": oname, "quarters": len(both), "corr_same_quarter": r,
                         "p_value": p, "slope": np.polyfit(both[d], both[o], 1)[0],
                         "corr_2003_to_2014": first.corr().iloc[0, 1], "corr_2015_on": second.corr().iloc[0, 1],
                         "corr_without_2008_2009_and_2020": rc, "p_value_without_crises": pc,
                         "corr_next_quarter": rl, "p_value_next_quarter": pl})
    out = pd.DataFrame(rows)
    lib.write_csv(out, OUT / "links.csv")
    quantity = out.driver.isin(["Fed net liquidity", "bank reserves"])
    flips = out.corr_2003_to_2014 * out.corr_2015_on < 0
    for metric, value, unit in [
            ("pairs tested", len(out), "count"),
            ("pairs with a same-quarter correlation significant at 5%", (out.p_value < 0.05).sum(), "count"),
            ("pairs significant at 5% once 2008, 2009 and 2020 are left out", (out.p_value_without_crises < 0.05).sum(), "count"),
            ("quantity pairs (net liquidity and reserves) tested", quantity.sum(), "count"),
            ("quantity pairs significant at 5% once 2008, 2009 and 2020 are left out",
             (out[quantity].p_value_without_crises < 0.05).sum(), "count"),
            ("quantity pairs whose sign reverses between 2003 to 2014 and 2015 on", flips[quantity].sum(), "count"),
            ("other pairs (conditions, real yield, dollar) tested", (~quantity).sum(), "count"),
            ("other pairs whose sign reverses between the two halves", flips[~quantity].sum(), "count"),
            ("dollar pairs significant at 5% once 2008, 2009 and 2020 are left out",
             (out[out.driver == "dollar index"].p_value_without_crises < 0.05).sum(), "count"),
            ("dollar pairs tested", (out.driver == "dollar index").sum(), "count")]:
        note("links", metric, float(value), unit, "2026-09-30", "model", "Longhand, quarterly changes 2003 to 2026")
    for r in rows:
        key = f"{r['driver']} and {r['outcome']}"
        note("links", key + ": correlation, same quarter", r["corr_same_quarter"], "r", "2026-09-30", "model",
             "Longhand, quarterly changes 2003 to 2026")
        note("links", key + ": correlation, next quarter", r["corr_next_quarter"], "r", "2026-09-30", "model",
             "Longhand, quarterly changes 2003 to 2026")


def transmission(table):
    """Rupiah and IHSG against the dollar and the US real yield, then the framework's dollar cases."""
    dollar_now = fred("DTWEXAFEGS").iloc[-1]
    rows = []
    for market, column in [("rupiah per dollar", "usdidr"), ("IHSG", "ihsg")]:
        d = table[[column, "dollar", "real10y"]].dropna()
        x = np.column_stack([np.ones(len(d)), d.dollar, d.real10y])
        coef, *_ = np.linalg.lstsq(x, d[column], rcond=None)
        resid = d[column] - x @ coef
        sigma2 = resid @ resid / (len(d) - 3)
        se = np.sqrt(np.diag(sigma2 * np.linalg.inv(x.T @ x)))
        r2 = 1 - resid.var() / d[column].var()
        rows.append({"market": market, "quarters": len(d), "beta_dollar": coef[1], "t_dollar": coef[1] / se[1],
                     "beta_real_yield": coef[2], "t_real_yield": coef[2] / se[2], "r_squared": r2,
                     "residual_sd_pct": np.sqrt(sigma2)})
        for metric, value, unit in [("percent move for a 1% rise in the dollar index", coef[1], "%"),
                                    ("percent move for a 1 point rise in the real yield", coef[2], "%"),
                                    ("share of quarterly moves explained", r2 * 100, "%")]:
            note("transmission", f"{market}: {metric}", value, unit, "2026-09-30", "model",
                 "Longhand regression, quarterly 2003 to 2026")
    out = pd.DataFrame(rows)
    lib.write_csv(out, OUT / "em_transmission.csv")

    # the framework's dollar cases, read as DXY changes from the last close
    dxy = yahoo_close("yahoo_DX_Y_NYB_1y.json")
    fix = jisdor_series()
    dxy_now, jisdor, base_idr, base_dxy = float(dxy.iloc[-1]), float(fix.iloc[-1]), 18500.0, 101.0
    note("transmission", "dollar index (DXY), last close", dxy_now, "index", day(dxy.index[-1]), "actual", "Yahoo Finance, ICE")
    note("transmission", "JISDOR, latest fixing", jisdor, "IDR", day(fix.index[-1]), "actual", "Bank Indonesia")
    note("transmission", "dollar index (DXY): change since the close of 11 December",
         (dxy_now / float(dxy.loc[:BOOK_CUT].iloc[-1]) - 1) * 100, "%", day(dxy.index[-1]), "actual", "Yahoo Finance, ICE")
    note("transmission", "JISDOR on the last day of the book's data cut, 11 December", float(fix.loc[:BOOK_CUT].iloc[-1]), "IDR",
         BOOK_CUT, "actual", "Bank Indonesia")
    stage2 = pd.read_csv(lib.OUTPUTS / "stage2" / "em_dollar_test.csv").set_index("market")
    beta2 = float(stage2.loc["Indonesia (rupiah)", "beta_to_dollar"])
    # the part of the framework's rupiah base that is not the dollar: its 18,500 sits at DXY 101, and the dollar alone
    # (Stage 2 sensitivity) would take 18,423 only to the figure below
    dollar_only = jisdor * (1 + beta2 * (base_dxy / dxy_now - 1))
    specific = base_idr / dollar_only - 1
    note("transmission", "rupiah sensitivity to the dollar used in Stage 2", beta2, "ratio", "2026-12-14", "model",
         "Longhand, Stage 2")
    note("transmission", "framework rupiah base after the dollar alone from the last close at DXY 101", dollar_only, "IDR",
         CUT, "model", "Longhand")
    note("transmission", "Indonesia-specific depreciation the framework's 18,500 carries on top of the dollar",
         specific * 100, "%", CUT, "model", "Longhand")
    cases = []
    for label, dxy, real_change in [("DXY falls to the original 101", 101.0, 0.0), ("DXY at the rebuilt 105", 105.0, 0.0),
                                    ("DXY at 109", 109.0, 0.0), ("DXY at 109 and the real yield up 0.5 points", 109.0, 0.5)]:
        move = (dxy / dxy_now - 1) * 100
        fx = rows[0]["beta_dollar"] * move + rows[0]["beta_real_yield"] * real_change
        eq = rows[1]["beta_dollar"] * move + rows[1]["beta_real_yield"] * real_change
        with_pressure = jisdor * (1 + beta2 * move / 100) * (1 + specific) if real_change == 0 else float("nan")
        cases.append({"case": label, "dollar_move_pct": move, "rupiah_implied": jisdor * (1 + fx / 100),
                      "rupiah_with_framework_pressure": with_pressure, "ihsg_move_pct": eq})
        note("transmission", label + ": implied rupiah per dollar", jisdor * (1 + fx / 100), "IDR", CUT,
             "model", "Longhand, from the measured slopes")
        if real_change == 0:
            note("transmission", label + ": rupiah with the framework's Indonesia-specific pressure kept", with_pressure,
                 "IDR", CUT, "model", "Longhand, from the measured slopes")
        note("transmission", label + ": implied IHSG move from the dollar and real yield alone", eq, "%", CUT,
             "model", "Longhand, from the measured slopes")
    lib.write_csv(pd.DataFrame(cases), OUT / "transmission_cases.csv")
    note("transmission", "advanced-economies dollar index, latest", dollar_now, "index", day(fred("DTWEXAFEGS").index[-1]),
         "actual", "FRED")


def indonesia_flows():
    """Foreign money in Indonesian shares and government bonds, from the files the site already holds."""
    market = json.loads((lib.ROOT.parents[1] / "weekly" / "market-2026-12-04.json").read_text(encoding="utf-8"))
    ytd4 = market["daily"][-1]["ytdNetBn"]
    week = json.loads((lib.ROOT.parent / "data" / "ihsg-week-2026-12-11.json").read_text(encoding="utf-8"))
    ytd11 = ytd4 + week["foreignNetBn"]["thisWeek"]
    note("indonesia flows", "foreign net in IDX shares, 2026 to 11 December", ytd11 / 1000, "IDR tn", "2026-12-11",
         "actual", "IDX weekly statistics")
    note("indonesia flows", "foreign net in IDX shares, week to 11 December", week["foreignNetBn"]["thisWeek"] / 1000,
         "IDR tn", "2026-12-11", "actual", "IDX weekly statistics")
    ihsg = yahoo_close("yahoo_JKSE_1y.json")
    base = float(pd.read_csv(lib.OUTPUTS / "stage3" / "expected_returns.csv").set_index("market").loc["Indonesia", "base"])
    last = day(ihsg.index[-1])
    for metric, value, unit in [
            ("IHSG, last close", ihsg.iloc[-1], "index"),
            ("IHSG, change since the close of 11 December", (ihsg.iloc[-1] / ihsg.loc[:BOOK_CUT].iloc[-1] - 1) * 100, "%"),
            ("IHSG, change over 13 weeks", (ihsg.iloc[-1] / on(ihsg, ihsg.index[-1] - pd.Timedelta(weeks=13)) - 1) * 100, "%"),
            ("IHSG, one-year high", ihsg.max(), "index"),
            ("IHSG, below its one-year high", (1 - ihsg.iloc[-1] / ihsg.max()) * 100, "%"),
            ("IHSG, rise needed to reach the Stage 3 base", (base / ihsg.iloc[-1] - 1) * 100, "%")]:
        note("indonesia flows", metric, float(value), unit, last, "actual" if "needed" not in metric else "model",
             "Yahoo Finance" if "needed" not in metric else "Yahoo Finance and Stage 3")
    import pymupdf
    page = pymupdf.open(RAW / "djppr_nonresident_sbn_2026.pdf")[0].get_text()
    totals = re.search(r"Total\s*\n((?:\s*[\d.]+\s*\n){5})", page).group(1).split()
    jan, may = float(totals[0].replace(".", "")) / 1000, float(totals[4].replace(".", "")) / 1000
    note("indonesia flows", "tradable government securities held by non-residents, January 2026", jan, "IDR tn",
         "2026-01-31", "actual", "DJPPR")
    note("indonesia flows", "the same, May 2026", may, "IDR tn", "2026-05-31", "actual", "DJPPR")


# --- one reading -------------------------------------------------------------

def diffusion():
    """Each indicator reads easier or tighter against its own neutral point (no change over 26 weeks, zero for a spread
    or an index defined around zero, half of the days for a share of days). The reading is the majority and the share
    that agrees. Twenty-six weeks keep the slow balance sheet series from reading noise as direction."""
    v = {(r["section"], r["metric"]): r["value"] for r in summary}
    tests = [
        ("quantity", "Fed total assets up over 26 weeks", v[("plumbing", "Federal Reserve total assets: change over 26 weeks")] > 0),
        ("quantity", "bank reserves up over 26 weeks", v[("plumbing", "bank reserves, weekly average: change over 26 weeks")] > 0),
        ("quantity", "assets less TGA and reverse repo up over 26 weeks", v[("plumbing", "the same: change over 26 weeks")] > 0),
        ("quantity", "Treasury cash not planned to rise by March",
         v[("treasury", "cash balance rise from the last Wednesday to the March assumption")] <= 0),
        ("funding", "SOFR at or below the rate on reserves (20-day average)",
         v[("funding", "SOFR less the rate on reserves, 20-day average")] <= 0),
        ("funding", "SOFR above the rate on reserves on fewer than half of the last 63 days",
         v[("funding", "days SOFR was above the rate on reserves, last 63 trading days")] < 50),
        ("funding", "reserves at end March above the level where SOFR sat above the rate on reserves most days",
         v[("reserves to March", "Fed buys at the pace of the last 13 weeks, Treasury cash reaches $1.0tn: reserves at end March 2027")] > 2900),
        ("price", "financial conditions looser than average (NFCI below zero)",
         v[("conditions", "Chicago Fed financial conditions (NFCI)")] < 0),
        ("price", "financial conditions loosening over 26 weeks",
         v[("conditions", "Chicago Fed financial conditions (NFCI): change over 26 weeks")] < 0),
        ("price", "10-year real yield down over 26 weeks", v[("conditions", "10-year real yield (TIPS): change over 26 weeks")] < 0),
        ("price", "dollar index (DXY) down over 26 weeks", v[("conditions", "dollar index (DXY): change over 26 weeks")] < 0),
        ("price", "Baa spread narrower over 26 weeks",
         v[("conditions", "Baa spread over the 10-year Treasury: change over 26 weeks")] < 0),
    ]
    rows = [{"pillar": p, "indicator": name, "reads_easy": int(bool(x))} for p, name, x in tests]
    for pillar in ["quantity", "funding", "price"]:
        mine = [x for p, _, x in tests if p == pillar]
        rows.append({"pillar": pillar, "indicator": f"reading: indicators easy out of {len(mine)}",
                     "reads_easy": sum(bool(x) for x in mine)})
    lib.write_csv(pd.DataFrame(rows), OUT / "diffusion.csv")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    series, ratio, banks = plumbing()
    peak = funding()
    for label, when in [("before", series["reserves"][series["reserves"].index <= peak].index[-1]),
                        ("after", series["reserves"][series["reserves"].index > peak].index[0])]:
        note("funding", f"bank reserves, Wednesday level, the Wednesday {label} that peak", series["reserves"].loc[when], "USD bn",
             day(when), "actual", "FRED, H.4.1")
    treasury(series, ratio, banks)
    scarcity(series, banks)
    conditions()
    fed_path()
    bank_indonesia()
    dollar_credit()
    table = quarterly_table()
    links(table)
    transmission(table)
    indonesia_flows()
    diffusion()
    lib.write_csv(pd.DataFrame(summary), OUT / "liquidity_summary.csv")
    names = ["WALCL", "TREAST", "WSHOMCB", "WRESBAL", "WDTGAL", "WTREGEN", "RRPONTSYD", "WLRRAFOIAL", "WCURCIR",
             "WMTSECL1", "WRBWFRBL", "SWPT", "TLAACBW027SBOG", "GDP", "SOFR", "IORB", "EFFR", "SOFR99", "RPONTSYD", "DFII10",
             "T10YIE", "DGS10", "THREEFYTP10", "NFCI", "ANFCI", "NFCICREDIT", "NFCILEVERAGE", "BAA10Y", "DTWEXBGS",
             "DTWEXAFEGS", "DTWEXEMEGS"]
    inputs = [RAW / f"fred_{n}.csv" for n in names] + [lib.PROCESSED / "monthly_panel.csv"]
    inputs = [p for p in inputs if p.exists()]
    inputs += [LATEST / p.name for p in LATEST.glob("*") if p.is_file()]
    inputs += [RAW / n for n in ["treasury_borrowing_2026-11-02.html", "treasury_mspd_marketable.json",
                                 "fomc_implementation_2026-12-09.html", "fomc_projections_2026-12-09.csv",
                                 "bis_gli_usd_nonus.csv", "bis_gli_usd_nonus_yoy.csv", "bis_gli_usd_eme.csv",
                                 "bis_gli_usd_eme_yoy.csv", "djppr_nonresident_sbn_2026.pdf"]]
    lib.manifest(OUT, __file__, inputs)
    for r in summary:
        if r["section"] != "links":
            print(f"{r['section']:18} {r['metric'][:90]:90} {r['value']:12.3f} {r['unit']}")
    print(pd.read_csv(OUT / "links.csv").round(2).to_string())
    print(pd.read_csv(OUT / "diffusion.csv").to_string())


if __name__ == "__main__":
    main()
