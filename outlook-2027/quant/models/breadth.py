"""Stage 4: earnings revisions and market breadth.

Price breadth (share above the 200-day average, advance-decline line, new highs and lows, equal weight against cap
weight, contribution to the year's return), concentration, earnings breadth from filings and from consensus, revision
breadth, surprise ratios, regional momentum, and one diffusion reading for price and one for earnings.

Sources are described in data/raw/sources.csv. Parts that need the price or analyst files skip when those files are
absent and keep the committed outputs.

    python outlook-2027/quant/models/breadth.py
"""
import gzip
import html.parser
import json
import re

import numpy as np
import openpyxl
import pandas as pd

import lib

RAW, OUT = lib.RAW, lib.OUTPUTS / "stage4"
INPUTS = RAW / "report_inputs"
MAG7 = ["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "GOOG", "META", "TSLA"]
YTD_BASE = "2025-12-31"
FILED_CUT = "2026-12-14"          # the day the SEC company files were taken
summary = []


def dlabel(date):
    """15 December style label of a date."""
    ts = pd.Timestamp(date)
    return f"{ts.day} {ts.strftime('%B')}"


def note(section, metric, value, unit, as_of, kind, source):
    summary.append({"section": section, "metric": metric, "value": value, "unit": unit, "as_of": as_of,
                    "kind": kind, "source": source})


def gz_lines(path):
    with gzip.open(path, "rt", encoding="utf-8") as fh:
        return [ln for ln in fh.read().split("\n") if ln]


# --- members -----------------------------------------------------------------

class Table(html.parser.HTMLParser):
    """Rows of the table with id="constituents"."""

    def __init__(self):
        super().__init__()
        self.on, self.row, self.cell, self.rows = False, None, None, []

    def handle_starttag(self, tag, attrs):
        if tag == "table" or tag == "tbody":
            if dict(attrs).get("id") == "constituents":
                self.on = True
        if self.on and tag == "tr":
            self.row = []
        if self.on and tag in ("td", "th"):
            self.cell = []

    def handle_endtag(self, tag):
        if self.on and tag in ("td", "th") and self.cell is not None:
            self.row.append("".join(self.cell).strip())
            self.cell = None
        if self.on and tag == "tr" and self.row:
            self.rows.append(self.row)
        if self.on and tag == "table":
            self.on = False

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)


def members():
    sheet = openpyxl.load_workbook(RAW / "ssga_spy_holdings.xlsx", read_only=True, data_only=True).worksheets[0]
    rows = list(sheet.iter_rows(values_only=True))
    as_of = pd.to_datetime(str(rows[2][1]).replace("As of ", "")).date().isoformat()
    head = next(i for i, r in enumerate(rows) if r and r[0] == "Name")
    held = []
    for r in rows[head + 1:]:
        if not r or not r[1]:
            break
        if re.fullmatch(r"[A-Z]{1,5}(\.[A-Z])?", str(r[1]).strip()):
            held.append({"ticker": str(r[1]).strip(), "name": r[0], "weight": float(r[4]), "shares": float(r[6])})
    held = pd.DataFrame(held).set_index("ticker")
    held["weight"] /= held["weight"].sum()
    table = Table()
    table.feed((RAW / "wikipedia_sp500.html").read_text(encoding="utf-8"))
    head = table.rows[0]
    wiki = {r[head.index("Symbol")]: (r[head.index("GICS Sector")], int(r[head.index("CIK")])) for r in table.rows[1:]}
    held["sector"] = [wiki.get(t, ("not matched", 0))[0] for t in held.index]
    held["cik"] = [wiki.get(t, ("", 0))[1] for t in held.index]
    return held, as_of


def roll_to_last_price(m, held_date):
    """The holdings file is dated a day before the last close. Weights are market values, so they move to the last close
    with each member's return since the holdings date. The weights stay those of the 500-odd members held on that date."""
    px = prices("2100-01-01")
    last = px["^GSPC"].dropna().index[-1]
    if last <= pd.Timestamp(held_date):
        return m, held_date
    book = px.ffill(limit=5)
    r = (book.loc[last] / book.loc[:held_date].iloc[-1] - 1).reindex(m.index).fillna(0.0)
    m = m.copy()
    m["weight"] = m.weight * (1 + r)
    m["weight"] /= m.weight.sum()
    note("concentration", "weights rolled forward from the holdings date to the last close", len(m), "members",
         last.date().isoformat(), "model", f"SPY holdings of {held_date} moved with each member's return to the close")
    return m, last.date().isoformat()


# --- concentration -----------------------------------------------------------

def concentration(m, as_of):
    w = m.weight.sort_values(ascending=False)
    hhi = float((w ** 2).sum())
    rows = [("companies held", len(w), "count"), ("largest holding", w.iloc[0] * 100, "% of index"),
            ("top 5 holdings", w.iloc[:5].sum() * 100, "% of index"),
            ("top 10 holdings", w.iloc[:10].sum() * 100, "% of index"),
            ("top 50 holdings", w.iloc[:50].sum() * 100, "% of index"),
            ("Magnificent 7 (8 share lines)", m.weight.reindex(MAG7).sum() * 100, "% of index"),
            ("effective number of stocks (1 / sum of squared weights)", 1 / hhi, "count"),
            ("information technology sector", m[m.sector == "Information Technology"].weight.sum() * 100, "% of index")]
    for metric, value, unit in rows:
        note("concentration", metric, value, unit, as_of, "actual", "SPY holdings (State Street)")
    top = m.sort_values("weight", ascending=False).head(10)[["name", "sector", "weight"]]
    top["weight"] *= 100
    lib.write_csv(top.reset_index(), OUT / "concentration_top10.csv")
    sectors = m.groupby("sector").weight.sum().sort_values(ascending=False) * 100
    lib.write_csv(sectors.rename("weight_pct").reset_index(), OUT / "sector_weights.csv")


# --- price breadth -----------------------------------------------------------

def prices(as_of):
    out = {}
    for line in gz_lines(RAW / "yahoo_sp500_close_5y.jsonl.gz"):
        for item in json.loads(line)["spark"]["result"]:
            data = item["response"][0]
            offset = data["meta"].get("gmtoffset", 0)
            days = pd.to_datetime([t + offset for t in data["timestamp"]], unit="s").normalize()
            series = pd.Series(data["indicators"]["quote"][0]["close"], index=days, dtype=float)
            out[item["symbol"].replace("-", ".")] = series[~series.index.duplicated(keep="last")]
    frame = pd.DataFrame(out).sort_index()
    return frame[frame.index <= as_of]


def price_breadth(m, as_of):
    px = prices(as_of)
    index, equal = px["^GSPC"].dropna(), px["^SPXEW"].dropna()
    names = [t for t in m.index if t in px.columns]
    p = px[names].loc[index.index].ffill(limit=5)         # a missing close takes the last one, for up to five days
    note("price breadth", "members with prices", len(names), "count", as_of, "actual", "Yahoo Finance")
    sma200, sma50 = p.rolling(200, min_periods=200).mean(), p.rolling(50, min_periods=50).mean()
    valid = sma200.notna() & p.notna()
    D = dlabel(as_of)
    note("price breadth", f"members with a 200-day average on {D}", int(valid.iloc[-1].sum()), "count", as_of,
         "actual", "Yahoo Finance")
    raw = px[names].loc[index.index]                          # the same closes with no carry-forward
    sma_raw = raw.rolling(200, min_periods=200).mean()
    ok_raw = sma_raw.iloc[-1].notna() & raw.iloc[-1].notna()
    note("price breadth", "members with a 200-day average when no close is carried forward", int(ok_raw.sum()), "count", as_of,
         "actual", "Yahoo Finance")
    note("price breadth", "share above the 200-day average when no close is carried forward",
         float(((raw.iloc[-1] > sma_raw.iloc[-1]) & ok_raw).sum() / ok_raw.sum() * 100), "%", as_of, "actual", "Yahoo Finance")
    enough = valid.sum(axis=1) >= 0.8 * len(names)          # days with a 200-day average for most members
    above200 = (((p > sma200) & valid).sum(axis=1)[enough] / valid.sum(axis=1)[enough]) * 100
    valid50 = sma50.notna() & p.notna()
    above50 = (((p > sma50) & valid50).sum(axis=1)[enough] / valid50.sum(axis=1)[enough]) * 100
    change = p.diff()
    adv, dec = (change > 0).sum(axis=1), (change < 0).sum(axis=1)
    ad = (adv - dec).cumsum()
    hi = ((p >= p.rolling(252, min_periods=252).max()) & p.notna()).sum(axis=1)
    lo = ((p <= p.rolling(252, min_periods=252).min()) & p.notna()).sum(axis=1)
    daily = pd.DataFrame({"sp500": index, "sp500_equal_weight": equal, "pct_above_200d": above200,
                          "pct_above_50d": above50, "advances": adv, "declines": dec, "ad_line": ad,
                          "new_52w_highs": hi, "new_52w_lows": lo}).loc[above200.index]
    daily.index.name = "date"
    lib.write_csv(daily.reset_index().assign(date=lambda d: d.date.dt.strftime("%Y-%m-%d")), OUT / "breadth_daily.csv")

    source = "Yahoo Finance closes, members as of the holdings date"
    ytd = daily.loc["2026-01-01":]
    lead = ((ytd.sp500_equal_weight / daily.loc[:YTD_BASE].iloc[-1].sp500_equal_weight)
            - (ytd.sp500 / daily.loc[:YTD_BASE].iloc[-1].sp500)) * 100
    last = daily.iloc[-1]
    year = daily[daily.index > daily.index[-1] - pd.DateOffset(years=1)]
    base = daily.loc[:YTD_BASE].iloc[-1]
    recent = daily.iloc[-5:]
    for metric, value, unit in [
            ("share above 200-day average", last.pct_above_200d, "%"),
            ("share above 200-day average, end 2025", base.pct_above_200d, "%"),
            ("share above 200-day average, 12-month average", year.pct_above_200d.mean(), "%"),
            ("share above 200-day average, percentile of history since " + str(daily.index[0].year),
             (daily.pct_above_200d < last.pct_above_200d).mean() * 100, "percentile"),
            ("share above 50-day average", last.pct_above_50d, "%"),
            ("advance-decline line change in 12 months", last.ad_line - year.ad_line.iloc[0], "net advances"),
            ("advance-decline line below its 12-month high", year.ad_line.max() - last.ad_line, "net advances"),
            ("advance-decline line against its 200-day average",
             last.ad_line - daily.ad_line.rolling(200).mean().iloc[-1], "net advances"),
            ("new 52-week highs", last.new_52w_highs, "count"), ("new 52-week lows", last.new_52w_lows, "count"),
            ("S&P 500 level", last.sp500, "index"),
            ("S&P 500 below its 12-month high", (1 - last.sp500 / year.sp500.max()) * 100, "%"),
            ("S&P 500 price return in 2026", (last.sp500 / base.sp500 - 1) * 100, "%"),
            ("S&P 500 Equal Weight price return in 2026", (last.sp500_equal_weight / base.sp500_equal_weight - 1) * 100, "%"),
            ("S&P 500 price return since 30 September", (last.sp500 / daily.loc[:"2026-09-30"].iloc[-1].sp500 - 1) * 100, "%"),
            ("S&P 500 Equal Weight price return since 30 September",
             (last.sp500_equal_weight / daily.loc[:"2026-09-30"].iloc[-1].sp500_equal_weight - 1) * 100, "%"),
            ("S&P 500 price return, 2026 to 30 September",
             (daily.loc[:"2026-09-30"].iloc[-1].sp500 / base.sp500 - 1) * 100, "%"),
            ("S&P 500 Equal Weight price return, 2026 to 30 September",
             (daily.loc[:"2026-09-30"].iloc[-1].sp500_equal_weight / base.sp500_equal_weight - 1) * 100, "%"),
            ("days in 2026 on which equal weight led the S&P 500, year to date", int((lead > 0).sum()), "count"),
            ("trading days in 2026", len(lead), "count"),
            ("equal weight lead over the S&P 500, year to date, 30 September", lead.loc[:"2026-09-30"].iloc[-1], "points"),
            ("equal weight lead over the S&P 500, year to date, at the 6 October peak", lead.loc[:"2026-10-06"].iloc[-1], "points"),
            (f"equal weight lead over the S&P 500, year to date, {D}", lead.iloc[-1], "points"),
            (f"S&P 500 price return in the week to {D}",
             (last.sp500 / daily.loc[:pd.Timestamp(as_of) - pd.Timedelta(days=7)].iloc[-1].sp500 - 1) * 100, "%"),
            ("S&P 500 close at the low of the last five sessions", recent.sp500.min(), "index"),
            ("S&P 500 price return from the low of the last five sessions", (last.sp500 / recent.sp500.min() - 1) * 100, "%"),
            ("share above 200-day average, lowest of the last five sessions", recent.pct_above_200d.min(), "%"),
            ("members advancing on the last day", last.advances, "count"),
            ("members declining on the last day", last.declines, "count"),
            ("equal weight lead over the S&P 500, year to date, end of February", lead.loc[:"2026-02-28"].iloc[-1], "points"),
            ("equal weight lead over the S&P 500, year to date, end of April", lead.loc[:"2026-04-30"].iloc[-1], "points"),
            ("equal weight lead over the S&P 500, year to date, end of May", lead.loc[:"2026-05-31"].iloc[-1], "points"),
            ("days in 2026 on which equal weight trailed the S&P 500, year to date", int((lead < 0).sum()), "count"),
            ("median equal weight lead over the S&P 500 in 2026, year to date", float(lead.median()), "points"),
            ("S&P 500 price return since the 6 October peak", (last.sp500 / daily.loc[:"2026-10-06"].iloc[-1].sp500 - 1) * 100, "%"),
            ("S&P 500 Equal Weight price return since the 6 October peak",
             (last.sp500_equal_weight / daily.loc[:"2026-10-06"].iloc[-1].sp500_equal_weight - 1) * 100, "%"),
            ("share above 200-day average, 30 September", daily.loc[:"2026-09-30"].iloc[-1].pct_above_200d, "%"),
            ("S&P 500 peak close in the last 12 months", year.sp500.max(), "index")]:
        note("price breadth", metric, value, unit, as_of, "actual", source)
    note("price breadth", "highest equal weight lead over the S&P 500 in 2026", float(lead.max()), "points",
         lead.idxmax().date().isoformat(), "actual", source)
    note("price breadth", "last day on which equal weight trailed the S&P 500", float(lead[lead < 0].iloc[-1]), "points",
         lead[lead < 0].index[-1].date().isoformat(), "actual", source)
    contributions(m, p, index, as_of)


def contributions(m, p, index, as_of):
    """Contribution to the year's price return. Weights at the start of the year are backed out of today's weights."""
    start, end = p.loc[:YTD_BASE].iloc[-1], p.iloc[-1]
    r = (end / start - 1).dropna()
    w0 = m.weight.reindex(r.index) / (1 + r)
    w0 /= w0.sum()
    c = w0 * r
    total = c.sum()
    index_return = index.iloc[-1] / index.loc[:YTD_BASE].iloc[-1] - 1
    order = c.sort_values(ascending=False)
    source = "Yahoo Finance closes and SPY weights, Longhand calculation"
    for metric, value, unit in [
            ("return of current members at start-of-year weights", total * 100, "%"),
            ("S&P 500 price return in 2026, same window", index_return * 100, "%"),
            ("median member price return in 2026", r.median() * 100, "%"),
            ("share of members beating the S&P 500 in 2026", (r > index_return).mean() * 100, "%"),
            ("share of members with a positive price return in 2026", (r > 0).mean() * 100, "%"),
            ("contribution of the Magnificent 7", c.reindex(MAG7).sum() * 100, "points"),
            ("contribution of the top 10 contributors", order.iloc[:10].sum() * 100, "points"),
            ("return without the top 10 contributors", (total - order.iloc[:10].sum()) / (1 - w0[order.index[:10]].sum()) * 100, "%"),
            ("return without the Magnificent 7", (total - c.reindex(MAG7).sum()) / (1 - w0.reindex(MAG7).sum()) * 100, "%")]:
        note("contribution", metric, value, unit, as_of, "model", source)
    table = pd.DataFrame({"contribution_pts": c * 100, "price_return_pct": r * 100, "start_weight_pct": w0 * 100})
    table = table.sort_values("contribution_pts", ascending=False)
    table.index.name = "ticker"
    lib.write_csv(pd.concat([table.head(10), table.tail(10)]).reset_index(), OUT / "contributions_2026.csv")


def equal_vs_cap(as_of):
    series = {}
    for t in ["RSP", "SPY"]:
        data = json.loads((RAW / f"yahoo_{t}_monthly.json").read_text(encoding="utf-8"))["chart"]["result"][0]
        months = pd.to_datetime(data["timestamp"], unit="s").to_period("M")             # monthly bars are stamped at the start of the month, UTC
        s = pd.Series(data["indicators"]["adjclose"][0]["adjclose"], index=months, dtype=float).dropna()
        series[t] = s[~s.index.duplicated(keep="last")]
    f = pd.DataFrame(series).dropna()
    f = f[f.index < pd.Period(as_of, "M")]                                           # complete months only, to 30 November
    ratio = f.RSP / f.SPY
    rel12 = (ratio / ratio.shift(12) - 1).dropna() * 100
    out = pd.DataFrame({"rsp_total_return_index": f.RSP, "spy_total_return_index": f.SPY, "ratio": ratio,
                        "relative_12m_pct": ratio.pct_change(12) * 100})
    out.index.name = "month"
    lib.write_csv(out.reset_index().assign(month=lambda d: d.month.astype(str)), OUT / "equal_vs_cap_monthly.csv")
    source = "Yahoo Finance RSP and SPY, dividends reinvested"
    last, base = f.iloc[-1], f.loc[pd.Period("2025-12", "M")]
    for metric, value, unit in [
            ("equal weight total return in 2026 to 30 November (RSP)", (last.RSP / base.RSP - 1) * 100, "%"),
            ("cap weight total return in 2026 to 30 November (SPY)", (last.SPY / base.SPY - 1) * 100, "%"),
            ("equal weight less cap weight, last 12 months to 30 November", rel12.iloc[-1], "%"),
            ("that 12-month gap, percentile since " + str(rel12.index[0].year), (rel12 < rel12.iloc[-1]).mean() * 100,
             "percentile"),
            ("equal weight less cap weight, 3 years", (ratio.iloc[-1] / ratio.iloc[-37] - 1) * 100, "%"),
            ("equal weight less cap weight, 10 years", (ratio.iloc[-1] / ratio.iloc[-121] - 1) * 100, "%"),
            ("equal to cap ratio below its highest month since listing", (1 - ratio.iloc[-1] / ratio.max()) * 100, "%")]:
        note("equal weight", metric, value, unit, as_of, "actual", source)


# --- earnings already reported (SEC) -----------------------------------------

FORMS = ("10-Q", "10-K", "10-Q/A", "10-K/A")


def quarterly(facts):
    """Value of each calendar quarter. Filers give year-to-date totals, so a quarter that is only inside a total (the
    fourth fiscal quarter in particular) is the difference between that total and the one before it. Later filings win."""
    ytd = {}
    for f in facts:
        if "start" in f and f.get("form") in FORMS:
            key = (f["start"], f["end"])
            if key not in ytd or f["filed"] > ytd[key][1]:
                ytd[key] = (f["val"], f["filed"])
    out, by_start = {}, {}
    for (start, end), (value, _) in ytd.items():
        by_start.setdefault(start, []).append((pd.Timestamp(end), value))
        if 60 <= (pd.Timestamp(end) - pd.Timestamp(start)).days <= 100:         # a quarter, not a short stub
            out[pd.Timestamp(end)] = value
    for items in by_start.values():
        items.sort()
        for (e0, v0), (e1, v1) in zip(items, items[1:]):
            if 60 <= (e1 - e0).days <= 100 and e1 not in out:
                out[e1] = v1 - v0
    return {str((end - pd.Timedelta(days=45)).to_period("Q")): v for end, v in sorted(out.items())}


def filed(*tags):
    """Quarterly values per company. Where a company does not use the first tag for a quarter, the next one fills it."""
    data = {}
    for tag in tags:
        for line in gz_lines(RAW / f"sec_{tag}.jsonl.gz"):
            d = json.loads(line)
            values = quarterly(d["units"].get("USD", []))
            have = data.setdefault(int(d["cik"]), {})
            for quarter, value in values.items():
                have.setdefault(quarter, value)
    return data


NET = ("NetIncomeLoss", "ProfitLoss", "NetIncomeLossAvailableToCommonStockholdersBasic")


def nine_months(data, cik, year):
    values = [data.get(cik, {}).get(f"{year}Q{i}") for i in (1, 2, 3)]
    return None if any(v is None for v in values) else sum(values)


def reported(m, as_of):
    firms = m.groupby("cik").agg(weight=("weight", "sum"), sector=("sector", "first"))
    mag7 = set(m.loc[m.index.intersection(MAG7), "cik"])
    firms["mag7"] = firms.index.isin(mag7)
    names = m.drop_duplicates("cik").reset_index().set_index("cik").ticker
    rows = []
    for tags, label in [(NET, "net income"), (("OperatingIncomeLoss",), "operating income")]:
        data = filed(*tags)
        for year in (2024, 2025, 2026):
            recs = []
            for cik in firms.index:
                prev, cur = nine_months(data, cik, year - 1), nine_months(data, cik, year)
                if prev is not None and cur is not None:
                    recs.append((cik, prev, cur))
            d = pd.DataFrame(recs, columns=["cik", "prev", "cur"]).set_index("cik").join(firms)
            d["delta"] = d.cur - d.prev
            up = d.delta.sort_values(ascending=False)
            total, pos = d.delta.sum(), d[d.prev > 0]
            mag, rest = d[d.mag7], d[~d.mag7]
            rows.append({"measure": label, "period": f"first nine months of {year} against {year - 1}",
                         "companies": len(d), "index_weight_covered_pct": d.weight.sum() * 100,
                         "aggregate_growth_pct": total / d.prev.sum() * 100,
                         "growth_without_mag7_pct": rest.delta.sum() / rest.prev.sum() * 100,
                         "mag7_growth_pct": mag.delta.sum() / mag.prev.sum() * 100,
                         "mag7_share_of_increase_pct": mag.delta.sum() / total * 100,
                         "top10_share_of_increase_pct": up.iloc[:10].sum() / total * 100,
                         "companies_for_half_of_increase": int(np.searchsorted(up.cumsum().to_numpy(), total / 2) + 1),
                         "median_company_growth_pct": ((pos.cur / pos.prev - 1) * 100).median(),
                         "left_out_of_median": len(d) - len(pos),
                         "share_of_companies_up_pct": (d.delta > 0).mean() * 100,
                         "top10_contributors": " ".join(names.reindex(up.index[:10]))})
    out = pd.DataFrame(rows)
    lib.write_csv(out, OUT / "earnings_reported.csv")
    source = "SEC filings (XBRL company concepts), Longhand calculation"
    for r in rows:
        note("reported earnings", f"{r['measure']} {r['period'].split()[4]}: top10 share of increase",
             r["top10_share_of_increase_pct"], "%", FILED_CUT, "actual", source)
        if r["period"].startswith("first nine months of 2026"):
            for key in ["aggregate_growth_pct", "growth_without_mag7_pct", "mag7_share_of_increase_pct",
                        "top10_share_of_increase_pct", "median_company_growth_pct", "share_of_companies_up_pct"]:
                note("reported earnings", f"{r['measure']}: {key.replace('_', ' ').replace(' pct', '')}", r[key],
                     "%", FILED_CUT, "actual", source)
            note("reported earnings", f"{r['measure']}: companies left out of the median (earnings a year earlier zero or negative)",
                 r["left_out_of_median"], "count", FILED_CUT, "actual", source)
    # non-operating income of the Magnificent 7, to show how much of net income growth is not from operations
    other = filed("NonoperatingIncomeExpense")
    have = [c for c in mag7 if nine_months(other, c, 2025) is not None and nine_months(other, c, 2026) is not None]
    for y in (2025, 2026):
        note("reported earnings", f"Magnificent 7 non-operating income, first nine months of {y}",
             sum(nine_months(other, c, y) for c in have) / 1e9, "USD bn", FILED_CUT, "actual", source)
    note("reported earnings", "Magnificent 7 companies with non-operating income filed", len(have), "count", FILED_CUT,
         "actual", source)


# --- expectations: revisions, guidance, surprises (FactSet) ------------------

def factset():
    both = pd.concat([pd.read_csv(INPUTS / "factset_insight.csv"), pd.read_csv(INPUTS / "factset_chart_reads.csv")])
    return both.set_index("fact").value.astype(float)


def sector_earnings(m):
    """Net income of each company in the first nine months of 2026 from filings, with its sector and index weight.
    Earnings are missing where no filing gives all three quarters."""
    firms = m.groupby("cik").agg(sector=("sector", "first"), weight=("weight", "sum"))
    data = filed(*NET)
    return pd.DataFrame([(cik, r.sector, r.weight, nine_months(data, cik, 2026)) for cik, r in firms.iterrows()],
                        columns=["cik", "sector", "weight", "earnings"]).set_index("cik")


def sector_weights(m):
    """Each sector's share of the index's earnings in the first nine months of 2026, from net income in filings, used
    to weight FactSet's sector growth rates. Companies with a loss are left out of the weights."""
    d = sector_earnings(m)
    d = d[d.earnings.notna() & (d.earnings > 0)]
    return d.groupby("sector").earnings.sum() / d.earnings.sum()


def expectations(m, as_of):
    fs = pd.read_csv(INPUTS / "factset_sectors.csv").set_index("sector")
    sectors = fs.drop("S&P 500")
    f = factset()
    d = "2026-12-18"
    src = "FactSet Earnings Insight, 18 Dec 2026"

    # the 2027 level of sector earnings against the 2025 base, in each vintage: (1 + growth 2026) x (1 + growth 2027)
    level = lambda c26, c27: (1 + fs[c26] / 100) * (1 + fs[c27] / 100)                      # noqa: E731
    fs["eps_2027_level_revision_pct"] = (level("cy2026_growth_now_pct", "cy2027_growth_now_pct")
                                         / level("cy2026_growth_30sep_pct", "cy2027_growth_30sep_pct") - 1) * 100
    fs["eps_2026_revision_pct"] = ((1 + fs.cy2026_growth_now_pct / 100) / (1 + fs.cy2026_growth_30sep_pct / 100) - 1) * 100
    w = sector_weights(m)
    fs["share_of_2026_earnings_pct"] = w.reindex(fs.index) * 100
    fs["contribution_to_2027_growth_pts"] = fs.share_of_2026_earnings_pct * fs.cy2027_growth_now_pct / 100
    sectors = fs.drop("S&P 500")
    total = sectors.contribution_to_2027_growth_pts.sum()
    out = fs.drop(columns=["how_read", "pdf_sha256", "url"]).reset_index()
    lib.write_csv(out, OUT / "expectations_by_sector.csv")

    it = sectors.loc["Information Technology"]
    # how much of the index the sector weights cover, and what the answer is if each sector's earnings are scaled up to
    # its full index weight
    d_all = sector_earnings(m)
    missing, loss, pos = d_all[d_all.earnings.isna()], d_all[d_all.earnings <= 0], d_all[d_all.earnings > 0]
    src_sec = "SEC net income, Longhand calculation"
    for metric, value, unit in [
            ("companies with no net income found in filings", len(missing), "count"),
            ("index weight of companies with no net income found", missing.weight.sum() * 100, "%"),
            ("companies with a loss, left out of the sector weights", len(loss), "count"),
            ("index weight of companies with a loss", loss.weight.sum() * 100, "%"),
            ("index weight covered by the sector weights", pos.weight.sum() * 100, "%")]:
        note("expectations", metric, float(value), unit, FILED_CUT, "model", src_sec)
    covered = pos.groupby("sector").weight.sum()
    scaled = pos.groupby("sector").earnings.sum() * (d_all.groupby("sector").weight.sum() / covered).reindex(covered.index)
    share_scaled = (scaled / scaled.sum()).reindex(sectors.index) * 100
    points_scaled = share_scaled * sectors.cy2027_growth_now_pct / 100
    note("expectations", "scaled to full index weights: technology share of 2026 earnings",
         share_scaled["Information Technology"], "%", FILED_CUT, "model", src_sec)
    note("expectations", "scaled to full index weights: 2027 growth of the S&P 500 weighted from sectors",
         points_scaled.sum(), "%", FILED_CUT, "model", src_sec + " and FactSet growth rates")
    note("expectations", "scaled to full index weights: technology share of the 2027 increase",
         points_scaled["Information Technology"] / points_scaled.sum() * 100, "%", FILED_CUT, "model",
         src_sec + " and FactSet growth rates")
    distorted = ["Communication Services", "Consumer Discretionary"]
    rest = sectors.drop(["Information Technology"] + distorted)
    rows = [
        ("sectors with positive 2027 earnings growth expected, of 11", (sectors.cy2027_growth_now_pct > 0).sum(), "count", "consensus"),
        ("sectors with positive 2026 earnings growth expected, of 11", (sectors.cy2026_growth_now_pct > 0).sum(), "count", "consensus"),
        ("sectors with higher 2027 earnings than on 30 September, of 11", (sectors.eps_2027_level_revision_pct > 0).sum(), "count", "consensus"),
        ("sectors with lower 2027 earnings than on 30 September, of 11", (sectors.eps_2027_level_revision_pct < 0).sum(), "count", "consensus"),
        ("sectors with higher 2026 earnings than on 30 September, of 11", (sectors.eps_2026_revision_pct > 0).sum(), "count", "consensus"),
        ("Energy: change in the 2027 earnings level since 30 September", sectors.loc["Energy", "eps_2027_level_revision_pct"], "%", "consensus"),
        ("Information Technology: change in the 2027 earnings level since 30 September", it.eps_2027_level_revision_pct, "%", "consensus"),
        ("S&P 500: change in the 2027 earnings level since 30 September", fs.loc["S&P 500", "eps_2027_level_revision_pct"], "%", "consensus"),
        ("2027 growth of the S&P 500 weighted from sectors", total, "%", "model"),
        ("2027 growth of the S&P 500 as published", fs.loc["S&P 500", "cy2027_growth_now_pct"], "%", "consensus"),
        ("Information Technology: share of 2026 earnings", it.share_of_2026_earnings_pct, "%", "model"),
        ("Information Technology: points of 2027 growth", it.contribution_to_2027_growth_pts, "points", "model"),
        ("Information Technology: share of the 2027 increase", it.contribution_to_2027_growth_pts / total * 100, "%", "model"),
        ("growth of the other ten sectors in 2027", (total - it.contribution_to_2027_growth_pts)
         / (1 - it.share_of_2026_earnings_pct / 100), "%", "model"),
        ("growth of the other eight sectors in 2027, without the two with 2026 investment gains",
         rest.contribution_to_2027_growth_pts.sum() / (rest.share_of_2026_earnings_pct.sum() / 100), "%", "model"),
        ("Communication Services and Consumer Discretionary: points of 2027 growth",
         sectors.loc[distorted, "contribution_to_2027_growth_pts"].sum(), "points", "model"),
        ("sectors with positive earnings growth in the third quarter, of 11", (sectors.q3_2026_growth_now_pct > 0).sum(), "count", "actual"),
        ("third quarter: sectors where more than one in five companies missed", (sectors.q3_2026_eps_below_estimate_pct > 20).sum(), "count", "actual"),
        ("Q4 2026 earnings estimate, change since 30 September", f.q4_eps_change, "%", "consensus"),
        ("Q4 2026 earnings estimate, average change in a quarter over 10 years", -f.q_eps_change_avg_10y, "%", "actual"),
        ("sectors with higher Q4 earnings than on 30 September, of 11", f.sectors_up_since_30sep, "count", "consensus"),
        ("sectors with lower Q4 earnings than on 30 September, of 11", f.sectors_down_since_30sep, "count", "consensus"),
        ("Information Technology companies that raised their Q4 estimate, share", f["companies_raised_Information Technology"] / f["companies_total_Information Technology"] * 100, "%", "consensus"),
        ("Consumer Discretionary companies that cut their Q4 estimate, share",
         f["companies_cut_Consumer Discretionary"] / f["companies_total_Consumer Discretionary"] * 100, "%", "consensus"),
        ("Q4 guidance: companies guiding up, count", f.guidance_q4_positive, "count", "actual"),
        ("Q4 guidance: companies guiding up, share of those guiding", f.guidance_q4_positive
         / (f.guidance_q4_positive + f.guidance_q4_negative) * 100, "%", "actual"),
        ("Q4 guidance: companies guiding up, five-year average", f.guidance_q4_positive_avg_5y, "count", "actual"),
        ("current-year guidance: companies guiding down, share", f.guidance_fy_negative
         / (f.guidance_fy_positive + f.guidance_fy_negative) * 100, "%", "actual"),
        ("Q3 earnings beat share (final)", fs.loc["S&P 500", "q3_2026_eps_above_estimate_pct"], "%", "actual"),
        ("Q3 earnings beat share, ten-year average", f.eps_beat_share_avg_10y, "%", "actual"),
        ("information technology Q4 growth without semiconductors", f.it_q4_growth_ex_semis, "%", "consensus"),
        ("information technology Q4 growth", f.it_q4_growth, "%", "consensus"),
        ("Magnificent 7 earnings growth expected in 2026", f.mag7_cy2026_growth, "%", "consensus"),
        ("the other 493 earnings growth expected in 2026", f.other493_cy2026_growth, "%", "consensus")]
    for metric, value, unit, kind in rows:
        note("expectations", metric, float(value), unit, d, kind, src if kind != "model" else src + " and SEC net income, Longhand arithmetic")

    # what the index's earnings growth is if technology grows less than the 43% expected, the rest as expected
    others = sectors.drop("Information Technology").contribution_to_2027_growth_pts.sum()
    cases = pd.DataFrame({"technology_growth_pct": [it.cy2027_growth_now_pct, 30.0, 20.0, 10.0, 0.0]})
    cases["index_growth_pct"] = others + cases.technology_growth_pct * it.share_of_2026_earnings_pct / 100
    lib.write_csv(cases, OUT / "technology_growth_sensitivity.csv")
    us = pd.read_csv(lib.OUTPUTS / "stage3" / "expected_returns.csv").set_index("market").loc["United States"]
    close = pd.read_csv(OUT / "breadth_daily.csv").sp500.iloc[-1]
    move = (us.base / close - 1) * 100                      # Stage 3's base level against the latest close
    needed = (move - others) / (it.share_of_2026_earnings_pct / 100)
    for metric, value, unit, kind in [
            ("Stage 3 base level for the S&P 500", us.base, "index", "model"),
            ("Stage 3 base for the S&P 500: price move from the latest close", move, "%", "model"),
            ("Stage 3 base: multiple change needed on consensus earnings",
             ((1 + move / 100) / (1 + us.eps_growth_consensus_pct / 100) - 1) * 100, "%", "model"),
            ("Stage 3 base: multiple change needed on FactSet's 2027 growth", ((1 + move / 100)
                                                                               / (1 + fs.loc["S&P 500", "cy2027_growth_now_pct"] / 100) - 1) * 100, "%", "model"),
            ("points of 2027 growth from the other ten sectors", others, "points", "model"),
            ("points of index growth for each 10 points of technology growth", it.share_of_2026_earnings_pct / 10,
             "points", "model"),
            ("technology growth at which index earnings growth equals the Stage 3 base price move", needed, "%", "model")]:
        sec_based = metric.startswith(("points of 2027 growth from the other", "points of index growth for each", "technology growth at which"))
        note("expectations", metric, float(value), unit, d, kind,
             "Longhand arithmetic on FactSet sector growth, SEC net income and Stage 3" if sec_based
             else "Longhand arithmetic on FactSet sector growth and Stage 3")
    # the two companies FactSet names as the top contributors to 2027 growth. Taking them out also takes their 2026 earnings
    # out of the base, so the drop in the growth rate is a lower bound on their share of the increase
    top2 = f.cy2027_growth - f.cy2027_growth_ex_top2
    two = d_all.loc[[int(m.loc["NVDA", "cik"]), int(m.loc["MU", "cik"])], "earnings"].sum()
    s_two = two / pos.earnings.sum()
    for metric, value, unit, kind in [
            ("2027 growth of the S&P 500 without NVIDIA and Micron", f.cy2027_growth_ex_top2, "%", "consensus"),
            ("drop in the 2027 growth rate when NVIDIA and Micron are left out", top2, "points", "model"),
            ("lower bound on the share of the 2027 increase from NVIDIA and Micron", top2 / f.cy2027_growth * 100, "%", "model"),
            ("NVIDIA and Micron: share of 2026 earnings, first nine months from filings", s_two * 100, "%", "model"),
            ("share of the 2027 increase from NVIDIA and Micron at that share of 2026 earnings",
             (1 - f.cy2027_growth_ex_top2 / f.cy2027_growth * (1 - s_two)) * 100, "%", "model"),
            ("Magnificent 7 earnings growth expected in 2027", f.cy2027_mag7_growth, "%", "consensus"),
            ("the other 493 earnings growth expected in 2027", f.cy2027_other493_growth, "%", "consensus")]:
        note("expectations", metric, float(value), unit, d, kind, src if kind != "model" else src + " and SEC net income, Longhand arithmetic")
    return total


# --- regions -----------------------------------------------------------------

def regions():
    f = pd.read_csv(INPUTS / "jpm_regional_eps.csv")
    w = f.pivot(index="market", columns="as_of", values=["eps_growth_2026", "eps_growth_2027"])
    old, new = sorted(f.as_of.unique())
    level = lambda d: (1 + w["eps_growth_2026"][d] / 100) * (1 + w["eps_growth_2027"][d] / 100)   # noqa: E731
    out = pd.DataFrame({"growth_2026_old_pct": w["eps_growth_2026"][old], "growth_2027_old_pct": w["eps_growth_2027"][old],
                        "growth_2026_now_pct": w["eps_growth_2026"][new], "growth_2027_now_pct": w["eps_growth_2027"][new],
                        "eps_2027_level_revision_pct": (level(new) / level(old) - 1) * 100})
    out = out.sort_values("eps_2027_level_revision_pct", ascending=False).reset_index()
    out["from"], out["to"] = old, new
    lib.write_csv(out, OUT / "regional_momentum.csv")
    for r in out.to_dict("records"):
        note("regional momentum", f"{r['market']}: change in the 2027 EPS level, {old} to {new}",
             r["eps_2027_level_revision_pct"], "%", new, "consensus", "J.P. Morgan AM (FactSet, MSCI), Longhand arithmetic")
    c = pd.read_csv(INPUTS / "msci_concentration.csv")
    lib.write_csv(c[["market", "top_count", "top_weight_pct", "largest", "largest_weight_pct", "second",
                     "second_weight_pct", "top5_weight_pct", "as_of"]], OUT / "market_concentration.csv")


# --- one reading -------------------------------------------------------------

def diffusion():
    """Each indicator reads broad or narrow against its own neutral point: half for a share, zero for a change, a
    majority of sectors, or the indicator's own average where it has one. A pillar reads as the majority of its
    indicators and its confidence is the share that agrees. Price, reported earnings and expected earnings are kept
    apart because they answer different questions."""
    v = {(r["section"], r["metric"]): r["value"] for r in summary}

    def get(section, start):
        return next(x for (sec, k), x in v.items() if sec == section and k.startswith(start))

    history = [get("reported earnings", f"operating income {y}: top10 share") for y in (2024, 2025)]
    tests = [
        ("price", "more than half of members above their 200-day average",
         get("price breadth", "share above 200-day average") > 50),
        ("price", "advance-decline line above its 200-day average",
         get("price breadth", "advance-decline line against its 200-day average") > 0),
        ("price", "equal weight ahead of cap weight over 12 months",
         get("equal weight", "equal weight less cap weight, last 12 months to 30 November") > 0),
        ("price", "more than half of members beat the index in 2026",
         get("contribution", "share of members beating the S&P 500") > 50),
        ("reported earnings", "more than half of companies earned more operating income in 2026 than in 2025",
         get("reported earnings", "operating income: share of companies up") > 50),
        ("reported earnings", "top 10 took less of the operating income increase than in 2024 and 2025",
         get("reported earnings", "operating income 2026: top10 share") < sum(history) / 2),
        ("reported earnings", "growth without the Magnificent 7 at least half of the index's (net income)",
         get("reported earnings", "net income: growth without mag7") >= get("reported earnings", "net income: aggregate growth") / 2),
        ("reported earnings", "share of companies beating Q3 estimates above its ten-year average",
         get("expectations", "Q3 earnings beat share (final)") > get("expectations", "Q3 earnings beat share, ten-year average")),
        ("expected earnings", "a majority of sectors expect higher earnings in 2027",
         get("expectations", "sectors with positive 2027 earnings growth") > 5.5),
        ("expected earnings", "more sectors raised than cut their 2027 earnings since 30 September",
         get("expectations", "sectors with higher 2027 earnings") > get("expectations", "sectors with lower 2027 earnings")),
        ("expected earnings", "more sectors raised than cut their Q4 earnings since 30 September",
         get("expectations", "sectors with higher Q4 earnings") > get("expectations", "sectors with lower Q4 earnings")),
        ("expected earnings", "information technology less than half of the 2027 increase",
         get("expectations", "Information Technology: share of the 2027 increase") < 50),
        ("expected earnings", "companies guiding up above the five-year average",
         get("expectations", "Q4 guidance: companies guiding up, count") > get("expectations", "Q4 guidance: companies guiding up, five-year average")),
    ]
    rows = [{"pillar": p, "indicator": name, "reads_broad": int(bool(x))} for p, name, x in tests]
    for pillar in ["price", "reported earnings", "expected earnings"]:
        mine = [x for p, _, x in tests if p == pillar]
        rows.append({"pillar": pillar, "indicator": f"reading: indicators broad out of {len(mine)}",
                     "reads_broad": sum(bool(x) for x in mine)})
    lib.write_csv(pd.DataFrame(rows), OUT / "diffusion.csv")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    needed = ["yahoo_sp500_close_5y.jsonl.gz", "yahoo_RSP_monthly.json", "ssga_spy_holdings.xlsx"]
    if [n for n in needed if not (RAW / n).exists()]:
        print("price or holdings files absent, keeping the committed stage 4 outputs:", needed)
        return
    m, held_date = members()
    m, as_of = roll_to_last_price(m, held_date)
    concentration(m, as_of)
    price_breadth(m, as_of)
    equal_vs_cap(as_of)
    reported(m, as_of)
    expectations(m, as_of)
    regions()
    diffusion()
    lib.write_csv(pd.DataFrame(summary), OUT / "breadth_summary.csv")
    inputs = [RAW / n for n in ["ssga_spy_holdings.xlsx", "wikipedia_sp500.html", "yahoo_SPY_monthly.json"] + needed]
    inputs += [RAW / f"sec_{t}.jsonl.gz" for t in NET + ("OperatingIncomeLoss", "NonoperatingIncomeExpense")]
    inputs += [INPUTS / n for n in ["jpm_regional_eps.csv", "msci_concentration.csv", "factset_insight.csv",
                                    "factset_sectors.csv", "factset_chart_reads.csv"]]
    lib.manifest(OUT, __file__, inputs)
    for r in summary:
        print(f"{r['section']:18} {r['metric'][:78]:78} {r['value']:12.2f} {r['unit']}")
    print(pd.read_csv(OUT / "diffusion.csv").to_string())


if __name__ == "__main__":
    main()
