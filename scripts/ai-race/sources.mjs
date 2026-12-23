// The core sources of ai-race.html, grouped by who published them. Each link was opened and read on 23 December 2026.
// One entry is one number on the page. A claim that rested only on a minor source was taken out with it.
const SEC = 'https://www.sec.gov/Archives/edgar/data';
export const SOURCES = {
  btos: ['US Census Bureau, Business Trends and Outlook Survey', [['national tables, 17 December 2026', 'https://www.census.gov/programs-surveys/btos.html']]],
  big: ['Filings and results of the five builders', [
    ['cash flow statements in SEC company facts, 2023 to 2026', 'https://www.sec.gov/search-filings/edgar-application-programming-interfaces'],
    ['Amazon', `${SEC}/1018724/000101872426000038/amzn-20260930xex991.htm`], ['Amazon fourth-quarter releases for 2023', `${SEC}/1018724/000101872424000006/`], ['2024', `${SEC}/1018724/000101872425000002/`], ['2025', `${SEC}/1018724/000101872426000002/`],
    ['Alphabet results', `${SEC}/1652044/000165204426000080/googexhibit991q32026.htm`], ['Alphabet call, with guidance', 'https://s206.q4cdn.com/479360582/files/doc_events/2026/Oct/28/2026_Q3_Earnings_Transcript.pdf'],
    ['Meta', `${SEC}/1326801/000162828026066700/meta-09302026xexhibit991.htm`], ['Microsoft calls of October 2026', 'https://www.microsoft.com/en-us/investor/events/fy-2027/earnings-fy-2027-q1'], ['April 2026', 'https://www.microsoft.com/en-us/investor/events/fy-2026/earnings-fy-2026-q3'], ['and back to April 2023', 'https://www.microsoft.com/en-us/investor/events/fy-2023/earnings-fy-2023-q3'],
    ['Oracle', `${SEC}/1341439/000119312526495937/orcl-ex99_1.htm`]]],
  ant: ['Anthropic', [['prospectus, 18 November 2026', `${SEC}/2130357/000162828026074944/anthropicpbc-424b4.htm`], ['Form 8-K, 25 November 2026', `${SEC}/2130357/000162828026075973/ant-20261119.htm`]]],
  sp: ['SpaceX, owner of xAI', [['Form 10-Q, third quarter 2026', `${SEC}/1181412/000162828026066880/spcx-20260930.htm`], ['prospectus, 12 June 2026', `${SEC}/1181412/000162828026042639/spaceexplorationtechnologi.htm`]]],
  nv: ['Nvidia, third quarter of fiscal 2027', [['CFO commentary', `${SEC}/1045810/000104581026000088/q3fy27cfocommentary.htm`], ['Form 10-Q', `${SEC}/1045810/000104581026000101/nvda-20261025.htm`]]],
  mu: ['Micron', [['first-quarter fiscal 2027 results, 17 December 2026', `${SEC}/723125/000072312526000042/a2027q1ex991-pressrelease.htm`]]],
  oai: ['OpenAI’s finances, as reported by the press', [
    ['The Wall Street Journal via TechCrunch, 4 December 2026', 'https://techcrunch.com/2026/12/04/openais-annualized-revenue-reportedly-hovers-at-50b/'],
    ['The Wall Street Journal via SiliconANGLE, 18 August 2026', 'https://siliconangle.com/2026/08/18/openai-falls-further-behind-anthropic-with-disappointing-revenue-growth-and-mounting-losses/'],
    ['Bloomberg, November 2026', 'https://news.bgov.com/private-equity/openai-third-quarter-revenue-soars-nearly-50-to-10-billion'],
    ['Fortune, 16 December 2026', 'https://fortune.com/2026/12/16/openai-struggles-to-close-funding-round-investors-anthropic-ipo/'],
    ['Semafor, 10 April 2026', 'https://www.semafor.com/article/04/10/2026/anthropic-is-gaining-on-openais-revenue-but-hasnt-yet-eclipsed-it']]],
  deals: ['OpenAI’s own announcements', [
    ['funding round, 31 March 2026', 'https://openai.com/index/accelerating-the-next-phase-ai/'], ['Microsoft', 'https://openai.com/index/next-chapter-of-microsoft-openai-partnership/'],
    ['Amazon', 'https://www.aboutamazon.com/news/aws/amazon-open-ai-strategic-partnership-investment'], ['AMD', 'https://openai.com/index/openai-amd-strategic-partnership/'],
    ['Broadcom', 'https://openai.com/index/openai-and-broadcom-announce-strategic-collaboration/'],
    ['Nvidia, with the Financial Times report on what replaced it', 'https://www.business-standard.com/technology/tech-news/nvidia-30bn-openai-investment-after-shelving-100bn-deal-126022000503_1.html']]],
  gs: ['Goldman Sachs Research', [['AI capex, required revenues, and what is priced in, 24 September 2026', 'https://www.gspublishing.com/content/research/en/reports/2026/09/24/17991761-4354-496a-bf3a-26b281c829fc.html'], ['global AI investment in 2026', 'https://www.goldmansachs.com/insights/articles/global-investment-is-forecast-to-exceed-1-trillion-in-2026']]],
  fact: ['FactSet', [['Hyperscalers Tap External Financing, 23 July 2026', 'https://insight.factset.com/hyperscalers-tap-external-financing-as-ai-capex-outruns-cash-flow']]],
  epoch: ['Epoch AI (CC BY)', [['models database, 21 December 2026', 'https://epoch.ai/data/ai-models'], ['price trends, 12 March 2025', 'https://epoch.ai/data-insights/llm-inference-price-trends'], ['Wikipedia’s list of large language models, for release dates', 'https://en.wikipedia.org/wiki/List_of_large_language_models']]],
  hai: ['Stanford HAI, AI Index', [['2026 report, chapter 2', 'https://hai.stanford.edu/assets/files/ai_index_report_2026_chapter_2_technical.pdf'], ['2025 report', 'https://hai.stanford.edu/ai-index/2025-ai-index-report/technical-performance']]],
  arena: ['Arena text leaderboard, read from copies', [['BenchLeader, 20 December 2026', 'https://www.benchleader.com/benchmarks/lmarena_text'], ['Arena’s post of 15 December via Advance Intelligence', 'https://www.advanceintelligence.ai/story/2026-12-15-20']]],
  china: ['Chips in China', [
    ['Reuters on IDC’s 2025 data, in Khaleej Times', 'https://www.khaleejtimes.com/business/tech/chinese-chipmakers-claim-nearly-half-of-of-local-market-as-nvidias-lead-shrinks-idc-says'],
    ['TechNode on IDC’s first-half 2026 data', 'https://technode.com/2026/10/14/nvidias-china-ai-chip-share-falls-to-34-as-huawei-reaches-28/'],
    ['CNBC on the House vote, 21 December 2026', 'https://www.cnbc.com/2026/12/21/house-ai-chip-export-control-nvidia.html'], ['DeepSeek change log', 'https://api-docs.deepseek.com/updates']]],
  list: ['Price lists, read 23 December 2026', [
    ['OpenAI', 'https://developers.openai.com/api/docs/models/gpt-6.3-astra.md'], ['Anthropic', 'https://platform.claude.com/docs/en/about-claude/pricing'], ['Google', 'https://ai.google.dev/gemini-api/docs/pricing'],
    ['DeepSeek', 'https://api-docs.deepseek.com/quick_start/pricing'], ['Alibaba Cloud', 'https://www.alibabacloud.com/help/en/model-studio/model-pricing'], ['xAI', 'https://docs.x.ai/docs/models'], ['TechCrunch for Meta', 'https://techcrunch.com/2026/10/12/meta-releases-its-first-frontier-model-muse-wonder/']]],
  or: ['OpenRouter', [['State of AI 2026, December 2026', 'https://openrouter.ai/state-of-ai/2026']]],
  menlo: ['Menlo Ventures, an investor in Anthropic', [['The State of Enterprise AI, 3 November 2026', 'https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/']]],
  ramp: ['Ramp', [['AI Index, week to 18 December 2026', 'https://ramp.com/data/ai-index']]],
  px: ['Share prices of 22 December 2026', [['Pluang, daily candles and key statistics', 'https://pluang.com/'], ['The Motley Fool on Anthropic’s close', 'https://www.fool.com/coverage/stock-market-today/2026/12/22/stock-market-today-dec-22-anthropic-falls-amid-tighter-ai-chip-export-limits/']]],
};
