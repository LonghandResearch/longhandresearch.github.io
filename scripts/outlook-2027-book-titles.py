"""Give the parts and chapters of the Outlook 2027 book edition their titles (13 Dec 2026), once.

A record of the first naming pass. The region split of the same day removed n03.md and renamed Part 2, so
this script is not rerun. docs/outlook-2027-book.md lists the titles as they stand.

  python -I scripts/outlook-2027-book-titles.py          # rewrites the headings in outlook-2027/book/md
  python -I scripts/outlook-2027-book-titles.py --check  # only says whether every heading is in place

The owner asked on 13 Dec 2026 for part and chapter names that read like a book, a little poetic but within
finance, instead of bare labels such as "Checks on the view" or "(new research)". Each new title says the
chapter's own argument, taken from its opening lines. The plain name the heading had before stays with it as the
deck, the line printed under the title ({deck=...}), so nothing a reader used to find a chapter is lost. A
qualifier that was in brackets, such as "new research" or "conditional, not predictions", becomes a tag beside
the deck ({tag=...}) with the same words. The two market chapters of the United States and Indonesia carry the
country in the title already, so their deck would only repeat it, and they have none. No other line changes.
"""
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
MD = Path(__file__).resolve().parents[1] / 'outlook-2027' / 'book' / 'md'

# (file, the heading as it stood without its {icon}/{from} attributes, the new title, deck, tag)
TITLES = [
    ('n01', '# The 2027 view', 'Cheaper oil, dearer money', 'The 2027 view', None),
    ('n01', '## 2027 in brief', 'The shape of 2027', '2027 in brief', None),
    ('n01', '## Global backdrop: valuation and policy', 'Earnings, not rate cuts', 'Global backdrop: valuation and policy', None),
    ('n01', '## Cross-asset', 'The slow unwind', 'Cross-asset', None),
    ('n02', '# The regions', 'Six markets, one yardstick', 'The regions', None),
    ('n02', '## Japan: overweight', 'Japan: the rate rise that pays', 'Japan: overweight', None),
    ('n02', '## Taiwan: overweight', 'Taiwan: growth at a markdown', 'Taiwan: overweight', None),
    ('n02', '## Korea: neutral', 'Korea: cheap on peak profits', 'Korea: neutral', None),
    ('n02', '## China: neutral', 'China: cheap is not enough', 'China: neutral', None),
    ('n02', '## India: neutral', 'India: fair value, with the brakes on', 'India: neutral', None),
    ('n02', '## Euro area: underweight', 'Euro area: the slow lane', 'Euro area: underweight', None),
    ('n03', '# The United States and Indonesia', 'Wall Street and Jakarta', 'The United States and Indonesia', None),
    ('n03', '## The United States', 'United States: fair price, scarce power', None, None),
    ('n03', '## Indonesia', 'Indonesia: priced for a downgrade', None, None),
    ('n03', '## What to watch: the 2027 dates that settle the calls', 'When the verdicts come in', 'What to watch: the 2027 dates that settle the calls', None),
    ('n04', '# The 2027 predictions', 'Scarcity over cycles', 'The 2027 predictions', None),
    ('n04', '## The 2027 predictions', 'Seventy-one calls, one model', 'The 2027 predictions', None),
    ('n04', '## Energy: the oil shock speeds up the electric shift', 'Energy: the year of the electron', 'The oil shock speeds up the electric shift', None),
    ('n04', '## AI: spending peaks in growth, not in size', 'AI: higher, but no longer faster', 'Spending peaks in growth, not in size', None),
    ('n04', '## Science and breakthroughs: what people build and discover', 'Science: a year of first light', 'Breakthroughs: what people build and discover', None),
    ('n04', '## Other sectors: memory, defence, metals and medicine', 'Sectors: selling what is scarce', 'Memory, defence, metals and medicine', None),
    ('n04', '## Work and people: AI changes who gets hired before it changes how many', 'Work: the graduate squeeze', 'AI changes who gets hired before it changes how many', None),
    ('n04', '## What the big houses say, and where we differ', 'Where we part from the crowd', 'What the big houses say, and where we differ', None),
    ('n05', '# Checks on the view', 'The view under stress', 'Checks on the view', None),
    ('n05', '## The audit in brief', 'The view, cross-examined', 'The audit in brief', None),
    ('n05', '## Global credit markets and financial stress (new research)', 'Credit, the weakest link', 'Global credit markets and financial stress', 'New research'),
    ('n05', '## Global liquidity and financial conditions (new research)', 'The price of money', 'Global liquidity and financial conditions', 'New research'),
    ('n05', '## Global equity valuation framework (new research)', 'What a dollar of earnings costs', 'Global equity valuation framework', 'New research'),
    ('n05', '## Earnings revisions and market breadth (new research)', 'The rally broadens', 'Earnings revisions and market breadth', 'New research'),
    ('n05', '## Geopolitical risk matrix (conditional, not predictions)', 'Six ifs, no odds', 'Geopolitical risk matrix', 'Conditional, not predictions'),
    ('n05', '## Cross-asset allocation framework (proposal)', 'Gold, the one overweight', 'Cross-asset allocation framework', 'Proposal'),
    ('n06', '# How we will be graded', 'Keeping score', 'How we will be graded', None),
    ('n06', '## Priority findings', 'Ten problems, seven of them serious', 'Priority findings', None),
    ('n06', '## Page-referenced audit of the 15 areas', 'Fifteen areas, page by page', 'Page-referenced audit of the 15 areas', None),
    ('n06', '## Quantitative model validation', 'Better than a coin flip?', 'Quantitative model validation', None),
    ('n06', '## Forecasting accountability framework (built)', 'A record we cannot rewrite', 'Forecasting accountability framework', 'Built'),
    ('n06', '## Updated forecasts: model v1.1', 'Seven calls move', 'Updated forecasts: model v1.1', None),
    ('n06', '## Proposed publication structure', 'A blueprint for the next edition', 'Proposed publication structure', None),
    ('n06', '## Change register: what each proposal does', 'Thirteen proposals on the ledger', 'Change register: what each proposal does', None),
    ('n06', '## Integration log and open decisions', 'What is settled, what is still open', 'Integration log and open decisions', None),
    ('n07', '# Appendices', 'The fine print', 'Appendices', None),
    ('n07', '## Appendix A. Scorecard of every 2027 call', 'Appendix A. Every call, on the record', 'Scorecard of every 2027 call', None),
    ('n07', '## Appendix B. Method: how the calls are built', 'Appendix B. How a probability is made', 'Method: how the calls are built', None),
    ('n07', '## Appendix C. Fact checks, 11 Dec 2026', 'Appendix C. Five facts, checked', 'Fact checks, 11 Dec 2026', None),
    ('n07', '## Appendix D. Data gaps and checks before publishing', 'Appendix D. What we could not verify', 'Data gaps and checks before publishing', None),
    ('n08', '# Sources', 'The paper trail', 'Sources', None),
    ('n08', '## Sources', 'Where every number comes from', 'Sources', None),
]


def split(line):
    """The heading text and its trailing {attr=...} groups, kept in order."""
    head, attrs = line, ''
    i = line.find(' {')
    if i >= 0:
        head, attrs = line[:i], line[i:]
    return head.rstrip(), attrs


def new_line(old, title, deck, tag, attrs):
    hashes = old.split(' ', 1)[0]
    extra = (f' {{deck={deck}}}' if deck else '') + (f' {{tag={tag}}}' if tag else '')
    return f'{hashes} {title}{extra}{attrs}'


def main(check):
    texts = {n: (MD / f'{n}.md').read_text(encoding='utf-8') for n in sorted({t[0] for t in TITLES})}
    missing, done = [], 0
    for n, old, title, deck, tag in TITLES:
        lines = texts[n].split('\n')
        want_new = [k for k, L in enumerate(lines) if L.startswith('#') and split(L)[0] == f"{old.split(' ', 1)[0]} {title}"]
        hits = [k for k, L in enumerate(lines) if L.startswith('#') and split(L)[0] == old]
        if want_new and not hits:
            done += 1
            continue
        if len(hits) != 1:
            missing.append(f'{n}: {old} ({len(hits)} matches)')
            continue
        if check:
            missing.append(f'{n}: {old} still has its old title')
            continue
        k = hits[0]
        lines[k] = new_line(old, title, deck, tag, split(lines[k])[1])
        texts[n] = '\n'.join(lines)
        done += 1
    if missing:
        raise SystemExit('Headings not in place:\n  ' + '\n  '.join(missing))
    if not check:
        for n, t in texts.items():
            (MD / f'{n}.md').write_text(t, encoding='utf-8', newline='\n')
    parts = sum(1 for t in TITLES if t[1].startswith('# '))
    print(f'{"Checked" if check else "Set"} {done} titles: {parts} parts and {done - parts} chapters.')


main('--check' in sys.argv)
