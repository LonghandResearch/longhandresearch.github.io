/*
  Longhand Research: the report catalogue.

  Every published report is one entry in the list below. The site sorts
  them by date, so the order here does not matter.

  To publish a new report:
    1. Put the PDF in this folder (reports/).
    2. Add an entry below. "Add report" on the site (author mode) writes
       the entry for you, or publishes it straight into this folder.

  Fields
    id           unique, used in the report's web address
    ticker       the ticker as listed, for example "ADRO", "AAPL" or "0700.HK";
                 leave "" for sector or macro notes
    exchange     optional, for example "IDX", "NYSE" or "HKEX"
    company      company name, or the subject of a sector or macro note
    sector       optional, shown on the report page
    category     "Initiation", "Update", "Sector" or "Macro"
    title        the report headline
    date         publication date, YYYY-MM-DD
    blurb        one or two sentences for the report list
    summary      the longer abstract shown on the report page
    rating       "BUY", "HOLD", "SELL" or null
    currency     the currency of the prices, for example "IDR", "USD" or "HKD"
    price        closing price used in the report, or null
    targetPrice  target price, or null
    upside       % to target; worked out from price and target if left out
    pdfUrl       path to the PDF, for example "reports/My_Report.pdf"
    page         optional: an interactive report that is its own page, for example
                 "power-behind-ai.html"; used instead of a PDF. For an IHSG
                 weekly data edition, use "ihsg-weekly.html?week=YYYY-MM-DD"
    tags         optional list of words the library search also looks at
    pages        optional, number of pages
    fileSize     optional, size of the PDF in bytes
    calls        optional, for one report that rates several companies: a list of
                 {ticker, company, rating, price, targetPrice, upside}. Each one
                 gets its own line on Coverage. Leave rating as null
    extra        optional list of [label, value] pairs for the key data panel
*/
window.LONGHAND_REPORTS = [
{
  "id": "the-ai-race-2026-12-23",
  "ticker": "",
  "exchange": "",
  "company": "Artificial intelligence industry",
  "sector": "Artificial intelligence",
  "category": "Sector",
  "title": "The AI Race: Early in Use, Late in the Build",
  "date": "2026-12-23",
  "blurb": "A quarter of US firms use AI, while the five biggest builders now spend more on capex than their businesses earn in cash. We follow the race from ChatGPT to 22 December 2026 and ask who pays for it.",
  "summary": "In the third quarter of 2026 Amazon, Microsoft, Alphabet, Meta and Oracle spent $230.4bn on capex against $198.6bn of operating cash flow, the first quarter since at least 2024 in which the bill was larger. OpenAI and Anthropic together cover about 17% of the revenue the build needs on our model, if all of that capex is for AI. GPT-6.3 Astra took the lead on Arena in December, two surveys of business buyers put Anthropic first, and Nvidia still earns more in profit than Anthropic, OpenAI and SpaceX's AI arm together take in sales.",
  "tags": ["AI", "OpenAI", "Anthropic", "Claude", "GPT", "Gemini", "DeepSeek", "xAI", "SpaceX", "Nvidia", "Oracle", "hyperscalers", "capex", "chips", "export controls", "open weights"],
  "rating": null,
  "currency": "USD",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "pdfUrl": "",
  "page": "ai-race.html"
},
{
  "id": "asml-2026-12-23",
  "ticker": "ASML",
  "exchange": "Euronext",
  "company": "ASML Holding N.V.",
  "sector": "Semiconductors",
  "category": "Initiation",
  "title": "Stray Light: Fine Work, Thin Pay",
  "date": "2026-12-23",
  "blurb": "Initiating at SELL with low confidence, target €1,036. ASML's business is strong, but at €1,254 our forecast pays a buyer 8.4% a year and we ask for about 10.4%.",
  "summary": "We value ASML at €933 a share against a price of €1,254. Our sales are close to consensus to 2028. The gap is in what comes after and in the return a buyer should ask for. We sorted nine sources on that return into five kinds, and each kind gives SELL. The best known single source would give HOLD. We tested the sales the price needs against the chip tool industry's own forecast and against how fast other large companies have grown. The strongest case against us is ASML's own past. SELL needs the shares to fetch less than 22.5 times earnings at the end of 2030, and at year ends since 2013 they were never below 22.6. The method also has a poor record at timing, so our confidence is low. SELL means we would not own the shares at this price. It is not a case for selling short. The price is the close on 22 December 2026.",
  "tags": [
    "ASML",
    "Netherlands",
    "Semiconductors",
    "EUV",
    "Lithography",
    "AI",
    "China",
    "Equity Research"
  ],
  "rating": "SELL",
  "currency": "EUR",
  "price": 1254,
  "targetPrice": 1036,
  "upside": -17.4,
  "pdfUrl": "reports/ASML_Initiation_Report.pdf",
  "pages": 23,
  "fileSize": 11269112,
  "extra": [
    [
      "Confidence",
      "Low"
    ],
    [
      "Value today, base case",
      "€933"
    ],
    [
      "Bear and bull value",
      "€446, €1,423"
    ],
    [
      "12-month total return",
      "−16.7%"
    ],
    [
      "Market value, diluted",
      "€480.9bn"
    ],
    [
      "P/E 2027, consensus",
      "22.0x"
    ]
  ]
},
{
  "id": "indonesia-banks-2026-12-22",
  "ticker": "",
  "exchange": "IDX",
  "company": "Four Indonesian banks",
  "sector": "Banks",
  "category": "Initiation",
  "title": "Above the Book: Buy Mandiri and BNI, Sell BCA",
  "date": "2026-12-22",
  "blurb": "We start at BUY on Mandiri (target Rp4,850) and BNI (Rp5,100), HOLD on BRI (Rp3,550) and SELL on BCA (Rp5,100). A test on five past years made us stricter about what counts as a BUY.",
  "summary": "We value BCA, BRI, Mandiri and BNI on what each earns above the return a shareholder should ask for. BCA needs a return on equity of 23.1% every year from 2027, above its best year since 2017. Mandiri needs 14.7% and should earn 20.7% this year. A higher government bond yield alone takes about a quarter off our values, close to this year's falls in the shares. The risks are deposit costs that rose about a fifth in one quarter at the state banks, BRI's rising stage 3 loans, and state lending programmes. All four lose money in our bear case. We also ran the method on five past years. It did not predict one-year returns, so a BUY now has to clear two hurdles and BRI just misses. Prices are closes on 22 December 2026.",
  "tags": [
    "BBCA",
    "BBRI",
    "BMRI",
    "BBNI",
    "BCA",
    "BRI",
    "Bank Mandiri",
    "BNI",
    "Indonesia",
    "Banks",
    "Equity Research"
  ],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "calls": [
    {
      "ticker": "BMRI",
      "company": "Bank Mandiri (Persero) Tbk",
      "rating": "BUY",
      "price": 3960,
      "targetPrice": 4850,
      "upside": 22.5
    },
    {
      "ticker": "BBNI",
      "company": "Bank Negara Indonesia (Persero) Tbk",
      "rating": "BUY",
      "price": 3300,
      "targetPrice": 5100,
      "upside": 54.5
    },
    {
      "ticker": "BBRI",
      "company": "Bank Rakyat Indonesia (Persero) Tbk",
      "rating": "HOLD",
      "price": 2970,
      "targetPrice": 3550,
      "upside": 19.5
    },
    {
      "ticker": "BBCA",
      "company": "Bank Central Asia Tbk",
      "rating": "SELL",
      "price": 5975,
      "targetPrice": 5100,
      "upside": -14.6
    }
  ],
  "pdfUrl": "reports/Indonesian_Banks_Initiation_Report.pdf",
  "pages": 22,
  "fileSize": 8136760,
  "extra": [
    [
      "Mandiri (BMRI)",
      "BUY, target Rp4,850"
    ],
    [
      "BNI (BBNI)",
      "BUY, target Rp5,100"
    ],
    [
      "BRI (BBRI)",
      "HOLD, target Rp3,550"
    ],
    [
      "BCA (BBCA)",
      "SELL, target Rp5,100"
    ]
  ]
},
{
  "id": "ihsg-weekly-2026-12-18",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia and US equity markets",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "Jakarta Went Down for Four Days and Came Back in One. We Stay Cautious.",
  "date": "2026-12-22",
  "blurb": "The IHSG fell for four days and won almost all of it back on Friday, ending at 5,191.499, down 0.06%. BBCA, BBRI, BMRI and TLKM made 73% of that day's gain while 334 of 521 stocks fell on the week. The S&P 500 rose 3.33% against our lean. We stay cautious on Jakarta and move to a plain neutral on Wall Street.",
  "summary": "Weekly research on Jakarta and Wall Street for 14 to 18 December. The round trip day by day, what the interim dividends at BBRI and BMRI explain, foreign selling with and without BREN, three large stakes that changed hands, small caps against LQ45 and every IHSG stock's points. Then rate rises in Indonesia, the euro area, Taiwan, the Philippines and Japan, two record lows for the rupiah, the Indonesian budget, the AI rebound in New York, a check of last week's calls and what would change our view.",
  "tags": ["IHSG", "Weekly Market Update", "S&P 500", "Nasdaq", "Dow", "BBRI", "BMRI", "Dividends", "Foreign flow", "Rupiah", "Bank Indonesia", "Central banks", "Treasury yields", "APBN", "United States", "AI"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-12-18"
},
{
  "id": "ihsg-weekly-2026-12-11",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia and US equity markets",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "Jakarta Fell 4% and Our Neutral Call Did Not Warn You. We Turn Cautious.",
  "date": "2026-12-22",
  "blurb": "The IHSG fell 4.00% to 5,194.490 and our neutral call gave no warning. IDX counted Rp3,346.10bn of foreign selling, Rp1,833.75bn of it one private deal in SOHO shares. The S&P 500 lost 3.16% after the Fed raised its rate. We turn cautious on Jakarta and stay neutral on Wall Street, leaning cautious.",
  "summary": "Weekly research on Jakarta and Wall Street for 7 to 11 December. What our neutral call missed and the readings that replace it, foreign flow with and without the SOHO block, the four banks that took 41% of the points, every IHSG stock's points and breadth. Then Asia's sell-off on Friday, the new vice president, the Fed's rate rise and projections, US inflation, credit spreads and the stopgap, the rupiah and what would change our view.",
  "tags": ["IHSG", "Weekly Market Update", "S&P 500", "Nasdaq", "Dow", "Banks", "SOHO", "Foreign flow", "Rupiah", "Federal Reserve", "Inflation", "Treasury yields", "Credit", "United States", "AI"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-12-11"
},
{
  "id": "outlook-2027-2026-12-13",
  "ticker": "",
  "company": "Global markets and commodities",
  "sector": "Macro, equities and commodities",
  "category": "Macro",
  "title": "Outlook 2027: Cheaper Oil, Dearer Money",
  "date": "2026-12-12",
  "blurb": "Oil falls back from the 2026 shock while central banks keep raising rates. We expect Brent at $76 by end-2027 and overweight Japan and Taiwan. The second revision of 22 December tests our own method, follows the money behind the AI buildout and puts every assumption on one page.",
  "summary": "Longhand Outlook 2027 in one book, in seven parts. The 2027 view with our assumptions on one page. Eight markets, each in its own chapter. 71 dated predictions on energy, AI, science, sectors and work. The checks on the view: who pays for the AI buildout, liquidity, what each market is priced for and how many companies carry it. Then the errors we found in our own work, a test of the method on past years, and the record every call is graded on in December 2027. It carries our market report in full and comes with a print edition.",
  "tags": ["Outlook", "2027", "Macro", "Global markets", "Commodities", "Oil", "Central banks", "AI", "Predictions", "United States", "Indonesia", "Japan", "Taiwan", "Korea", "China", "India", "Euro area"],
  "rating": null,
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "outlook-2027-book.html"
},
{
  "id": "ihsg-weekly-2026-12-04",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia and US equity markets",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "Jakarta and Wall Street Both Hung on a Few Big Stocks. We Stay Neutral on Both.",
  "date": "2026-12-07",
  "blurb": "IHSG rose 1.35%, mostly on five stocks, while foreign investors sold a net Rp1,407.26bn, Rp824.24bn of it on the day MSCI's removal of BRPT and BRMS took effect. The S&P 500 ended flat at 7,297.07 after Nvidia and other AI stocks gave back the week on Friday. We stay neutral on both markets.",
  "summary": "Weekly research on Jakarta and Wall Street for 30 November to 4 December. Every IHSG stock's points, MSCI's exits and the metal miners, foreign flow by investor pair and breadth. Then the S&P 500, Nasdaq and Dow day by day, the AI stocks that sank Friday, sectors, the Fed and Treasury yields, the US budget deficit, Indonesia's budget, Danantara and Bank Indonesia, the rupiah, a check of last week's call and what would change our view on each market.",
  "tags": ["IHSG", "Weekly Market Update", "S&P 500", "Nasdaq", "Dow", "MSCI", "Foreign flow", "Mining", "Rupiah", "Federal Reserve", "Treasury yields", "Fiscal policy", "APBN", "United States", "AI"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-12-04"
},
{
  "id": "tsm-2026-11-01",
  "ticker": "TSM",
  "exchange": "NYSE",
  "company": "Taiwan Semiconductor Manufacturing Company",
  "sector": "Semiconductors",
  "category": "Initiation",
  "title": "The Price Arrived Before the Profits.",
  "date": "2026-11-01",
  "blurb": "Initiating at SELL, target $351. TSMC is growing fast, but at $406.13 the price needs about 5 points a year more revenue growth than we model.",
  "summary": "We initiate on TSMC's NYSE ADS with a SELL and a 12-month target of $351 (-13.6%), against a bear, base and bull range of $204, $351 and $579. Revenue grew 21.9% a year from 2020 to 2025 and Q3 2026 ran at a 58.7% operating margin, but our DCF fades revenue growth to 12% by 2030 and operating margin to 54%, with capex of about $62bn this year. At a 10.5% WACC and 3% terminal growth the DCF gives $325 today. The price only works if revenue grows about 5.3 points a year faster over 2027 to 2030 (3.4 points against our 12-month value). The WACC is a judgment, not a regression: at 9% the value is $436 and at 9.5% it is $403.",
  "tags": [
    "TSM",
    "TSMC",
    "Taiwan",
    "Semiconductors",
    "AI",
    "Foundry",
    "Equity Research"
  ],
  "rating": "SELL",
  "currency": "USD",
  "price": 406.13,
  "targetPrice": 351,
  "upside": -13.6,
  "pdfUrl": "reports/TSMC_Initiation_Report.pdf",
  "pages": 12,
  "fileSize": 162941,
  "extra": [
    [
      "Market cap (US$ bn)",
      "2,106"
    ],
    [
      "ADS equivalents (bn)",
      "5.186"
    ],
    [
      "DCF value today",
      "$325"
    ],
    [
      "Operating margin, Q3 2026",
      "58.7%"
    ]
  ]
},
{
  "id": "nvda-2026-10-25",
  "ticker": "NVDA",
  "exchange": "NASDAQ",
  "company": "NVIDIA Corporation",
  "sector": "Semiconductors",
  "category": "Initiation",
  "title": "Not a Cliff. The Road Goes On.",
  "date": "2026-10-25",
  "blurb": "Initiating at BUY, target $285. At $210.96 the price assumes revenue growth of about 15% a year over FY29 to FY31. We expect 25%, fading gradually rather than falling off a cliff.",
  "summary": "We initiate on NVIDIA with a BUY and a 12-month target of $285 (35.1%), against a bear, base and bull range of $182, $285 and $354. Our DCF takes revenue growth from 87% in FY27 to 3% by FY36, with margins falling every year. With the raw 2.22x beta the target is $245, still a BUY by a thin margin. The main risks are custom silicon, customer returns on AI spending, $279bn of supply commitments and up to $105bn of new guarantees tied to OpenAI's data center leases. Prices are closes on 23 October 2026.",
  "tags": ["NVDA", "NVIDIA", "United States", "Semiconductors", "AI", "Data centers", "Equity Research"],
  "rating": "BUY",
  "currency": "USD",
  "price": 210.96,
  "targetPrice": 285,
  "upside": 35.1,
  "pdfUrl": "reports/NVDA_Initiation_Report.pdf",
  "pages": 17,
  "fileSize": 437419,
  "extra": [
    ["Market cap (US$ bn)", "5,104"],
    ["Diluted shares (bn)", "24.2"],
    ["Dividend, yield", "$1.00, 0.5%"],
    ["Expected total return", "35.6%"]
  ]
},
{
  "id": "ihsg-monthly-2026-11",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia and six global markets",
  "sector": "Macro and equities",
  "category": "Macro",
  "title": "Asia's Chip Markets Fell Hard. Five Jakarta Stocks Carried the Month.",
  "date": "2026-11-30",
  "blurb": "IHSG rose 6.67% in November while Taiwan fell 9.05% and South Korea 8.89%. Five stocks made 72.65% of the gain, the typical stock did not move and foreign investors were net sellers.",
  "summary": "Monthly research for November 2026. IHSG against Taiwan, South Korea, Japan, China, the euro area and the United States, every IHSG stock's contribution, foreign flow, the rupiah, a check of last week's call and three testable paths for December.",
  "tags": ["IHSG", "Monthly", "Global markets", "Taiwan", "South Korea", "Japan", "China", "Euro area", "United States", "Foreign flow", "Banks", "Rupiah", "AI"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-11-27"
},
{
  "id": "ihsg-weekly-2026-11-20",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia equity market",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "The World Sold AI. Jakarta Sold Its Miners.",
  "date": "2026-11-23",
  "blurb": "IHSG fell 3.71% on five losing days as four gold and copper miners made a third of the fall. Foreign investors sold on every day, and the rupiah set records after Bank Indonesia raised its rate to 6.00%.",
  "summary": "Weekly research for 16 to 20 November. Audited IDX observations, the miners behind a third of the fall, foreign selling on every day, Bank Indonesia's surprise rate rise and the rupiah's record lows, the one-off negotiated trades in HRUM, WIFI and INET, global markets after the AI sell-off and a check of last week's call.",
  "tags": ["IHSG", "Weekly Market Update", "Foreign flow", "Mining", "Gold", "Bank Indonesia", "Rupiah", "Global markets", "AI"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-11-20"
},
{
  "id": "ihsg-weekly-2026-11-13",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia equity market",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "A Smaller Index, a Narrow Rally",
  "date": "2026-11-15",
  "blurb": "IHSG rose 5.82% as five stocks made 46% of the gain. IDX cut the index from 818 stocks to 522, and a Rp66.8tn ADRO and AADI share transfer doubled reported turnover.",
  "summary": "Weekly research for 9 to 13 November. Audited IDX observations, the 296 concentrated stocks that left IHSG, the ADRO share transfer, foreign buying in three stocks, a rebuild of IDX's index contributions, global markets and a check of last week's call.",
  "tags": ["IHSG", "Weekly Market Update", "Foreign flow", "HSC", "Index methodology", "MSCI", "Rupiah", "Global markets"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-11-13"
},
{
  "id": "ihsg-weekly-2026-11-06",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia equity market",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "A Quiet Week With a Hole in the New Index",
  "date": "2026-11-08",
  "blurb": "IHSG slipped 0.13% while Taiwan, Korea and Japan fell 9% to 12%. A stock 99.64% held by a few accounts added 12.40 points in the cleaned index's first week.",
  "summary": "Weekly research for 2 to 6 November with an October review. Audited IDX observations, the MKNT case, the global AI sell-off, October's 16.70% fall against 33 markets, sukuk demand and a check of last week's call.",
  "tags": ["IHSG", "Weekly Market Update", "Monthly review", "Foreign flow", "HSC", "Global markets", "AI", "Bond yields", "Market governance"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-11-06"
},
{
  "id": "ihsg-weekly-2026-10-30",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia equity market",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "A Bounce Built on Thin Stocks Gave Way",
  "date": "2026-11-01",
  "blurb": "IHSG fell 7.03% on half the foreign selling of the week before. The 81 stocks leaving the index on 2 November lost the most, and government bond buyers pulled away.",
  "summary": "Weekly research for 26 to 30 October. Audited IDX observations, where Rp764tn of lost market value came from, the Fed's split vote, weak bond auction demand and a check of last week's call.",
  "tags": ["IHSG", "Weekly Market Update", "Foreign flow", "HSC", "Bond yields", "Federal Reserve", "Bank Indonesia", "Market governance"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-10-30"
},
{
  "id": "ihsg-weekly-2026-10-23",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia equity market",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "Local Money Bought the Bounce. Foreign Money Sold It.",
  "date": "2026-10-25",
  "blurb": "IHSG rose 4.90% while foreign investors sold a net Rp6.67tn. Local buyers took the other side, and HSC stocks leave IHSG on 2 November.",
  "summary": "Weekly research for 19 to 23 October. Audited IDX observations, who bought and who sold, the high shareholding concentration stocks leaving IHSG and a check of last week's scenarios.",
  "tags": ["IHSG", "Weekly Market Update", "Foreign flow", "Buyback", "Danantara", "HSC", "Free float", "Market governance"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-10-23"
},
{
  "id": "ihsg-weekly-2026-10-16",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia equity market",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "Trust Has a Price. The Market Is Paying.",
  "date": "2026-10-19",
  "blurb": "IHSG fell 14.91%. MSCI proposed standalone status, and a new 7% downside limit raises questions about executable liquidity.",
  "summary": "Weekly research for 12 to 16 October with a 19 October morning addendum. Audited IDX observations, the MSCI consultation, OJK enforcement, free-float arithmetic and conditional valuation scenarios.",
  "tags": ["IHSG", "Weekly Market Update", "MSCI", "Standalone", "Free float", "Foreign flow", "Market governance", "ARB"],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-10-16"
},
{
  "id": "more-nickel-2026-10-15",
  "ticker": "",
  "company": "Indonesia nickel industry",
  "sector": "Nickel mining, processing and manufacturing",
  "category": "Sector",
  "title": "More Nickel. Who Makes the Money?",
  "date": "2026-10-15",
  "blurb": "Indonesia has moved past ore. Mine expansion, export customers and battery chemistry show why greater output does not settle how much value the country keeps.",
  "summary": "An Indonesia industry study with ten years of benchmark and mine-output evidence, provincial reserves, selected industrial localities and product-specific export destinations. Facts, interpretations and conditional cases remain separate. Export receipts are not domestically retained profit.",
  "tags": [
    "Nickel",
    "Indonesia",
    "Downstream processing",
    "Exports",
    "Batteries",
    "Industrial policy"
  ],
  "rating": null,
  "currency": "USD",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "more-nickel.html"
},
{
  "id": "ihsg-weekly-2026-10-09",
  "ticker": "IHSG",
  "exchange": "IDX",
  "company": "Indonesia equity market",
  "sector": "Macro and equities",
  "category": "Update",
  "title": "Prices Recovered. Foreign Selling Persisted.",
  "date": "2026-10-11",
  "blurb": "IHSG gained 0.94% as breadth improved. Official foreign sales eased, negotiated trading lifted turnover, and five liquid large caps still showed estimated foreign net selling.",
  "summary": "IHSG weekly update for 5 to 9 October 2026, checked against IDX statistics, BI JISDOR and issuer disclosures, with five liquid large caps and a documented earnings base.",
  "tags": [
    "IHSG",
    "Weekly Market Update",
    "Foreign Flow",
    "Rupiah",
    "BBCA",
    "BBRI",
    "BMRI",
    "TLKM",
    "ASII"
  ],
  "rating": null,
  "currency": "IDR",
  "price": null,
  "targetPrice": null,
  "upside": null,
  "page": "ihsg-weekly.html?week=2026-10-09"
},
  {
    "id": "the-power-behind-ai-update-2026-10-09",
    "ticker": "",
    "company": "Power, grid, land and data centers",
    "sector": "AI infrastructure and energy, Indonesia",
    "category": "Sector",
    "title": "The Power Behind AI: October Checkpoint",
    "date": "2026-10-09",
    "blurb": "Ten listed-company price paths through 8 October, with a primary-source check of capacity definitions and the next project delivery milestones.",
    "summary": "A dated supplement to the 24 September assessment. Cached IDX closes compare ten listed exposures, while primary market and company releases distinguish operating capacity, construction, campus totals and first-phase targets. Project sources were reviewed on 9 October. The original financial history and valuation models remain in the archive with their own dates.",
    "tags": [
      "AI",
      "Data Centers",
      "Energy",
      "Power",
      "Indonesia",
      "Project delivery",
      "Equity prices"
    ],
    "rating": null,
    "currency": "IDR",
    "price": null,
    "targetPrice": null,
    "upside": null,
    "page": "power-behind-ai-update-2026-10-09.html",
    "extra": [
      [
        "Equity prices",
        "Through 8 October 2026"
      ],
      [
        "Source review",
        "9 October 2026"
      ],
      [
        "Original assessment",
        "24 September 2026"
      ]
    ]
  },
  {
    "id": "coal-in-transition-2026-10-08",
    "ticker": "",
    "company": "Global coal markets and Indonesia",
    "sector": "Energy and coal",
    "category": "Sector",
    "title": "Coal Still Burns. Trade Is Changing.",
    "date": "2026-10-09",
    "blurb": "Coal consumption and the export market can move in different directions. Explore Indonesia's position through demand, prices, a global destination atlas and company evidence.",
    "summary": "A coal sector study separating global consumption, seaborne thermal trade and producer cash economics. Dated IEA forecasts and World Bank price averages frame Indonesia's export position. A BPS coal-and-lignite coverage check, global destination atlas and Bayan/Bukit Asam case studies connect the trade outlook with realised operating and cash evidence. Period-selectable prices, an illustrative scenario lab and conditional 2026-2030 cases keep observations, forecasts and assumptions distinct.",
    "tags": ["Coal", "Indonesia", "Energy", "Thermal coal", "Exports", "China", "India", "Commodities", "Energy transition"],
    "rating": null,
    "currency": "USD",
    "price": null,
    "targetPrice": null,
    "upside": null,
    "page": "coal-in-transition.html",
    "extra": [["First assessment", "8 October 2026"], ["Evidence updated", "9 October 2026"], ["Observed price coverage", "Through September 2026"], ["Volume forecast vintage", "IEA September 2026"], ["Scenario lab", "Illustrative producer assumptions"]]
  },
  {
    "id": "us-treasury-update-2026-10-08",
    "ticker": "",
    "company": "US Treasury market and the US economy",
    "sector": "US rates and economic activity",
    "category": "Macro",
    "title": "Higher Yields, Uneven Effects",
    "date": "2026-10-08",
    "blurb": "Treasury yields and mortgage rates have risen, while spending, business equipment and housing show a mixed economic picture.",
    "summary": "US Treasury yields rose sharply over the three months to 6 October, while mortgage rates also increased. The wider economic picture remains mixed: August consumer spending and equipment measures grew, but housing was less consistent. Seven charts trace the repricing, its financial backdrop and the limits of the available evidence. Higher financing costs are visible; a broad downturn caused by Treasury repricing has yet to be established.",
    "tags": [
      "US Treasury",
      "Bonds",
      "Yields",
      "United States",
      "Federal Reserve",
      "Mortgage Rates",
      "Financial Conditions",
      "Economy"
    ],
    "rating": null,
    "currency": "USD",
    "price": null,
    "targetPrice": null,
    "upside": null,
    "pdfUrl": "reports/US_Treasury_Repricing_Update_2026-10-08.pdf",
    "pages": 9,
    "fileSize": 91174,
    "extra": [
      [
        "Market data cutoff",
        "6 October 2026"
      ],
      [
        "Assessment date",
        "8 October 2026"
      ]
    ]
  },
  {
    "id": "indonesia-ai-power-water-2026-10-05",
    "ticker": "",
    "company": "Indonesia data centers, electricity and water",
    "sector": "AI infrastructure and utilities",
    "category": "Sector",
    "title": "AI Runs on Power and Water",
    "date": "2026-10-05",
    "blurb": "An interactive Indonesia study of electricity demand, cooling water and operating costs, with a resource calculator, project atlas and reproducible research model.",
    "summary": "The investment case for Indonesian AI infrastructure depends on usable power, dependable cooling and pipeline execution. This report separates disclosed capacity from metered consumption, models electricity and direct cooling water under explicit assumptions, and examines local infrastructure requirements. It includes an interactive calculator, a regional project atlas, conditional expansion scenarios, an Excel model and the Python research files. Research cutoff: 4 October 2026.",
    "tags": ["AI", "Indonesia", "Data Centers", "Electricity", "Water", "Infrastructure", "Energy", "Utilities", "Scenarios"],
    "rating": null,
    "currency": "IDR",
    "price": null,
    "targetPrice": null,
    "upside": null,
    "page": "indonesia-ai-datacenter-research/interactive/index.html"
  },
  {
    "id": "inet-2026-09-27",
    "ticker": "INET",
    "exchange": "IDX",
    "company": "Sinergi Inti Andalan Prima Tbk",
    "sector": "Digital infrastructure",
    "category": "Initiation",
    "title": "Priced for a Network Nobody Has Paid For Yet",
    "date": "2026-09-27",
    "blurb": "Initiating at SELL, target Rp175. Revenue rose twenty times on acquisitions, but the internet EBITDA the price assumes does not exist yet.",
    "summary": "We initiate on INET with a SELL and a 12-month target of Rp175 (-39.7%), against a bear, base and bull range of Rp65, Rp158 and Rp325. INET raised about Rp4.2 trillion in H1 2026 but deployed only Rp849 billion by June, on acquisitions and network capacity, and held Rp4.34 trillion in cash. The deals lifted revenue twenty times, mostly through a thin-margin outsourcing business. The internet segment earns 92.6% of operating profit; at Rp290 the market prices roughly double our 2027 base case for its EBITDA at peer multiples.",
    "tags": ["INET", "Indonesia", "Internet", "Fiber", "Subsea cable", "Telecommunications", "Equity Research"],
    "rating": "SELL",
    "currency": "IDR",
    "price": 290,
    "targetPrice": 175,
    "upside": -39.7,
    "pdfUrl": "reports/INET_Initiation_Report.pdf",
    "pages": 24,
    "fileSize": 471328,
    "extra": [
      ["Market cap (Rp tn)", "6.49"],
      ["Shares out. (bn)", "22.37"],
      ["52-week range (Rp, rights adj.)", "157 to 685"],
      ["Price to book (June)", "1.77x"]
    ]
  },
  {
    "id": "ihsg-weekly-2026-10-02",
    "ticker": "IHSG",
    "exchange": "IDX",
    "company": "Indonesia equity market",
    "sector": "Macro and equities",
    "category": "Update",
    "title": "Foreign Selling Deepened. Technology Led the Fall.",
    "date": "2026-10-03",
    "blurb": "The IHSG fell 3.28% as IDX recorded Rp5.04tn of foreign net selling, absorbed by domestic buyers. All eleven sectors fell, and GOTO alone cost the index 36.71 points.",
    "summary": "An English IHSG Weekly Market Update for 28 September to 2 October 2026 built on IDX daily and weekly statistics, Bank Indonesia JISDOR, and primary central-bank releases. It reconciles five daily foreign flows to the weekly total and uses IDX's seller-to-buyer table to show that domestic investors absorbed the selling. It also measures market breadth and all 11 weekly sector indices, traces the leading and lagging stock contributions, shows how one low-priced stock dominated Friday's share volume, and compares the IHSG with its ASEAN peers. The currency-return lab starts from observed JISDOR endpoints.",
    "tags": ["IHSG", "Indonesia", "Weekly Market Update", "Macro", "Foreign Flow", "Rupiah", "GOTO", "Technology"],
    "rating": null,
    "currency": "IDR",
    "price": null,
    "targetPrice": null,
    "upside": null,
    "page": "ihsg-weekly.html?week=2026-10-02"
  },
  {
    "id": "ihsg-weekly-2026-09-25",
    "ticker": "IHSG",
    "exchange": "IDX",
    "company": "Indonesia equity market",
    "sector": "Macro and equities",
    "category": "Update",
    "title": "Foreign Selling Persisted. The Rebound Failed.",
    "date": "2026-09-26",
    "blurb": "The IHSG fell 3.09% as IDX recorded Rp3.16tn of foreign net selling. Official weekly sectors, index movers and BI JISDOR clarify the risk.",
    "summary": "An English IHSG Weekly Market Update for 21–25 September 2026 built on IDX daily and weekly statistics and Bank Indonesia JISDOR. It reconciles five daily foreign flows to the weekly total, ranks all 11 weekly sector indices and traces the leading stock contributions to the IHSG decline. The currency-return lab starts from observed JISDOR endpoints and labels its timing limitation.",
    "tags": ["IHSG", "Indonesia", "Weekly Market Update", "Macro", "Foreign Flow", "Rupiah", "Bank Indonesia", "Federal Reserve"],
    "rating": null,
    "currency": "IDR",
    "price": null,
    "targetPrice": null,
    "upside": null,
    "page": "ihsg-weekly-2026-09-25.html"
  },
  {
    "id": "the-power-behind-ai-2026-09-24",
    "ticker": "",
    "company": "Power, grid, land and data centres",
    "sector": "AI infrastructure and energy, Indonesia",
    "category": "Sector",
    "title": "The Power Behind AI",
    "date": "2026-09-24",
    "blurb": "Indonesia’s data-centre boom is becoming an energy story. Where does the value accrue across power, grid, connectivity, industrial land and data centres?",
    "summary": "Indonesia’s data-centre boom is becoming an energy story. PLN puts installed data-centre IT capacity at about 580 MW in 2026 and projects a power need of 25,297 MW by 2034, while Jakarta’s pipeline has grown to 1,699 MW. This interactive report maps where the economic value accrues across the chain from AI to connectivity, with a power calculator, exposure maps for ten listed companies, a DCF and a seeded Monte Carlo simulation. It makes no recommendations.",
    "tags": [
      "AI",
      "Data Centers",
      "Energy",
      "Power",
      "Infrastructure",
      "Indonesia",
      "Equity Research"
    ],
    "rating": null,
    "price": null,
    "targetPrice": null,
    "upside": null,
    "page": "power-behind-ai.html"
  },
  {
    "id": "macro-2026-09-24",
    "ticker": "",
    "company": "Rates, Currency, and Equities",
    "category": "Macro",
    "title": "Dovish or Hawkish?",
    "date": "2026-09-24",
    "summary": "This report began as a question with no settled answer. For most of 2026 the Federal Reserve sat still while the rupiah fell to the weakest level ever recorded, which is the opposite of what the textbook spillover story predicts. On 16 September the Fed finally moved, and on 23 September Bank Indonesia gave its answer. That pair of decisions is the first clean test of the argument set out here, so this version is written around it.",
    "rating": null,
    "price": null,
    "targetPrice": null,
    "upside": null,
    "pdfUrl": "reports/Dovish_or_Hawkish.pdf",
    "fileSize": 619302
  },
  {
    "id": "sector-2026-09-24",
    "ticker": "",
    "company": "DRAM, NAND, HBM",
    "category": "Sector",
    "title": "The Memory War",
    "date": "2026-09-24",
    "summary": "Memory has been one of the most cyclical corners of the chip industry for more than a decade. Oversupply and falling prices give way to shortages and price spikes, and then the whole thing repeats. Generative AI could break that pattern, or at least bend it. Every AI accelerator that ships needs HBM sitting right next to it, so memory demand is now tied directly to accelerator volumes.",
    "rating": null,
    "currency": "IDR",
    "price": null,
    "targetPrice": null,
    "upside": null,
    "pdfUrl": "reports/The_Memory_War.pdf",
    "fileSize": 6020857
  },
  {
    "id": "adro-2026-09-03",
    "ticker": "ADRO",
    "exchange": "IDX",
    "company": "Alamtri Resources Indonesia Tbk",
    "sector": "Metallurgical coal, mining services, aluminium",
    "category": "Initiation",
    "title": "The Smelter Is the Whole Thesis",
    "date": "2026-09-03",
    "blurb": "Initiating at BUY, fair value IDR 3,354. FY2025 was the trough on price alone; the 500 ktpa aluminium smelter is the re-rating case.",
    "summary": "We initiate on ADRO with a BUY and a fair value of IDR 3,354 (+22.4%), an equal weighting of two DCF variants and two target-multiple approaches. FY2025 was the trough, driven entirely by a 25% fall in metallurgical-coal ASP. At 4.0x FY2027E EV/EBITDA the finished-but-not-yet-earning smelter is close to free; the risk is a slipping ramp, not solvency.",
    "rating": "BUY",
    "currency": "IDR",
    "price": 2740,
    "targetPrice": 3354,
    "upside": 22.4,
    "pdfUrl": "reports/ADRO_Initiation_Report.pdf",
    "pages": 9,
    "fileSize": 725164,
    "extra": [
      ["Market cap (US$ mn)", "4,720"],
      ["Shares out. (bn)", "28.80"],
      ["52-week range (IDR)", "1,640 to 2,840"],
      ["EV/EBITDA FY27E", "4.0x"]
    ]
  }
];
