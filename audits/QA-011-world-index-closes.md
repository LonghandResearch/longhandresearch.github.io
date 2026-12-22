# QA-011: world index changes in the weekly editions

22 December 2026. Self-audit by Claude, the author of the editions. No second agent has reviewed it.

## What was wrong

IDX collects its world table at 16:00 in Jakarta ("Data of today's world indices are collected at 16.00 (Jakarta time)",
daily statistics page 7). On a Friday that means:

- East Asia, Southeast Asia and Australia have closed, or are within a rounding step of their close. These changes were right.
- Europe, the Middle East and Africa are mid-session. The editions called these Thursday closes. They are neither Thursday's nor Friday's close. The 6 November daily shows the FTSE 100 at 10,619.28, down 1.52% on the day, so Thursday closed near 10,783, while the weekly table prints 10,573.16.
- India has minutes or hours left. IDX restated it in three of the eleven weeks.
- The Americas show Thursday's close.

The following week's table prints the finished Friday close in its "last week" column. The correct change runs from one table's
"last week" column to the next one's. `scripts/world-index-closes.mjs` does this from `weekly/idx-global-2026.json`, which holds all
twelve page 8 tables from 25 September to 11 December, read from the page images.

The second suspected fault, a wrong starting close, does not occur in the weekly tables: every East and Southeast Asian close chains
to the next table except one, and that one is not used. It does occur in IDX's October chart (monthly page 20). Its Europe, Brazil and Mexico
changes do not start from the 30 September close.

## Every world figure in the editions

113 lines, 30 of them wrong. "Right" means the published figure equals the change between finished closes.
The editions of 25 September and 16 October state no world index changes.

| Edition | Where | Market | Published | Correct |
| --- | --- | --- | --- | --- |
| 2 October | ASEAN table | Singapore | −1.34% | right |
| 2 October | ASEAN table | Thailand | −2.24% | right |
| 2 October | ASEAN table | Malaysia | −2.44% | right |
| 2 October | ASEAN table | Vietnam | −2.66% | right |
| 2 October | ASEAN table | Indonesia | −3.28% | right |
| 2 October | ASEAN table | Philippines | −3.38% | right |
| 2 October | Text | Japan | +2.93% | right |
| 2 October | Text | Brazil | +2.03% | **+4.71%** |
| 2 October | Text | Indices that fell more than IHSG | 4 | **2** |
| 2 October | Text | Indices that rose | 4 | right |
| 9 October | Text | ASEAN figures | as printed | right |
| 23 October | Explanations table | Japan | −4.03% | right |
| 23 October | Explanations table | Hong Kong | −4.52% | right |
| 23 October | Explanations table | Korea | −2.08% | right |
| 23 October | Explanations table | US, Dow | +1.66% | **+0.41%** |
| 30 October | Explanations table and text | US, Dow | +0.24% | **−0.85%** |
| 6 November | Week chart | Taiwan TSE Weighted | −12.19% | right |
| 6 November | Week chart | Korea KOSPI | −11.71% | right |
| 6 November | Week chart | Japan Nikkei 225 | −9.25% | right |
| 6 November | Week chart | Singapore STI | −3.67% | right |
| 6 November | Week chart | Thailand SET | −3.48% | right |
| 6 November | Week chart | US Nasdaq Composite | −3.37% | right |
| 6 November | Week chart | US S&P 500 | −2.68% | right |
| 6 November | Week chart | US Dow Jones | −0.94% | right |
| 6 November | Week chart | Vietnam VN-Index | −0.93% | right |
| 6 November | Week chart | Indonesia IHSG | −0.13% | right |
| 6 November | Week chart | Malaysia KLCI | +0.06% | right |
| 6 November | Week chart | China SSE Composite | +1.39% | right |
| 6 November | Week chart | Philippines PSEi | +1.44% | right |
| 6 November | Week chart | Hong Kong Hang Seng | +5.10% | right |
| 6 November | Week chart | India SENSEX | +8.82% | right |
| 6 November | Index table | UK level | 10,573.16 | **10,673.90** |
| 6 November | Index table | UK week | −1.46% | **−0.52%** |
| 6 November | Index table | UK October | +1.29% | **+1.17%** |
| 6 November | Index table | Germany level | 25,788.28 | **25,820.36** |
| 6 November | Index table | Germany week | −0.12% | **+0.01%** |
| 6 November | Index table | Germany October | +2.72% | **+2.46%** |
| 6 November | Index table | France level | 8,073.92 | **8,139.00** |
| 6 November | Index table | France week | +1.31% | **+2.13%** |
| 6 November | Index table | France October | +0.13% | **+0.06%** |
| 6 November | Index table | The other 16 rows | as printed | right |
| 6 November | October chart | Indonesia | −16.70% | right |
| 6 November | October chart | Korea | −16.19% | right |
| 6 November | October chart | Brazil | −9.21% | **−9.88%** |
| 6 November | October chart | China | −6.33% | right |
| 6 November | October chart | Taiwan | −5.69% | right |
| 6 November | October chart | Hong Kong | −5.36% | right |
| 6 November | October chart | Singapore | −5.27% | right |
| 6 November | October chart | Japan | −5.19% | right |
| 6 November | October chart | Thailand | −2.59% | right |
| 6 November | October chart | Malaysia | −2.15% | right |
| 6 November | October chart | Vietnam | −1.53% | right |
| 6 November | October chart | Philippines | +0.02% | right |
| 6 November | October chart | India | +2.73% | right |
| 6 November | October chart | US, Dow to 29 Oct | +2.82% | **+1.70%** |
| 6 November | October chart | Mexico | +8.68% | **+8.67%** |
| 13 November | Week chart | Taiwan TSE Weighted | +10.01% | right |
| 13 November | Week chart | Japan Nikkei 225 | +6.46% | right |
| 13 November | Week chart | Indonesia IHSG | +5.82% | right |
| 13 November | Week chart | Korea KOSPI | +4.56% | right |
| 13 November | Week chart | Germany DAX | +3.81% | **+3.60%** |
| 13 November | Week chart | US Nasdaq 100 | +3.53% | right |
| 13 November | Week chart | Thailand SET | +2.67% | right |
| 13 November | Week chart | US S&P 500 | +2.51% | right |
| 13 November | Week chart | UK FTSE 100 | +2.03% | **+2.14%** |
| 13 November | Week chart | Singapore Straits Times | +1.02% | right |
| 13 November | Week chart | India SENSEX | +0.70% | right |
| 13 November | Week chart | China Shanghai Composite | −0.41% | right |
| 13 November | Week chart | Malaysia KLCI | −2.10% | right |
| 13 November | Week chart | Philippines PSEi | −2.92% | right |
| 13 November | Week chart | Hong Kong Hang Seng | −3.45% | right |
| 13 November | Title and deck | Indonesia rank | 3 of 32 | right |
| 20 November | Week chart | India SENSEX | +2.85% | right |
| 20 November | Week chart | Malaysia KLCI | −1.65% | right |
| 20 November | Week chart | Vietnam VN-Index | −2.66% | right |
| 20 November | Week chart | China Shanghai Composite | −2.77% | right |
| 20 November | Week chart | Thailand SET | −3.43% | right |
| 20 November | Week chart | Indonesia IHSG | −3.71% | right |
| 20 November | Week chart | UK FTSE 100 | −4.58% | **−5.10%** |
| 20 November | Week chart | Singapore Straits Times | −4.91% | right |
| 20 November | Week chart | US S&P 500 | −5.10% | **−8.61%** |
| 20 November | Week chart | US Nasdaq 100 | −5.11% | **−10.43%** |
| 20 November | Week chart | Philippines PSEi | −5.12% | right |
| 20 November | Week chart | Hong Kong Hang Seng | −5.19% | right |
| 20 November | Week chart | Australia All Ordinaries | −5.56% | right |
| 20 November | Week chart | US Dow Jones | −6.21% | **−8.02%** |
| 20 November | Week chart | Germany DAX | −6.38% | **−7.28%** |
| 20 November | Week chart | Japan Nikkei 225 | −7.70% | right |
| 20 November | Week chart | Korea KOSPI | −7.95% | right |
| 20 November | Week chart | Taiwan TSE Weighted | −17.50% | right |
| 20 November | Chart title | Indonesia rank | 14 of 32 | **13 of 32** |
| 20 November | Text | Indonesia among Asian markets | 6 of 13 | right |
| 27 November | Markets table and text | Six world markets, 30 October to 30 November | as printed | right |
| 4 December | Week chart | South Korea, KOSPI | +6.63% | right |
| 4 December | Week chart | Taiwan, TAIEX | +4.21% | right |
| 4 December | Week chart | Australia, All Ords | +3.65% | right |
| 4 December | Week chart | UK, FTSE 100 | +2.61% | **+2.59%** |
| 4 December | Week chart | France, CAC 40 | +2.59% | **+2.35%** |
| 4 December | Week chart | Japan, Nikkei 225 | +2.10% | right |
| 4 December | Week chart | Thailand, SET | +1.87% | right |
| 4 December | Week chart | Canada, TSX | +1.81% | **+1.78%** |
| 4 December | Week chart | Germany, DAX | +1.54% | **+1.87%** |
| 4 December | Week chart | Indonesia, IHSG | +1.35% | right |
| 4 December | Week chart | India, Sensex | +0.44% | **+0.55%** |
| 4 December | Week chart | Vietnam, VN-Index | +0.34% | right |
| 4 December | Week chart | China, Shanghai | +0.34% | right |
| 4 December | Week chart | Singapore, STI | +0.26% | right |
| 4 December | Week chart | United States, S&P 500 | −0.01% | right |
| 4 December | Week chart | Malaysia, KLCI | −0.43% | right |
| 4 December | Week chart | Philippines, PSEi | −1.20% | right |
| 4 December | Week chart | Hong Kong, Hang Seng | −1.86% | right |
| 4 December | Week chart | Brazil, Ibovespa | −3.32% | **−3.56%** |
| 4 December | Text | Jakarta mid-table | 10 of 19 | right |

## What leaned on the wrong figures

- **2 October.** The sentence on how many indices fell more than IHSG, and which one led. Rewritten.
- **23 October.** The Dow was the only evidence for "global markets rallied". A smaller gain makes the rejection stronger. Unchanged.
- **30 October.** The Dow's rise was used against the Fed as the cause. It held only to Thursday, which is still the last close before Jakarta finished on Friday. The text now says both, and "Thursday at most" stays.
- **6 November.** Table, October chart and notes. "Worst of 33" and "just behind Korea" hold.
- **13 November.** The Europe sentence. "Third of 32" holds.
- **20 November.** The rank in the chart title, 14th to 13th, because Ireland's finished fall is 3.99%. "Sixth of thirteen Asian markets" holds.
- **4 December.** Six bars, and Germany now ranks above Canada. Every sentence in the text holds.
- No title, deck, call or signpost changes in any edition.

Each corrected edition says what it first printed and what is right.

## Outside checks

Finished closes from the next table against market reports, within 0.01%: 16 of 16 agree. They are listed in `outsideChecks` in the JSON.
Read as pages: Deutsche Boerse and dpa-AFX (DAX 20 November), ad-hoc-news (DAX 13 November), investingLive (20 November) and
La Nacion with AP's table (Dow 23 October). The rest were read in search results, not opened.
The Dow's finished closes also equal FRED on four Fridays.

30 September closes, for October: FTSE 100 10,606.00, DAX 25,199.19, CAC 40 7,964.51, SENSEX 72,480.29, Ibovespa 186,340.46,
S&P/BMV IPC 64,214.36, Dow 50,906.05 (FRED). Outlets are in the JSON. All but the Dow were read in search results.

## Where sources disagree

- **VN-Index, 23 October.** IDX prints 1,744.00 in that week's table and 1,774.15 in the next. Not used in any edition, not settled.
- **DAX, 20 November.** investingLive has 24,801.22 and a weekly fall of 7.29%. Deutsche Boerse has 24,802.78, the same as IDX, which gives 7.28%. We use the exchange.
- **FTSE 100 and DAX, 4 December.** Newsquawk's 16:50 UTC headline has 10,981 and 25,908. Alertachart has 10,976.26 and 25,917.05, which match IDX.
- **S&P/BMV IPC, 30 September.** Two outlets citing the exchange give 64,214.36. Two others give 64,505 and 64,653.33.
- **Israel, 30 October.** Missing from the next table, so its finished close is unknown. Not used.

## Left as it was

`market-*.json`, `idx-monthly-2026-10.json` and `idx-week-pages-2026-12-04.json` record what IDX printed. They were not changed.
