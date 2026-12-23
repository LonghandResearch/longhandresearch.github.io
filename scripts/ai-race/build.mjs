// Builds ai-race.html from updates/ai-race-2026-12-22.json. Figures in the prose are computed from that file wherever they can be.
// Usage: node scripts/ai-race/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCES } from './sources.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const C = createRequire(import.meta.url)('../../assets/js/ai-race/charts.js');
const D = JSON.parse(readFileSync(resolve(root, 'updates/ai-race-2026-12-22.json'), 'utf8'));
const V = '2026-12-23a';
const { esc, minus } = C;

// references, numbered in order of first use
const order = [];
const R = (...ids) => `\u2060<sup class="air-ref">${ids.map((id) => { if (!SOURCES[id]) throw new Error(`no source ${id}`); if (!order.includes(id)) order.push(id); const n = order.indexOf(id) + 1; return `<a href="#s${n}" aria-label="Source ${n}">${n}</a>`; }).join(', ')}</sup>`;
const table = (head, rows, o = {}) => `<div class="air-scroll table-scroll"><table class="${o.stack === false ? '' : 'air-stack'}"><thead><tr>${head.map((h, i) => `<th scope="col"${o.num?.includes(i) ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${o.num?.includes(i) ? ' class="num"' : ''}${i ? ` data-l="${esc(head[i].replace(/<[^>]+>/g, ''))}"` : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
let ex = 0;
const exhibit = (id, title, note, { key = '', data = '', before = '', body } = {}) => `<figure class="air-ex" id="ex-${id}"><figcaption><b>${title}</b><span>Exhibit ${++ex}. ${note}</span></figcaption>${key ? `<ul class="air-key">${key.map(([c, t]) => `<li><i style="background:var(--${c})"></i>${t}</li>`).join('')}</ul>` : ''}${before}${body || `<div class="air-chart" data-chart="${id}">${C[id](D, 720)}</div>`}${data ? `<details><summary>See the numbers</summary>${data}</details>` : ''}</figure>`;
const figs = (rows) => `<dl class="air-figs">${rows.map(([v, t]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const P = (...a) => a.map((s) => `<p>${s}</p>`).join('\n');
const H = (s) => `<h3>${s}</h3>`;
const take = (s) => `<p class="air-take">${s}</p>`;

// figures used in the text
D.payoff.cover2 = D.payoff.total / (D.payoff.need / 2) * 100;
const q = D.cash.at(-1), q1 = D.cash.at(-2), use = D.btos.at(-1), pay = D.payoff, G = D.guided;
const r1 = (n) => Math.round(n * 10) / 10;
const wau = 1.2, online = 6.3, reach = Math.round(wau / online * 100);
const custB = r1(0.345 * 14.575), siQ = 7.56, siRest = r1(siQ - 0.345 * 14.575);
const labQ = r1(16.956 + 10 + 7.56), nvOp = 77.52;
const s26 = D.split['2026'], usN = s26['US closed'] + s26['US open'], cnN = s26['China closed'] + s26['China open'];
const e26 = D.epochLanguageModels['2026'];
const mk = Object.fromEntries(D.market.map((m) => [m.t, m]));
const h2 = D.halves.at(-1), h1 = D.halves.at(-2), n26 = h1.releases + h2.releases;
const devs26 = new Set(D.releases.filter((r) => r.date.startsWith('2026')).map((r) => r.dev)).size, devsAll = new Set(D.releases.map((r) => r.dev)).size;
const spread = D.arena[0][2] - D.arena[14][2], lead = D.arena[0][2] - D.arena[1][2], pack = D.arena[1][2] - D.arena[14][2];
const LV = D.labValue, F = D.families, O = D.oracleTTM;
const chip0 = D.chips[0], chip1 = D.chips.at(-1);
const flat = D.btos.slice(-4);

const CH = [];
const chapter = (id, title, deck, body) => CH.push({ id, title, deck, body });

chapter('use', 'A quarter of a lap', 'Where use stands', `
${P(`Three in four American firms have not started. In the two weeks to 13 December 2026, ${use.share}% of US firms told the Census Bureau they had used AI. A year earlier it was ${D.btos[1].share}%.${R('btos')} About ${reach}% of the people online open ChatGPT in a given week, which is OpenAI’s 1.2 billion weekly users set against the ITU’s ${online} billion internet users.${R('fort', 'itu')}`,
`Staff are ahead of the firms that employ them. When the Census Bureau asks whether employees used generative AI for any task, 27.8% of firms say yes.${R('btos')} Around 41% of the US workforce used generative AI for work in November 2025, by a survey the Federal Reserve cites.${R('rps')} On Everett Rogers’ old scale, where the early majority runs from 16% to 50% of a population, all three readings sit in the early majority.${R('rogers')}`)}
${exhibit('use', 'Firm use rose for a year, then went flat', 'Share of US firms that used AI in the past two weeks. The band is two standard errors either side. The scale starts at 14%.', { data: table(['Two weeks to', 'Share', 'Standard error'], D.btos.map((b) => [C.day(b.end), `${b.share}%`, `${b.se}`]), { num: [1, 2], stack: false }) })}
${P(`The last four readings are ${flat.map((b) => b.share.toFixed(1) + '%').slice(0, 3).join(', ')} and ${flat[3].share.toFixed(1)}%. They are the same number once you allow for sampling error. The Census Bureau also added a question about employees’ use of generative AI at the start of that stretch, and “do not know” answers jumped from 9.6% to 13.9% in the same survey round.${R('btos')} So we cannot yet tell a real pause from a change in the form. It is the reading we watch most closely.`)}
${H('Tokens tell a faster story')}
${P(`Tokens are the chunks of text a model reads and writes, and they are how use is metered and billed. OpenRouter, which passes requests to many model makers, handled 25 times as many tokens in the year to November 2026 as in the year before. Between early January and late November the average price of a paid token fell 84% while paid spending rose 8.4 times. Agents, programs that call a model many times to finish a job, sent 79% of tokens in November, up from 19% a year earlier.${R('or')}`,
`Spending that climbs while prices collapse is what an early market looks like. But OpenRouter also reports that weekly spending went flat for six weeks from early October while tokens kept rising, and passed its October level only in the last week of November. Two earlier stalls were each followed by a fourfold rise.${R('or')} It is one router, popular with developers, so we read it for direction only.`)}`);

chapter('build', 'The build outruns its own cash', 'What the data centres cost and who pays', `
${P(`In the third quarter of 2026 the five biggest builders spent more on capital equipment than their businesses earned in cash. Amazon, Microsoft, Alphabet, Meta and Oracle put $${q.capexTotal}bn into capex against $${q.ocfTotal}bn of operating cash flow.${R('xbrl')} One quarter earlier cash flow was still ahead, $${q1.ocfTotal}bn to $${q1.capexTotal}bn.`,
`Epoch AI projected in June that the lines would cross around the third quarter.${R('epcash')} We added up the filings, and they did.`)}
${exhibit('cash', 'Capex passed cash flow in the third quarter of 2026', 'Five companies, quarterly, from their cash flow statements. Oracle’s quarters end a month earlier.', { data: table(['Quarter to', 'Capex', 'Operating cash flow', 'Capex as a share'], D.cash.map((c) => [C.day(c.end), `$${c.capexTotal}bn`, `$${c.ocfTotal}bn`, `${Math.round(c.capexTotal / c.ocfTotal * 100)}%`]), { num: [1, 2, 3], stack: false }) })}
${P(`Outside money fills the gap. New debt covered 32% of these companies’ capex in the year to June 2026, up from 9% in fiscal 2024, and Alphabet priced an $84.75bn equity raise in June.${R('fact')} Oracle is furthest out. In the 12 months to 30 November it spent $${O.capex}bn on capex and took in $${O.ocf}bn from operations.${R('xbrl')} It expects positive free cash flow again only in the second half of its fiscal 2028.${R('orcl')}`)}
${exhibit('guided', 'Four companies, almost five times the 2023 bill', 'Each company’s own definition of capex. 2026 is guidance, using the midpoint for Alphabet and Meta.', { key: [['k1', 'Alphabet'], ['k2', 'Amazon'], ['k3', 'Meta'], ['k4', 'Microsoft']], data: table(['Year', 'Amazon', 'Microsoft', 'Alphabet', 'Meta', 'Total'], ['2023', '2024', '2025', '2026 to Sep', '2026 guidance'].map((y) => [y, ...['Amazon', 'Microsoft', 'Alphabet', 'Meta', 'total'].map((k) => `$${G[y][k]}bn`)]), { num: [1, 2, 3, 4, 5], stack: false }) })}
${P(`Guidance for 2026 is about $220bn at Amazon, $195bn to $205bn at Alphabet, about $170bn at Microsoft and $135bn to $145bn at Meta.${R('amzn', 'goog', 'msft', 'meta')} By the end of September they had spent $${G['2026 to Sep'].total}bn of it.`,
`On size the evidence is mixed. Goldman Sachs Research puts AI capex at 1.8% of US GDP in 2026 and 2.5% in 2027, against peaks of 2% to 5% in earlier build-outs of this kind.${R('gs1')} Another Goldman note, counting all capex at the largest hyperscalers, says 2027 is on track to be the biggest investment cycle by share of GDP since the railways.${R('gs2')} What looks late to us is the funding. Carlota Perez’s history of technology booms describes a first phase in which finance runs ahead, then a turning point, then a long phase in which ordinary use pays the bills.${R('perez')} A build that has outgrown its owners’ cash flow belongs near the end of the first phase.`)}
${take(`Suppliers are earning as if nothing could go wrong. Micron’s adjusted gross margin was 87.0% in the quarter to 3 December, on revenue of $63.6bn against $13.6bn a year earlier.${R('mu')} Margins like that last only while buyers cannot wait.`)}`);

chapter('gap', 'The bill nobody has covered yet', 'The payoff gap, our model', `
${P(`How much revenue would make this spending worthwhile? We charge each year’s capex to the years it serves, add a 10% return, and divide by the gross margin an AI seller keeps. On our base settings the 2023 to 2026 build needs about $${pay.need}bn of AI revenue a year. Goldman Sachs runs a test in the same spirit on 2026 and 2027 spending. It finds the hyperscalers need about $300bn a year to break even, and the companies selling AI to users need over $1tn for good returns all round.${R('gs2')}`,
`The two largest labs bring in about $${pay.total}bn at the latest run rate. That is about $50bn for OpenAI at the end of November and about $81bn for Anthropic at the end of October.${R('tcwsj', 'ant')} Together they cover ${pay.cover}% of the need if every dollar of capex is for AI, and ${Math.round(pay.cover2)}% if only half of it is.`)}
${exhibit('payoff', 'Move the assumptions yourself', 'Annual AI revenue needed by the Big Four build of 2023 to 2026, against the two labs’ run rate.', { body: `<div class="air-calc" data-calc>
<div><label>Useful life of the equipment <output data-o="life">5 years</output><input type="range" min="3" max="8" step="1" value="5" data-k="life"></label>
<label>Gross margin on AI revenue <output data-o="margin">60%</output><input type="range" min="40" max="80" step="5" value="60" data-k="margin"></label>
<label>Return on capital <output data-o="ret">10%</output><input type="range" min="0" max="20" step="1" value="10" data-k="ret"></label>
<label>Share of capex that is for AI <output data-o="ai">100%</output><input type="range" min="50" max="100" step="5" value="100" data-k="ai"></label></div>
<div class="air-meter" aria-live="polite"><div class="row"><b data-need>$${pay.need}bn</b>needed each year</div><div class="row"><b>$${pay.total}bn</b>OpenAI and Anthropic run rate</div><div class="track"><i data-fill style="width:${pay.cover}%"></i></div><p><span data-cover>${pay.cover}%</span> of the bill is covered</p></div></div>`,
data: table(['Useful life', 'Gross margin', 'Revenue needed', 'Covered'], pay.grid.map((g) => [`${g.life} years`, `${g.margin * 100}%`, `$${g.need.toLocaleString('en-US')}bn`, `${g.cover}%`]), { num: [1, 2, 3], stack: false }) })}
${P(`With all capex counted, no setting in the table gets coverage above ${Math.max(...pay.grid.map((g) => g.cover))}%. The true figure is higher. Microsoft said in April that its AI business had passed a run rate of $37bn.${R('msft')} We leave it out of the total because some of it is computing sold to OpenAI and other labs, which their own revenue already pays for. Adding all of it would lift coverage to ${Math.round((pay.total + 37) / pay.need * 100)}%. We found no such figure from Amazon, Alphabet or Meta. Part of Amazon’s capex also goes to warehouses, and the AI share slider shows how much that matters.`,
`The two run rates are also not built the same way. When a customer buys through a cloud partner, Anthropic books the full price and OpenAI books only its share.${R('sema', 'ant')} In April one person told Semafor that the difference was worth up to $8bn a year. Using the latest full quarter times four, the pair would come to about $${Math.round(40 + 67.8)}bn, or ${pay.quarterBasis.cover}% of the need.`)}
${H('How fast revenue has to grow')}
${table(['Capex after 2026', 'Labs grow 50% a year', '100% a year', '150% a year'], [['Bear, $657bn a year', 'bear'], ['Base, $876bn a year', 'base'], ['Bull, $1,022bn a year', 'bull']].map(([t, k]) => [t, ...[50, 100, 150].map((g) => { const v = pay.first[`${k}-${g}`]; return v === 'after 2030' ? 'after 2030' : `covered in ${v}`; })]))}
${P(`If capex settles at our base case, lab revenue has to grow about 150% a year to catch the bill before 2030. Doubling every year falls just short in 2030. Anthropic is growing faster than that now. OpenAI’s run rate was about the same at the end of November as two months before, and close to a fifth under its own forecast for the quarter.${R('tcwsj', 'fort')}`)}`);

chapter('field', 'Fifteen runners in one half-year', 'How the field filled', `
${P(`ChatGPT went public on 30 November 2022. In the second half of 2026, ${h2.developers} of the ${devsAll} developers we follow put out a flagship model, and between them they shipped ${h2.releases}. In the first half of 2023 it was ${D.halves[1].developers} developers and ${D.halves[1].releases} models.`)}
${exhibit('timeline', `${D.releases.length} flagship releases since ChatGPT`, 'Each dot is a release, to 22 December 2026. Tap a dot for its name.', { before: `<div class="air-seg" role="group" aria-label="Filter by weights"><button type="button" data-w="all" aria-pressed="true">All</button><button type="button" data-w="closed" aria-pressed="false">Closed weights</button><button type="button" data-w="open" aria-pressed="false">Open weights</button></div>` })}
${P(`Weights are the trained numbers inside a model. If a lab publishes them, anyone can run the model. If it keeps them closed, customers have to rent it. The choice of what counts as a flagship is ours. We leave out small sizes, invite-only versions and coding-only versions, with a few exceptions where that was the developer’s main release at the time. ByteDance and Baidu are missing because we could not confirm their dates. We checked each date against Epoch AI’s model database and Wikipedia’s list, and the full table is at the end of this page.${R('epm', 'wiki')} Open means the weights can be downloaded, whatever the licence says, even if they came a few weeks after launch. Early Chinese releases are probably undercounted.`)}
${P(`GPT, Claude and Gemini now turn over every six to eight weeks, on the median gap since 2025. Qwen takes about ${F.Qwen.median} days, DeepSeek ${F.DeepSeek.median} and Grok ${F.Grok.median}.`)}
${H('One line is crowded, the next is not')}
${P(`By June 2025 Epoch AI had found 33 models from 12 developers trained with more than 10<sup>25</sup> calculations, the level of GPT-4.${R('ep25')} Above 10<sup>26</sup> its database has estimates for only four, and they come from two developers: Grok 3 and Grok 4 from xAI, GPT-4.5 and GPT-6 Astra from OpenAI.${R('epm')} Google and Anthropic may well be there too, but nobody outside can estimate their training runs. The compute behind frontier language models has grown about five times a year since 2020.${R('eptr')}`,
`The supply of chips has kept pace. AI chips sold in the second quarter of 2026 had the power of ${chip1.h100e} million of Nvidia’s H100, the standard AI chip of 2023, against ${chip0.h100e} million in the first quarter of 2024.${R('epch')}`)}`);

chapter('lead', 'The lead keeps changing hands', 'How close the runners are', `
${P(`Arena is a public site where people compare two anonymous answers and vote for the better one. GPT-6.3 Astra took first place on its text board on 15 December 2026, four days after its release. Until then Google’s Gemini 4 Carbon had led.${R('arena2')} In March it was Anthropic’s Claude Opus 4.6.${R('hai')} That makes at least three leaders in ten months.`)}
${exhibit('arena', 'A tight pack, with one runner off the front', 'Arena text scores on 20 December 2026. The scale starts at 1,490, so the gaps look larger than they are.', { key: [['k4', 'OpenAI'], ['k1', 'Google'], ['k3', 'Meta'], ['k2', 'Anthropic']], data: table(['Model', 'Lab', 'Score'], D.arena.map((a) => [a[0], a[1], a[2].toLocaleString('en-US')]), { num: [2], stack: false }) })}
${P(`Only ${pack} points separate second place from fifteenth. The leader is ${lead} points clear of the pack.${R('arena')} A gap of ${lead} points means the leader’s answer is preferred a little over half the time. OpenAI’s own previous model stood 88 points lower, in 67th place, which shows how quickly a place on this board can be won or lost.${R('arena2')} No Chinese model is in the top 15, and neither is Grok.`,
`Two cautions come with this board. The AI Index warns that a high place may partly reflect tuning for the test.${R('hai')} And we read the scores from a copy, because Arena’s own page blocks automated readers.`)}
${exhibit('gap', 'Open models caught up, then slipped back a little', 'How far the best closed model led the best open one on Arena, in percent of the score.', {})}
${P(`The best open model trailed by 15.2% in May 2023 and by 0.5% in August 2024. By March 2026 the gap was back to 3.3%.${R('hai', 'hai25')} The best Chinese model trailed the best American one by 2.7% in the same month.${R('hai')}`)}`);

chapter('camps', 'Open hands, closed fists', 'Two camps and two chip supplies', `
${P(`American labs keep their weights and Chinese labs give them away. Of ${usN} American flagships in 2026, ${s26['US closed']} were closed. Of ${cnN} Chinese ones, ${s26['China open']} were open.`)}
${exhibit('split', 'America closes, China mostly opens', 'One box per flagship release. Solid means closed weights, hollow means open.', { data: table(['Year', 'US closed', 'US open', 'China closed', 'China open', 'Europe open'], ['2023', '2024', '2025', '2026'].map((y) => [y, ...['US closed', 'US open', 'China closed', 'China open', 'Europe open'].map((k) => D.split[y][k] || 0)]), { num: [1, 2, 3, 4, 5], stack: false }) })}
${P(`Our own list could be tilted, so we ran the same count on Epoch AI’s much wider database. For 2026 it has ${e26.US} American language models, ${Math.round(e26.closedUS / e26.US * 100)}% of them closed, and ${e26.China} Chinese ones, ${Math.round(e26.openChina / e26.China * 100)}% of them open.${R('epm')} The lean is the same.`,
`It is not only a matter of taste. Free weights win users for labs that cannot sell easily in America, and they were the answer to a chip shortage. The camps are drifting, too. Alibaba keeps its strongest Max models closed. Meta moved its flagship from open Llama to closed Muse in April 2026, though it still gives away smaller models.`)}
${H('Two chip supplies')}
${P(`Nvidia sold 55% of the AI chips bought in China in 2025, about 2.2 million cards, and Chinese makers sold 41%.${R('idc1')} In the first half of 2026 Nvidia’s share fell to 34% and Huawei alone reached 28%.${R('idc2')} In November Nvidia said it had stopped shipping its H200 chip to China.${R('nvq')}`,
`Washington has since gone further. The Senate and then the House, by 331 votes to 0 on 21 December, passed a package of chip export controls. It was on the President’s desk when we closed this report.${R('cnbc')}`)}
${take(`Export controls did not keep Chinese labs away from the frontier. They did push them onto separate chips. DeepSeek says its latest V4.1 Flash was trained on Nvidia and Huawei Ascend chips together.${R('dsup')}`)}`);

chapter('books', 'The labs open their books', 'Who earns, who burns', `
${P(`Two of the big American labs now report to the SEC. Google does not break out what Gemini earns. Anthropic listed in November 2026. xAI sits inside SpaceX, which listed in June. OpenAI is still private, so its numbers here come from press reports of internal documents.`)}
${figs([[`$33.2bn`, 'Anthropic revenue, January to September 2026, filed'], [`$22.4bn`, 'OpenAI revenue over the same months, our sum of three reported quarters'], [`$10.9bn`, 'SpaceX’s AI segment over the same months, filed']])}
${exhibit('labq', 'Anthropic’s revenue overtook its compute bill in 2026', 'Revenue and compute cost by quarter. The label is compute as a share of revenue.', { key: [['k1', 'Revenue'], ['k2', 'Compute and infrastructure']], data: table(['Quarter', 'Revenue', 'Compute', 'Share'], D.anthropicQ.map((a) => [a[0], `$${a[1].toFixed(2)}bn`, `$${a[2].toFixed(2)}bn`, `${Math.round(a[2] / a[1] * 100)}%`]), { num: [1, 2, 3], stack: false }) })}
${P(`Compute took ${Math.round(D.anthropicQ[0][2] / D.anthropicQ[0][1] * 100)}% of Anthropic’s revenue at the start of 2025 and 48% by the second quarter of 2026, when it made an operating profit of $974m. Then it slipped. In the third quarter compute climbed back to 58% of revenue, because the company rented $5.0bn of short-term capacity at a high price. That, and $2.0bn of charges for matching staff donations, turned the profit into an operating loss of $567m.${R('ant')}`,
`OpenAI’s losses are larger. Its operating loss was $9.3bn in the first quarter and $12.3bn in the second, on revenue of $5.7bn and $6.7bn.${R('sil')} Revenue reached about $10bn in the third.${R('bb')}`)}
${table(['Lab', 'Revenue', 'Operating result', 'What it owes or needs'], [
  ['Anthropic', `$4.6bn in 2025. $33.2bn in nine months of 2026${R('ant')}`, 'Loss of $1.3bn in nine months of 2026. Operating cash flow of +$6.6bn', 'Commitments of about $900.9bn, of which about $451.6bn falls before the end of 2030'],
  ['OpenAI', `About $22.4bn in nine months of 2026, reported by quarter${R('sil', 'bb')}`, `Loss of $21.6bn in the first half, reported${R('sil')}`, `Seeking up to $20bn at $1.25tn. $11bn was in by early November and the rest was still open on 16 December${R('fort')}`],
  ['xAI, in SpaceX', `$3.2bn in 2025.${R('sp4')} $10.9bn in nine months of 2026${R('spq')}`, 'Loss of $3.3bn in nine months, but a profit of $431m in the third quarter', 'AI capex of $40.0bn in nine months, paid for by SpaceX'],
])}
${H('A rival’s rent')}
${P(`SpaceX’s AI segment turned a profit in the third quarter because it became a landlord. Its revenue jumped to $7.6bn from $0.8bn a year earlier, and one unnamed customer brought 34.5% of all SpaceX’s revenue, or about $${custB.toFixed(1)}bn.${R('spq')} SpaceX’s prospectus names Anthropic as the tenant of about 325,000 Nvidia chips at its Colossus sites.${R('sp4')} Anthropic says it bought $5.0bn of short-term compute in the same quarter.${R('ant')} Neither filing puts the two facts together. We think Anthropic is that customer.`,
`Take that customer out and the segment’s revenue is about $${siRest}bn, including the X advertising business and seven weeks of Cursor, which SpaceX bought in August.${R('spq')} The contract can also end. From early 2027 either side may cancel on 90 days’ notice, and at full capacity it is worth about $3.1bn a month.${R('ant')}`)}`);

chapter('circle', 'Everyone is everyone’s customer', 'Where the money goes round', `
${P(`The labs, the clouds and the chip makers now own, rent to and guarantee each other. Amazon has put money into OpenAI and sells it computing. Google and Microsoft have done the same with Anthropic. If one lab missed a payment, it would show up in several sets of accounts.`)}
${exhibit('flows', 'Money goes in as shares and comes back as orders', 'Billions of dollars, from the agreements in the table below. Terms run from three to twelve years, and OpenAI’s chip deals carry no published price.', {})}
${table(['Who pays whom', 'What was agreed'], [
  ['Anthropic pays Google', `At least $121.3bn of cloud spending to July 2033${R('ant')}`],
  ['Anthropic pays Amazon', `At least $110.0bn to April 2036${R('ant')}`],
  ['Anthropic pays SpaceX', `Up to $120.5bn into 2029${R('ant')}`],
  ['Anthropic pays Broadcom', `About $161.2bn of equipment leases for Google-designed chips${R('ant')}`],
  ['Anthropic pays Microsoft', `$47.2bn to $49.2bn to June 2033${R('ant')}`],
  ['OpenAI pays Microsoft', `$250bn of extra Azure services${R('oams')}`],
  ['OpenAI pays Amazon', `A $38bn cloud deal, raised by $100bn over eight years in February 2026${R('oaamz')}`],
  ['Amazon invests in OpenAI', `$50bn of investment, $35bn of it only when conditions are met${R('oaamz')}`],
  ['OpenAI pays AMD and Broadcom', `6 gigawatts of AMD chips and 10 gigawatts of its own chips built with Broadcom${R('oaamd', 'oabr')}`],
  ['Nvidia backs OpenAI', `About $30bn of shares, reported in February 2026 to replace a plan of up to $100bn${R('nv30', 'oanv')}`],
  ['Nvidia backs OpenAI’s landlord', `Guarantees capped at $105bn on data-centre leases for an OpenAI affiliate. They start only as each lease does, the first in fiscal 2029${R('nvq')}`],
  ['AMD, Broadcom, Google, Micron, Microsoft, Nvidia and TSMC invest in Anthropic', `$26.0bn of shares bought at the IPO price in November 2026${R('ant8k')}`],
])}
${P(`Anthropic’s commitments of $900.9bn are about ${Math.round(900.9 / 81)} years of its current run rate.${R('ant')} Some of these deals can be cancelled and some pay only when capacity arrives, so the headline sums overstate what is firm. The direction still matters. The labs have signed for costs that need the growth to go on for years.`)}`);

chapter('price', 'Cheaper by the token', 'The price of intelligence', `
${P(`GPT-4 cost $37.50 for a million tokens at launch in March 2023, on a blend of three parts input to one part output. By early 2025 models that matched it on common tests cost well under a dollar. Epoch AI finds that the price of a fixed level of ability falls between 9 and 900 times a year, depending on the test.${R('eppr')}`)}
${exhibit('price', 'A 33-fold gap in output prices, even at DeepSeek’s peak rate', 'List price per million tokens on 23 December 2026. Hollow dot is input, solid dot is output. The scale is logarithmic.', { key: [['us', 'American lab'], ['cn', 'Chinese lab']], data: table(['Model', 'Lab', 'Input', 'Output'], D.prices.map((p) => [p[0], p[1], `$${p[2].toFixed(2)}`, `$${p[3].toFixed(2)}`]), { num: [2, 3], stack: false }) })}
${P(`The prices come from each developer’s own page, apart from Muse Wonder’s.${R('poai', 'pant', 'pgoo', 'poth', 'pmeta')} DeepSeek halves its price outside peak hours, which doubles the gap.`,
`Buyers have sorted themselves into two shops. Menlo Ventures puts open models at 19% of enterprise use but only 4% of enterprise spending.${R('menlo')} OpenRouter saw open models take 78% of tokens in late November, for about a quarter of the money.${R('or')} The price war is real at the bottom and has barely touched the top. Google’s Gemini Helium at $1.50 and $7.50, released on 18 December, is an attempt on the middle.${R('pgoo')}`)}`);

chapter('buyers', 'The crowd picks one, the office another', 'Who the customers pay', `
${P(`The public uses ChatGPT and Gemini. OpenAI counts 1.2 billion weekly users, though about nine in ten pay nothing.${R('fort')} Google says the Gemini app has reached one billion users.${R('goog')} The first is a weekly count and the second is monthly, so they cannot be ranked against each other.`,
`Companies pay Anthropic first. Menlo Ventures estimates that Claude takes 55% of what enterprises spend on model access, OpenAI 31% and Google 9%.${R('menlo')} Menlo is an investor in Anthropic, so we looked for a second source. Ramp, a payments company, sees what its business customers actually spend. In the week to 18 December, 56.5% of their token spending went to Anthropic and 38.8% to OpenAI.${R('ramp')}`)}
${exhibit('share', 'Two sources agree on who the office pays', 'Share of business spending on AI models. Menlo covers enterprises in 2026, Ramp covers its own customers in one week.', { key: [['k1', 'Menlo Ventures estimate'], ['k3', 'Ramp spending data']] })}
${P(`Ramp’s wider measure is closer. In November 45.6% of its customers paid Anthropic for something and 40.6% paid OpenAI.${R('ramp')} Ramp sees only American businesses that use its cards and payments, so neither source is the whole market. OpenRouter shows a more open contest. There Anthropic took 42% to 54% of weekly spending among the four big closed labs since October, but Google jumped from 19% to 34% in two weeks of November and passed OpenAI. Open models took about a quarter of all spending.${R('or')} Its users are developers who switch easily, so it may be an early sign of where the rest will go.`)}
${take(`Seventeen developers can build a flagship. In both surveys of business buyers, two of them take more than 85% of the spending on models. That is a strong position, and OpenRouter’s developers show it can move within weeks.`)}`);

chapter('value', 'What the market already believes', 'Prices on 22 December 2026', `
${P(`Investors have marked down the suppliers and marked up the lab they can buy. Anthropic sold shares at $83 on 18 November and closed at $137.85 on 22 December, after falling 7.2% that day with the chip makers.${R('ant', 'fool')} On the shares outstanding after the offering that is about $${(LV.anthropicNow / 1000).toFixed(2)}tn, or ${Math.round(LV.antRunRate)} times its October run rate. Staff options and share awards would add to that count.`,
`Oracle closed ${-mk.ORCL.off}% below its 52-week high the same day and Nvidia ${-mk.NVDA.off}% below. Amazon was only ${-mk.AMZN.off}% off.${R('plu')}`)}
${exhibit('market', 'Oracle and the chip makers have fallen furthest', 'Distance from the 52-week high, and price to the past year’s sales, at the close on 22 December 2026.', { key: [['k2', 'Chip makers'], ['k1', 'Clouds and platforms']], data: table(['Company', 'Close', 'From high', 'Market value', 'Price to sales'], D.market.map((m) => [m.name, `$${m.close.toFixed(2)}`, `${minus(m.off)}%`, `$${m.cap >= 1000 ? (m.cap / 1000).toFixed(2) + 'tn' : m.cap + 'bn'}`, `${m.ps.toFixed(1)}x`]), { num: [1, 2, 3, 4], stack: false }) })}
${H('Three explanations')}
${P('The easy reading is that investors doubt the spending will last. We set it against two others.')}
${table(['Explanation', 'What fits', 'What does not'], [
  ['Capex growth is about to stop', 'Chip makers fell more than platforms', 'Amazon has the largest budget and is close to its high'],
  ['Weak balance sheets are being punished', `Oracle, with cash flow far below capex, fell the most`, 'Nvidia and Micron are rich in cash and also fell hard'],
  ['Rules on selling chips to China are tightening', `Nvidia fell again on 22 December, a day after the House vote${R('cnbc', 'plu')}`, 'Oracle sells cloud capacity and does not make chips'],
])}
${P(`No single one covers every company. We think the market is charging for dependence. It marks down companies whose growth rests on a few promises, whether from OpenAI, from regulators or from lenders, and it forgives a big budget where other businesses can pay for it. This is our reading of ten share prices and not a tested result.`)}
${H('Who earns the money today')}
${P(`Share prices suggest that value has moved from chips to models. Profits do not. Nvidia’s operating profit in the quarter to 25 October was $${nvOp.toFixed(1)}bn.${R('nvcfo')} The combined revenue of Anthropic, OpenAI and SpaceX’s AI segment in the quarter to 30 September was about $${labQ}bn. One supplier’s profit was ${r1(nvOp / labQ)} times the sales of three customers. If the rent we described in chapter 7 is counted once, it was ${r1(nvOp / (labQ - 5))} times.`)}
${table(['Lab', 'Value', 'Against revenue', 'Status'], [
  ['Anthropic', `$${(LV.anthropicNow / 1000).toFixed(2)}tn`, `${LV.antRunRate}x run rate, ${LV.antQ3}x the third quarter times four`, 'Listed, 22 December 2026'],
  ['OpenAI', '$852bn', `${LV.openaiClosed}x run rate`, `Closed round of 31 March 2026${R('goai')}`],
  ['OpenAI', '$1.25tn', `${LV.openaiSought}x run rate`, `Sought, not filled${R('fort')}`],
  ['xAI', '$250bn', `${LV.xaiDeal}x 2025 revenue`, `Value given by one unnamed person when SpaceX bought it in February 2026${R('scmp')}`],
  ['Mistral', 'over €21bn', 'revenue not published', `September 2026${R('mist')}`],
  ['DeepSeek', 'over 350bn yuan', 'revenue not published', `First outside round, July 2026 filing${R('caix')}`],
])}`);

chapter('next', 'Three ways the next lap goes', 'Our cases for 2027', `
${P(`Capex is the driver, so our cases start there. The growth rates are our own judgement. A model did not produce them.`)}
${exhibit('scen', 'Capex in 2027 could land anywhere from $657bn to $1,022bn', 'Big Four, $bn. 2026 is the guidance midpoint of $730bn. Our cases apply −10%, +20% and +40%.', {})}
${table(['', 'Bear, −10%', 'Base, +20%', 'Bull, +40%'], [
  ['What happens', 'Lenders or boards call a pause', 'Growth slows but does not stop', 'Orders keep running ahead of supply'],
  ['Who gains', 'Labs with revenue and no debt, and buyers of cheap capacity', 'Labs selling to companies', 'Chip and memory makers'],
  ['Who is hurt', 'Oracle, suppliers priced for growth, challengers without a parent', 'Labs that miss their own targets', 'Free cash flow at every builder'],
  ['The field', 'Narrows to labs inside large companies', 'Stays crowded, because open models keep the entry price low', 'Grows again'],
])}
${P(`We are below the consensus. In September Goldman Sachs counted about $800bn of capex in 2026 and a consensus of $1.1tn for 2027 at the largest American hyperscalers, a wider group than our four. That is growth of roughly 38%, close to our bull case. Goldman’s own analysts go higher still, to $1.2tn, though they expect growth to slow and say the need for outside money will hold it back. They also say balance sheets are not a binding limit yet.${R('gs2')} Microsoft expects its own spending to speed up in the first half of 2027.${R('msft')} We stay lower because a build that has passed its owners’ cash flow needs lenders to agree to every further step. If we are wrong, this is the most likely place.`)}
${H('What would change our mind')}
${table(['We would say', 'If this happens', 'Where it stands'], [
  ['The build is early after all', 'Operating cash flow at the five builders moves back above capex for two quarters running', `Capex is ahead, by $${r1(q.capexTotal - q.ocfTotal)}bn in the third quarter`],
  ['The payoff gap will close', 'The two labs’ combined run rate grows 150% or more over a year', 'Anthropic is above that pace. OpenAI has been flat for two months'],
  ['Use is maturing early', 'The Census share stays inside its error band into the spring', `Flat over four readings, all between 24.2% and 25.0%`],
  ['The race is over', 'One lab holds first place on Arena for two quarters', 'At least three leaders since March'],
])}
${take(`AI is early in use and late in the build. That cannot last. Either customers spend much more or the builders slow down, and because the builders now borrow, their lenders will help decide which.`)}`);

// ---------- assemble ----------
const chapters = CH.map((c, i) => `<section class="air-ch air-wrap" id="${c.id}"><header class="air-head"><div class="air-lane" aria-hidden="true"><span>${i + 1}</span></div><div><h2>${c.title}</h2><p>${c.deck}</p></div></header><div class="air-body">${c.body}</div></section>`).join('\n');
const openers = `${R('btos', 'xbrl')}`;
const src = order.map((id, i) => { const [t, u] = SOURCES[id]; return `<li id="s${i + 1}">${u ? `<a href="${u}">${esc(t)}</a>` : esc(t)}</li>`; }).join('\n');
const unused = Object.keys(SOURCES).filter((k) => !order.includes(k)); if (unused.length) console.log('unused sources:', unused.join(', '));
const TITLE = 'The AI Race: Early in Use, Late in the Build';
const DESC = 'Who leads the AI race, what the build costs and who pays for it. Capex at five big builders passed their cash flow in the third quarter of 2026.';
const nickel = readFileSync(resolve(root, 'more-nickel.html'), 'utf8');
const tag = (name) => nickel.match(new RegExp(`assets/js/${name}\\.js\\?v=([^"]+)`))[1];   // shared scripts keep the version the other pages use
const mast = nickel.slice(nickel.indexOf('<header class="masthead">'), nickel.indexOf('</header>') + 9);
const html = `<!DOCTYPE html>
<html data-theme="light" lang="en">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1, viewport-fit=cover" name="viewport"/>
<title>${TITLE} | Longhand Research</title>
<meta content="${DESC}" name="description"/>
<meta content="#e8e3d7" name="theme-color"/>
<link href="assets/img/favicon.svg" rel="icon" type="image/svg+xml"/>
<link href="https://fonts.googleapis.com" rel="preconnect"/>
<link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/>
<link href="https://fonts.googleapis.com/css2?family=Brygada+1918:ital,wght@0,400..700;1,400..700&amp;family=Schibsted+Grotesk:wght@400..700&amp;family=Libre+Franklin:wght@400..600&amp;family=Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,300..600&amp;family=Sofia+Sans+Extra+Condensed:wght@700..800&amp;family=Sofia+Sans:wght@500..700&amp;family=Literata:opsz,wght@7..72,400..600&amp;display=swap" rel="stylesheet"/>
<script>(function(){let t;try{t=localStorage.getItem('longhand-theme');}catch(e){}document.documentElement.dataset.theme=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';})();</script>
<link href="assets/css/site.css?v=2026-09-29a" rel="stylesheet"/>
<link href="assets/css/v2.css?v=2026-10-24c" rel="stylesheet"/>
<link href="assets/css/report-v2.css?v=2026-11-09opener2" rel="stylesheet"/>
<link href="assets/css/covers.css?v=2026-12-23speed" rel="stylesheet"/>
<link href="assets/css/grove-chrome.css?v=2026-11-13s25" rel="stylesheet"/>
<link href="assets/css/ai-race.css?v=${V}" rel="stylesheet"/>
<script defer src="reports/reports.js?v=2026-12-23airace"></script>
<script defer src="assets/js/site.js?v=${tag('site')}"></script>
<script defer src="assets/js/v2.js?v=2026-11-09opener"></script>
<script defer src="assets/js/research-graph.js?v=${tag('research-graph')}"></script>
<script defer src="assets/js/research-art.js?v=${tag('research-art')}"></script>
<script defer src="assets/js/living-covers-data.js?v=2026-10-27polish"></script>
<script defer src="assets/js/living-covers.js?v=2026-10-27polish"></script>
<script defer src="assets/js/report-context.js?v=2026-11-09opener" blocking="render"></script>
<script defer src="assets/js/ai-race/charts.js?v=${V}"></script>
<script defer src="assets/js/ai-race/page.js?v=${V}"></script>
<meta content="article" property="og:type"/><meta content="${TITLE}" property="og:title"/><meta content="Longhand Research" property="og:site_name"/><meta content="${DESC}" property="og:description"/><meta content="https://longhandresearch.github.io/ai-race.html" property="og:url"/><meta content="https://longhandresearch.github.io/assets/img/og.png" property="og:image"/>
<link href="https://longhandresearch.github.io/ai-race.html" rel="canonical"/><link href="feed.xml" rel="alternate" title="Longhand Research" type="application/rss+xml"/>
<script async data-goatcounter="https://longhandresearch.goatcounter.com/count" src="https://gc.zgo.at/count.v5.js" crossorigin="anonymous" integrity="sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ"></script>
</head>
<body class="v2-page page-airace grove-chrome" data-report-publication>
<a class="skip" href="#main">Skip to research</a>
${mast}
<div class="air-progress" aria-hidden="true"><i></i></div>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><pattern id="air-tooth" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 1.2C2 .6 5 1.9 7 1.2M0 4.7C2.4 5.4 4.6 4 7 4.7" stroke="var(--tooth)" stroke-width="1.7" fill="none"/></pattern></defs></svg>
<main id="main">
<header class="market-hero"><p class="market-kicker">Longhand Research, 23 December 2026</p><h1>${TITLE}</h1><p class="market-deck">${DESC}</p>
<div class="market-stats">
<div><span class="market-stat-label">US firms using AI</span><strong>${use.share}%</strong><small>Census, to 13 December 2026</small></div>
<div><span class="market-stat-label">Capex against cash flow</span><strong>${Math.round(q.capexTotal / q.ocfTotal * 100)}%</strong><small>Five builders, third quarter 2026</small></div>
<div><span class="market-stat-label">Payoff covered</span><strong>${pay.cover}%</strong><small>Our model, if all capex is for AI</small></div>
<div><span class="market-stat-label">Data to</span><strong>22 Dec 2026</strong><small>No rating, no price target</small></div>
</div></header>
<div class="air">
<section class="air-start"><div class="air-wrap"><div class="air-say"><p class="air-call">The track is being laid faster than anyone can run on it.</p>
<p class="air-lede">Two watches time this race. One counts how many people and firms use AI, and it is a quarter of the way round. The other counts what is being spent to build it, and it has already gone past a full lap of what the builders earn. They measure different things, and both matter. This report asks who pays until use catches up.</p></div>
<figure class="air-clocks"><div class="air-chart" data-chart="clocks">${C.clocks(D, 720)}</div><figcaption class="air-cap">One full lap is 100%. The first watch shows the share of US firms that used AI in the two weeks to 13 December 2026. The second shows capital spending, or capex, as a share of operating cash flow at Amazon, Microsoft, Alphabet, Meta and Oracle in the third quarter of 2026. Its outer ring is the part beyond a full lap.${openers}</figcaption></figure></div></section>
<p class="air-note">Claude, an AI model made by Anthropic, helped research and write this report, and Anthropic is one of the companies in it. Its figures here come from its SEC filings, and where a flattering number came from one of its investors we say so and show other sources.</p>
<nav class="air-toc air-wrap" aria-label="Chapters"><ol class="air-lanes">${CH.map((c, i) => `<li><a href="#${c.id}"><b>${i + 1}</b><span>${c.title}</span><small>${c.deck}</small></a></li>`).join('')}</ol></nav>
${chapters}
<section class="air-ch air-wrap" id="notes"><header class="air-head"><div class="air-lane" aria-hidden="true"><span>+</span></div><div><h2>Notes, table and sources</h2><p>How we worked and where each figure comes from</p></div></header><div class="air-body">
${P(`Figures run to 22 December 2026. Filed means a company put the number in a document with the SEC or in its own results. Reported means the press saw it and the company has not confirmed it. All of OpenAI’s financial figures are reported.`,
`The payoff model takes Big Four capex of $150bn, $245bn, $410bn and $730bn for 2023 to 2026. Each year is charged at one over its useful life plus the return on capital, applied to the original cost, then divided by the gross margin. Capex stays flat after 2027 and each year’s spending drops out when its useful life ends.`,
`Market values use shares and prices at the close on 21 December, moved to the close on 22 December. SpaceX is left out of the exhibit because most of its business is not AI.`,
`This is research and not investment advice. It carries no rating and no price target.`)}
<details class="air-more"><summary>All ${D.releases.length} flagship releases</summary><div class="air-rel table-scroll"><table><thead><tr><th scope="col">Date</th><th scope="col">Developer</th><th scope="col">Model</th><th scope="col">Weights</th></tr></thead><tbody>${D.releases.slice().reverse().map((r) => `<tr><td>${C.day(r.date)}</td><td>${esc(r.dev)}</td><td>${esc(r.model)}</td><td>${r.weights}</td></tr>`).join('')}</tbody></table></div></details>
<p><a download href="updates/ai-race-2026-12-22.json">Download the data behind this page</a></p>
<h3>Sources</h3><ol class="air-src">${src}</ol></div></section>
</div>
<div class="air-tip" role="status" aria-hidden="true"></div>
<script type="application/json" id="air-data">${JSON.stringify({ btos: D.btos, cash: D.cash, guided: D.guided, releases: D.releases, arena: D.arena, openGap: D.openGap, split: D.split, anthropicQ: D.anthropicQ, prices: D.prices, spend: D.spend, market: D.market, flows: D.flows, payoff: { capex: pay.capex, total: pay.total } })}</script>
</main>
<footer class="site-footer"><div class="wrap"><div class="footer-inner"><p class="disclaimer">AI industry study, published 23 December 2026. Observations keep their source dates. No investment rating or price target is assigned.</p><p class="colophon">Longhand Research, independent sector research</p></div></div></footer>
</body>
</html>
`;
writeFileSync(resolve(root, 'ai-race.html'), html);
console.log(`ai-race.html ${(html.length / 1024).toFixed(0)} KB, ${CH.length} chapters, ${ex} exhibits, ${order.length} sources`);
