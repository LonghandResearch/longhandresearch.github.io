// Freezes the two IHSG weeks of 7 to 11 and 14 to 18 December 2026 into weekly/market-*.json and weekly/idx-week-pages-*.json.
// IDX's daily and weekly statistics were read inside the idx.co.id page (the 11 December weekly from the owner's own copy),
// with the weekly tables read from the rendered page images. The readings are typed here once, and the same 23 checks as
// scripts/extract-ihsg-week.py run on them. The script stops if one fails.
// Run from the repository root: node scripts/freeze-weekly-2026-12.mjs
import { writeFileSync } from 'node:fs';

const D = (date, close, previous, high, low, jis, net, ytd, per, pbv, mc, ff, im, rg, tn, ng, br, sha) => ({ date, close, previous, high, low, jis, net, ytd, per, pbv, mc, ff, im, rg, tn, ng, br, sha });
const SMC = { // IDX index summary endpoint, closes: LQ45, SMC Composite
  '2026-12-04': [565.404, 324.55], '2026-12-07': [560.701, 320.981], '2026-12-08': [559.872, 320.78], '2026-12-09': [551.414, 316.161], '2026-12-10': [556.734, 318.707], '2026-12-11': [543.586, 314.057],
  '2026-12-14': [541.466, 312.584], '2026-12-15': [536.294, 307.658], '2026-12-16': [530.75, 304.349], '2026-12-17': [528.649, 303.803], '2026-12-18': [546.917, 305.692],
};
const weeks = [{
  end: '2026-12-11', weeklyFile: ['ws_261211.pdf', '2632b4227f335bde7419bbbffef6b79f89f9fb95988d171ec5fdaf7d85ecd40f'], prior: 5410.689, priorDay: '2026-12-04',
  days: [
    D('2026-12-07', 5357.995, 5410.689, 5420.57, 5337.274, 18404, -71.06, -101332.67, 10.63, 1.31, 9006, 1736, 5508, [30975737000, 6453627957600, 1092949], [900, 631200, 4], [740740057, 455437687673, 385], [234, 252, 290, 91, 77], '56525d4ed47524fd8634ded9c8cce477b2a45fbfcc446ca0407de6461f98a104'),
    D('2026-12-08', 5352.618, 5357.995, 5394.83, 5328.1, 18380, 39.22, -101293.45, 10.69, 1.31, 8977, 1735, 5499, [15358274200, 5622062803500, 1023913], [5100, 358400, 3], [1099041503, 616328967131, 3567], [163, 229, 306, 158, 88], '1f7bc985f5371112b58a91442347df3590006640487be13d3599f49e479ffa9e'),
    D('2026-12-09', 5262.599, 5352.618, 5352.221, 5251.768, 18391, -197.7, -101491.15, 10.54, 1.29, 8840, 1705, 5401, [20010865100, 5958692049500, 1262776], [200, 233000, 2], [630173246, 459840938763, 1146], [339, 246, 242, 69, 49], '765bc94b00aa1a9efe71ee538c60fe68a29b881d98a35e5554e5edb4fe831626'),
    D('2026-12-10', 5312.355, 5262.599, 5319.522, 5237.884, 18387, -261.76, -101752.91, 10.53, 1.3, 8937, 1722, 5456, [14229354700, 5441933999000, 984230], [0, 0, 0], [2884783739, 1997472137479, 449], [114, 125, 315, 243, 148], 'bc8538fcf1b74484f2a1003ab6ca91f41f699062231a7267cd82efe3945d5599'),
    D('2026-12-11', 5194.49, 5312.355, 5277.771, 5189.997, 18423, -2854.8, -104607.71, 10.44, 1.28, 8779, 1683, 5335, [16769310700, 6618046331500, 1083176], [400, 278200, 3], [10788718825, 3011683597365, 501], [313, 241, 263, 81, 47], '9f61d3cf71c33670fe9ea2bb96c7e529bfc3eddc568056064c176827bb43b428'),
  ],
  weekly: { avg: [11820, 7327], mcap: [9092, 8779], last: 5410.689, close: 5194.49, chg: -216.199, pct: -4.0, net: -3346.1, lastNet: -1407.26, RG: [97343541700, 30094363141100, 5447044], TN: [6600, 1500800, 12], NG: [16143457370, 6540763328411, 6048], buy: 10825172468153, sell: 14171272517890 },
  pages: {
    note: "Read by eye from the rendered pages of the owner's ws_261211. Breadth shares are recomputed from the counts. IDX printed the two falling groups' percentages in each other's place on page 4 (15% on the 532 bar, 56% on the 140 bar).",
    breadth: [532, 140, 147, 53, 73], breadthTn: [5103, 1405, 840, 857, 513],
    gainers: [['GRIA', 121, 151], ['SHID', 560, 690], ['VOKS', 550, 675], ['KDTN', 284, 342], ['DOID', 147, 171], ['ASPR', 196, 222], ['JARR', 2200, 2490], ['CFIN', 336, 368], ['TOSK', 63, 69], ['PUDP', 198, 216]],
    losers: [['FILM', 266, 200], ['BMAS', 364, 276], ['SMIL', 398, 308], ['FPNI', 478, 376], ['PANI', 3180, 2530], ['MGNA', 198, 159], ['PURA', 26, 21], ['KSIX', 346, 280], ['TRUK', 6025, 4890], ['FORU', 64, 52]],
    leaders: [['UNTR', 4.27, 3.92], ['INDF', 1.68, 1.64], ['AMMN', 0.55, 1.02], ['KLBF', 1.94, 0.82], ['NATO', 4.76, 0.73], ['JSMR', 4.53, 0.67], ['EXCL', 2.19, 0.66], ['HEAL', 5.22, 0.48], ['MYOR', 2.7, 0.38], ['UNSP', 7.55, 0.31]],
    laggards: [['BBRI', -6.45, -35.69], ['BMRI', -5.5, -23.4], ['BBCA', -3.28, -20.0], ['TPIA', -16.07, -15.27], ['BBNI', -6.59, -10.55], ['BRPT', -18.24, -10.53], ['ASII', -3.07, -9.39], ['BRMS', -12.99, -8.96], ['ADRO', -9.23, -5.68], ['GOTO', -7.41, -4.55]],
    featured: [['IHSG', 5194.49, -4.0], ['LQ45', 543.586, -3.86], ['IDX30', 306.717, -4.1], ['IDX SMC Composite', 314.057, -3.23], ['IDX SMC Liquid', 247.947, -3.36], ['IDX80', 77.623, -4.27], ['IDX Value30', 112.055, -3.36], ['IDX Growth30', 105.14, -4.03], ['IDX Quality30', 103.3, -3.73], ['IDX Commodity 20', 84.209, -6.9], ['IDX High Dividend 20', 417.271, -3.61], ['IDX BUMN20', 284.63, -3.99]],
    boards: [['Main Board', 1293.683, -3.86], ['Development Board', 2191.413, -5.09], ['Acceleration Board', 1852.179, -10.13]],
    sectors: [['Energy', 2335.392, -6.02], ['Basic Materials', 1191.552, -5.33], ['Industrials', 1300.195, -3.27], ['Consumer Non-Cyclicals', 615.136, -1.53], ['Consumer Cyclicals', 713.318, -3.04], ['Healthcare', 1259.004, 0.14], ['Financials', 1231.243, -3.01], ['Properties & Real Estate', 617.265, -4.53], ['Technology', 3923.872, -6.29], ['Infrastructures', 1254.397, -2.04], ['Transportation & Logistic', 1451.862, -4.34]],
    global: [['Thailand', 'SET Index', 1467.22, 1436.03, -2.13], ['Indonesia', 'IDX Composite Index', 5410.69, 5194.49, -4.0], ['Vietnam', 'VN-Index', 1659.55, 1660.1, 0.03], ['Singapore', 'Straits Times Index', 5008.41, 4777.29, -4.61], ['Malaysia', 'FTSE Bursa Malaysia KLCI', 1582.41, 1531.84, -3.2], ['Philippines', 'PSEi', 5544.68, 5574.54, 0.54], ['South Korea', 'KOSPI', 5241.55, 5064.32, -3.38], ['Taiwan', 'TSE Weighted Index', 40963.46, 36814.39, -10.13], ['Australia', 'All Ordinaries', 9269.7, 8986.1, -3.06], ['Japan', 'Nikkei 225', 59944.73, 57564.61, -3.97], ['India', 'S&P BSE SENSEX', 83796.94, 84623.56, 0.99], ['China', 'SSE Composite', 3618.69, 3629.1, 0.29], ['Hong Kong', 'Hang Seng', 22272.52, 22227.41, -0.2], ['Canada', 'S&P/TSX Composite', 35458.8, 34845.7, -1.73], ['US', 'Dow Jones Industrial Average', 50760.79, 49148.59, -3.18], ['Brazil', 'Ibovespa', 170285, 165566, -2.77], ['UK', 'FTSE 100', 10976.3, 10740.45, -2.15], ['Germany', 'DAX', 25917.05, 25073.81, -3.25], ['France', 'CAC 40', 8347.4, 8139.04, -2.5]],
    usLag: "IDX's US row runs to the Thursday 10 December close (49,148.59 equals FRED DJIA for 10 December).",
    pairs: [['2026-12-07', 994, 1345, 1416, 3154], ['2026-12-08', 966, 1178, 1139, 2956], ['2026-12-09', 1101, 1029, 1227, 3061], ['2026-12-10', 892, 1097, 1359, 4091], ['2026-12-11', 1358, 865, 3720, 3687]],
    share: [42, 34], comp: [25810, 22464, 10825, 14171], usd: [-181.67, -76.42],
    topValue: [['BBCA', 2658, 7.25], ['BBRI', 2181, 5.95], ['BMRI', 2123, 5.79], ['SOHO', 1834, 5.01], ['BUMI', 1156, null], ['BRMS', 1132, null], ['BRPT', 1131, null], ['DEWA', 1048, null], ['ENRG', 1001, null], ['TLKM', 949, null]],
    dayMoves: { date: '2026-12-11', page: 'daily statistics page 7', rows: [['South Korea', 'KOSPI', -5.36], ['Taiwan', 'TAIEX', -5.31], ['Japan', 'Nikkei 225', -3.76], ['Indonesia', 'IHSG', -2.22]] },
  },
  negotiated: [
    { ticker: 'SOHO', date: '2026-12-11', shares: 1903752359, sharePct: 15.0, valueBn: 1833.75, prices: [[1467914574, 963], [435837785, 964]], marketClose: 1200, seller: 'Tiberias 96 Pty Ltd', sellerFromTo: [37.91, 22.91], buyer: 'PT Soho Global Investment', buyerFromTo: [0, 15.0], controlChange: false, inIhsg: false, source: 'IDX ownership reports of 16 and 17 December 2026 (LK-16122026-1318-00, LK-16122026-6415-00, LK-17122026-9299-00)' },
  ],
}, {
  end: '2026-12-18', weeklyFile: ['ws_261218.pdf', '740bf398e167139fe798a99038b0688f8754e1d95859d0d7eb7f19bb2fdce56c'], prior: 5194.49, priorDay: '2026-12-11',
  days: [
    D('2026-12-14', 5170.501, 5194.49, 5246.223, 5170.501, 18421, -178.68, -104786.39, 10.48, 1.27, 8731, 1676, 5311, [16699938100, 5811989008500, 1030982], [124100, 48964000, 39], [2086529945, 976130859394, 784], [240, 206, 279, 138, 82], 'd289d38d88a79db4c9a7deeeefdf72cc8629760ab0ddb72d33460acbeea0ba0f'),
    D('2026-12-15', 5120.503, 5170.501, 5196.098, 5029.603, 18438, -99.68, -104886.07, 10.38, 1.26, 8630, 1660, 5257, [21814574200, 7870859551800, 1141617], [34500, 22214000, 10], [4042826628, 1695817966017, 587], [377, 214, 228, 63, 64], 'de5a87606be04ee34d8277b76ea71d4dbe123b78e947fe3aaecec34d97b3e289'),
    D('2026-12-16', 5076.005, 5120.503, 5122.464, 5057.182, 18417, -356.3, -105242.37, 10.06, 1.25, 8552, 1645, 5211, [16048459700, 5228667119800, 1114607], [542600, 97452700, 41], [2128537607, 935565377472, 529], [289, 212, 276, 94, 75], '05ef2bd799693bb224ffe02a05647d1e40b1a1898831c2349d20af33bf6573c4'),
    D('2026-12-17', 5061.281, 5076.005, 5100.189, 5036.219, 18448, -408.95, -105651.32, 10.06, 1.24, 8506, 1641, 5199, [11867424000, 4918352330600, 933959], [41100, 79204100, 16], [8530883189, 3832008676482, 545], [172, 197, 294, 157, 126], 'b30c8ddfee59ce167ee6243368569bb22ea11c9c34f13137b2b17902b1d3a080'),
    D('2026-12-18', 5191.499, 5061.281, 5191.499, 5094.385, 18423, -315.17, -105966.5, 10.1, 1.26, 8643, 1683, 5330, [18247225300, 9459767575400, 1047741], [19078000, 25435353300, 66], [2765737809, 1555170688715, 624], [131, 130, 279, 211, 195], '82becbaa609beaff408f53a4903d4e673d5fc1dd48b8616a1d3ca992afcfed77'),
  ],
  weekly: { avg: [7327, 8462], mcap: [8779, 8643], last: 5194.49, close: 5191.499, chg: -2.991, pct: -0.06, net: -1358.79, lastNet: -3346.1, RG: [84677621300, 33289635586100, 5268906], TN: [19820300, 25683188100, 172], NG: [19554515178, 8994693568080, 3069], buy: 17065106126679, sell: 18423891878886 },
  pages: {
    note: "Read in the idx.co.id page of ws_261218, pages 2, 4, 5, 7 and 8 from the rendered images. Breadth shares are recomputed from the counts. IDX again printed the two falling groups' percentages in each other's place on page 4 (13% on the 472 bar, 50% on the 120 bar).",
    breadth: [472, 120, 175, 74, 105], breadthTn: [2987, 864, 917, 1890, 1930],
    gainers: [['FILM', 200, 328], ['RATU', 2050, 3150], ['LPIN', 450, 595], ['PTSP', 1790, 2360], ['OBMD', 139, 173], ['IMPC', 640, 735], ['BMSR', 250, 282], ['GTRA', 252, 282], ['POLA', 127, 142], ['GOLD', 252, 280]],
    losers: [['SHIP', 2140, 1500], ['ALKA', 4120, 2980], ['GRIA', 151, 110], ['YPAS', 665, 496], ['SHID', 690, 520], ['ASPI', 730, 560], ['VKTR', 280, 216], ['BSML', 172, 133], ['DPUM', 80, 62], ['YELO', 54, 42]],
    leaders: [['BBRI', 4.83, 24.97], ['TLKM', 5.26, 13.46], ['BMRI', 2.91, 11.7], ['BBCA', 1.27, 7.49], ['TPIA', 6.81, 5.43], ['AMMN', 2.74, 5.09], ['ASII', 1.36, 4.02], ['EMAS', 7.62, 3.98], ['IMPC', 14.84, 3.36], ['RATU', 53.66, 2.85]],
    laggards: [['BRMS', -13.43, -8.07], ['UNTR', -5.27, -5.04], ['VKTR', -22.86, -4.99], ['BUMI', -5.76, -3.95], ['MDKA', -5.32, -3.72], ['BBNI', -2.35, -3.52], ['ANTM', -4.8, -3.35], ['ICBP', -6.25, -3.15], ['INKP', -6.2, -2.51], ['UNVR', -9.58, -2.48]],
    featured: [['IHSG', 5191.499, -0.06], ['LQ45', 546.917, 0.61], ['IDX30', 308.626, 0.62], ['IDX SMC Composite', 305.692, -2.66], ['IDX SMC Liquid', 240.246, -3.11], ['IDX80', 77.691, 0.09], ['IDX Value30', 110.347, -1.52], ['IDX Growth30', 106.062, 0.88], ['IDX Quality30', 104.407, 1.07], ['IDX Commodity 20', 82.539, -1.98], ['IDX High Dividend 20', 421.303, 0.97], ['IDX BUMN20', 284.879, 0.09]],
    boards: [['Main Board', 1295.399, 0.13], ['Development Board', 2110.039, -3.71], ['Acceleration Board', 1952.903, 5.44]],
    sectors: [['Energy', 2268.81, -2.85], ['Basic Materials', 1170.377, -1.78], ['Industrials', 1288.109, -0.93], ['Consumer Non-Cyclicals', 591.314, -3.87], ['Consumer Cyclicals', 692.815, -2.87], ['Healthcare', 1237.607, -1.7], ['Financials', 1230.044, -0.1], ['Properties & Real Estate', 606.166, -1.8], ['Technology', 3824.955, -2.52], ['Infrastructures', 1204.591, -3.97], ['Transportation & Logistic', 1396.19, -3.83]],
    global: [['Thailand', 'SET Index', 1467.57, 1441.21, -1.8], ['Indonesia', 'IDX Composite Index', 5194.49, 5191.5, -0.06], ['Vietnam', 'VN-Index', 1642.96, 1643.33, 0.02], ['Singapore', 'Straits Times Index', 4777.29, 4705.43, -1.5], ['Malaysia', 'FTSE Bursa Malaysia KLCI', 1531.84, 1516.48, -1.0], ['Philippines', 'PSEi', 5608.3, 5597.12, -0.2], ['South Korea', 'KOSPI', 5064.32, 5150.48, 1.7], ['Taiwan', 'TSE Weighted Index', 36814.39, 38437.38, 4.41], ['Australia', 'All Ordinaries', 8986.1, 8930.8, -0.62], ['Japan', 'Nikkei 225', 57564.61, 60482.35, 5.07], ['India', 'S&P BSE SENSEX', 84605.19, 83654.4, -1.12], ['China', 'SSE Composite', 3629.1, 3619.74, -0.26], ['Hong Kong', 'Hang Seng', 22227.41, 22006.64, -0.99], ['Canada', 'S&P/TSX Composite', 34712.0, 34530.1, -0.52], ['US', 'Dow Jones Industrial Average', 48993.88, 48973.79, -0.04], ['Brazil', 'Ibovespa', 165174, 165026, -0.09], ['UK', 'FTSE 100', 10790.9, 10626.46, -1.52], ['Germany', 'DAX', 25315.6, 25276.12, -0.16], ['France', 'CAC 40', 8230.29, 8104.16, -1.53]],
    usLag: "IDX's US row runs to the Thursday 17 December close (48,973.79 equals FRED DJIA for 17 December).",
    pairs: [['2026-12-14', 1468, 1206, 1385, 2729], ['2026-12-15', 2868, 1568, 1668, 3463], ['2026-12-16', 1536, 925, 1281, 2423], ['2026-12-17', 1357, 873, 1282, 5240], ['2026-12-18', 3542, 1724, 2039, 3736]],
    share: [34, 42], comp: [25245, 23886, 17065, 18424], usd: [-73.73, -181.67],
    topValue: [['BBCA', 3832, 9.06], ['BBRI', 3539, 8.36], ['BMRI', 2479, null], ['BSDE', 2091, 4.94], ['TLKM', 1918, null], ['BRMS', 1094, null], ['NSSS', 1047, null], ['ASII', 952, null], ['BRPT', 920, null], ['BUMI', 880, null]],
  },
  negotiated: [
    { ticker: 'BSDE', date: '2026-12-17', shares: 5425964486, sharePct: 25.63, valueBn: 2072.7, prices: [[5425964486, 382]], seller: 'PT Ekacentra Usahamaju', buyer: 'PT Maha Dana Utama', controlChange: false, source: 'BSDE letter 119/IR-CS/BSD/XII/2026 of 18 December 2026, scanned page read from the image' },
    { ticker: 'HERO', date: '2026-12-15', shares: 2660194960, sharePct: 63.59, valueBn: 824.7, prices: [[2660194960, 310]], seller: 'Mulgrave Corporation B.V.', buyer: 'DFI Investments Limited', controlChange: false, source: 'HERO letter 086/Corsec/XII/2026 of 15 December 2026 and ownership reports of 17 December. Both companies are controlled by Jardine Matheson' },
    { ticker: 'RAJA', date: '2026-12-17', shares: 845416500, sharePct: 4.0, valueBn: 326.3, prices: [[845416500, 386]], seller: 'PT Tirta Orisa Yasa', sellerFromTo: [12.38, 8.38], buyer: 'Hapsoro', buyerFromTo: [27.52, 31.52], source: 'IDX ownership reports filed after 17 December 2026' },
  ],
}];

// Our regular-market estimate of the foreign net, Rp bn: every listed stock's foreign shares bought less sold times that
// day's close, summed over the market. It sits next to IDX's official net, which also counts negotiated trades.
const REGULAR = {
  '2026-12-11': { '2026-12-07': -87.09, '2026-12-08': 11.68, '2026-12-09': -217.2, '2026-12-10': -180.08, '2026-12-11': -1038.51 },
  '2026-12-18': { '2026-12-14': -246.37, '2026-12-15': -108.06, '2026-12-16': -368.28, '2026-12-17': -370.17, '2026-12-18': -206.14 },
};

const T = 0.05;
for (const w of weeks) {
  const checks = [], add = (check, ok, detail) => checks.push({ check, ok, detail });
  const d = w.days, W = w.weekly;
  add('last daily file is the week ending', d.at(-1).date === w.end, `${d.at(-1).date} vs ${w.end}`);
  add("first Previous equals the prior week's close", d[0].previous === w.prior, `${d[0].previous} vs ${w.prior}`);
  for (let i = 1; i < 5; i++) {
    add(`${d[i].date} Previous equals ${d[i - 1].date} close`, d[i].previous === d[i - 1].close, `${d[i].previous} vs ${d[i - 1].close}`);
    add(`${d[i].date} YTD foreign net chains`, Math.abs(d[i - 1].ytd + d[i].net - d[i].ytd) <= T, `${d[i - 1].ytd} + ${d[i].net} vs ${d[i].ytd}`);
  }
  add('weekly close equals last daily close', W.close === d.at(-1).close, `${W.close} vs ${d.at(-1).close}`);
  add("weekly last-week close equals the prior close", W.last === w.prior, `${W.last} vs ${w.prior}`);
  for (const [k, name] of [['rg', 'RG'], ['tn', 'TN'], ['ng', 'NG']]) ['volume', 'valueIdr', 'frequency'].forEach((f, j) => {
    const s = d.reduce((a, x) => a + x[k][j], 0); add(`daily ${name} ${f} sums to weekly`, s === W[name][j], `${s} vs ${W[name][j]}`);
  });
  add('weekly foreign buy less sell equals the printed net', Math.abs((W.buy - W.sell) / 1e9 - W.net) <= T, `${((W.buy - W.sell) / 1e9).toFixed(2)} vs ${W.net}`);
  const s = d.reduce((a, x) => a + x.net, 0); add('rounded daily nets sum to weekly net', Math.abs(s - W.net) <= T, `${s.toFixed(2)} vs ${W.net}`);
  // Beyond the extractor's list: the page readings must agree with each other.
  const p = w.pages, extra = [], also = (check, ok, detail) => extra.push({ check, ok, detail });
  p.pairs.forEach((r, i) => also(`pairs on ${r[0]} give the day's net`, Math.abs(r[2] - r[3] - d[i].net) <= 1.5, `${r[2] - r[3]} vs ${d[i].net}`));
  p.global.forEach(([c, , a, b, x]) => also(`${c}: printed change follows from its closes`, Math.abs((b / a - 1) * 100 - x) <= 0.0061, `${((b / a - 1) * 100).toFixed(3)} vs ${x}`));
  for (const x of w.negotiated) also(`${x.ticker} block value is shares times price`, Math.abs(x.prices.reduce((a, [n, q]) => a + n * q, 0) / 1e9 - x.valueBn) <= 0.06 && x.prices.reduce((a, [n]) => a + n, 0) === x.shares, `${(x.prices.reduce((a, [n, q]) => a + n * q, 0) / 1e9).toFixed(2)} vs ${x.valueBn}`);
  if (checks.length !== 23) throw new Error(`${checks.length} checks, expected 23`);
  for (const c of [...checks, ...extra]) if (!c.ok) throw new Error(`${w.end}: ${c.check}: ${c.detail}`);

  const M = (a) => ({ volume: a[0], valueIdr: a[1], frequency: a[2] });
  const market = {
    weekEnding: w.end,
    sourceFiles: [...d.map((x) => ({ file: `ds_${x.date.slice(2).replaceAll('-', '')}.pdf`, sha256: x.sha })), { file: w.weeklyFile[0], sha256: w.weeklyFile[1] }],
    readingNote: 'Files read in the idx.co.id page on 22 December 2026 and hashed there. Only ws_261211 is a copy on disk, supplied by the owner.',
    daily: d.map((x) => ({ date: x.date, close: x.close, previous: x.previous, change: +(x.close - x.previous).toFixed(3), changePct: +((x.close / x.previous - 1) * 100).toFixed(2), high: x.high, low: x.low, biUsdIdr: x.jis, officialNetBn: x.net, ytdNetBn: x.ytd, marketPer: x.per, marketPbv: x.pbv, idxMarketCapTn: x.mc, ihsgFreeFloatCapTn: x.ff, ihsgMarketCapTn: x.im, markets: { RG: M(x.rg), TN: M(x.tn), NG: M(x.ng) }, breadth: { downBelow2: x.br[0], down0to2: x.br[1], unchanged: x.br[2], up0to2: x.br[3], upAbove2: x.br[4] } })),
    weekly: { avgDailyValueBn: { lastWeek: W.avg[0], thisWeek: W.avg[1] }, idxMarketCapTn: { lastWeek: W.mcap[0], thisWeek: W.mcap[1] }, ihsg: { lastWeek: W.last, thisWeek: W.close, change: W.chg, changePct: W.pct }, officialNetBn: { thisWeek: W.net, lastWeek: W.lastNet }, marketTotals: { RG: M(W.RG), TN: M(W.TN), NG: M(W.NG) }, foreign: { buyIdr: W.buy, sellIdr: W.sell } },
    indexCloses: { source: 'IDX index summary for each day, read in the idx.co.id page on 22 December 2026', columns: ['date', 'LQ45', 'SMC Composite'], rows: [w.priorDay, ...d.map((x) => x.date)].map((k) => [k, ...SMC[k]]) },
    regularEstimateBn: REGULAR[w.end],
    regularEstimateNote: "Our estimate for the regular market only: each stock's foreign shares bought less sold times the day's close, summed over every listed stock. Not an IDX figure.",
    negotiated: w.negotiated,
    checks, extraChecks: extra,
  };
  const b = (a) => ({ downBelow2: a[0], down0to2: a[1], unchanged: a[2], up0to2: a[3], upAbove2: a[4] });
  const pages = {
    weekEnding: w.end, note: p.note, breadthWeekly: { page: 4, ...b(p.breadth), valueTn: b(p.breadthTn) }, topGainers: p.gainers, topLosers: p.losers,
    indexMovers: { page: 5, leaders: p.leaders, laggards: p.laggards }, indices: { page: 7, featured: p.featured, boards: p.boards, sectors: p.sectors }, global: { page: 8, rows: p.global, usLagNote: p.usLag },
    investors: { page: 2, pairsBn: { columns: ['F-F', 'D-F', 'F-D', 'D-D'], rows: p.pairs }, foreignSharePct: { lastWeek: p.share[0], thisWeek: p.share[1] }, composition: { domesticBuy: p.comp[0], domesticSell: p.comp[1], foreignBuy: p.comp[2], foreignSell: p.comp[3] }, netUsdM: { thisWeek: p.usd[0], lastWeek: p.usd[1] } },
    topValue: { page: 3, rows: p.topValue }, ...(p.dayMoves ? { dayMoves: p.dayMoves } : {}),
  };
  writeFileSync(`weekly/market-${w.end}.json`, JSON.stringify(market, null, 1) + '\n');
  writeFileSync(`weekly/idx-week-pages-${w.end}.json`, JSON.stringify(pages, null, 1) + '\n');
  console.log(w.end, `${checks.length} of 23 checks passed, ${extra.length} further checks passed`);
}
