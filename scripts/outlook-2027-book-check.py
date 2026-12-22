"""Checks the printed Outlook 2027 book and the numbers in its chapter text.

1. Numbers. Every number in the chapter text (outlook-2027/book/md/n01.md to n08.md) must appear in the
   12 December 2026 final PDF of the revision pack, or, for the US and Indonesia slots, on the RPT-030
   page (outlook-2027.html). Chart captions are left out here because the chart specs carry them.
2. The print edition (outlook-2027/longhand-outlook-2027-book.pdf):
   - no text below 8 pt;
   - the text sets only in the web fonts (which Edge embeds as Type 3), Gaegu, and Consolas for the one
     block of model formulas; any other font means a glyph fell back to a system font;
   - no two pieces of text overlap on a page (more than 30% of the smaller one), leaving out the
     paper halo that repeats a chart label under itself;
   - every body page carries the running foot, and the file has its bookmarks;
   - the file is under 50 MB, so GitHub takes it without a warning;
   - every figure prints its title and its source on the same page: the book's charts by their title in
     charts.json (or the md) and the first words of their caption, and the RPT-030 exhibits with one chart
     by their head and their source line. Added 13 Dec 2026, after an exhibit head and its legend printed at
     the foot of one page and its chart on the next.

Usage: python -I scripts/outlook-2027-book-check.py [--pack PATH-TO-12-DEC-PDF] [--pdf PATH]
Without --pack the number check is skipped and says so. Exit code 1 on any failure.
"""

import argparse
import html
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
NUM = re.compile(r'(?<![\w.])[-+]?\d[\d,]*(?:\.\d+)?')
ALLOWED_FONTS = {'Gaegu-Regular', 'Gaegu-Bold', 'Consolas'}
FOOT = 'Longhand Research, Outlook 2027'


def norm(text):
    text = unicodedata.normalize('NFKC', text).replace('­', '')
    for ch in '−–—':
        text = text.replace(ch, '-')
    return re.sub(r'-\n', '-', text)


def tokens(text):
    out = []
    for m in NUM.finditer(text):
        s = m.group(0).rstrip(',').lstrip('+-')
        if s:
            out.append(s)
    return out


def check_numbers(pack_pdf):
    pack = pymupdf.open(pack_pdf)
    known = set(tokens(norm(' '.join(p.get_text() for p in pack))))
    rpt = (ROOT / 'outlook-2027.html').read_text(encoding='utf-8')
    rpt = re.sub(r'<(script|style)[^>]*>.*?</\1>', ' ', rpt, flags=re.S)
    known |= set(tokens(norm(html.unescape(re.sub(r'<[^>]+>', ' ', rpt)))))
    fails, total = [], 0
    for f in sorted((ROOT / 'outlook-2027' / 'book' / 'md').glob('n0*.md')):
        text = norm(f.read_text(encoding='utf-8'))
        text = re.sub(r'\{\{(fig|chart)[^}]*\}\}', ' ', text)
        text = re.sub(r'\{[a-z]+=[^}]*\}', ' ', text)
        for i, line in enumerate(text.split('\n'), 1):
            for s in tokens(line):
                total += 1
                if s not in known:
                    fails.append(f'{f.name}:{i} {s} is in neither the 12 Dec PDF nor RPT-030')
    return total, fails


def spans(page):
    out = []
    for b in page.get_text('dict')['blocks']:
        for li, line in enumerate(b.get('lines', [])):
            for s in line['spans']:
                if s['text'].strip():
                    out.append((s, (b['number'], li)))
    return out


def area(r):
    return max(0.0, r[2] - r[0]) * max(0.0, r[3] - r[1])


def check_pdf(path):
    fails = []
    size = os.path.getsize(path)
    if size >= 50 * 1024 * 1024:
        fails.append(f'the file is {size / 1e6:.1f} MB, over 50 MB')
    doc = pymupdf.open(path)
    toc = doc.get_toc()
    if len(toc) < 40:
        fails.append(f'only {len(toc)} bookmarks')
    smallest = 99.0
    for pno, page in enumerate(doc, 1):
        items = spans(page)
        for s, _ in items:
            smallest = min(smallest, s['size'])
            if s['size'] < 7.95:
                fails.append(f'page {pno}: "{s["text"][:40]}" prints at {s["size"]:.1f} pt')
            font = s['font']
            if not font.startswith('Type3') and font.split('+')[-1] not in ALLOWED_FONTS:
                fails.append(f'page {pno}: "{s["text"][:40]}" falls back to {font}')
        for i in range(len(items)):
            a, la = items[i]
            ra = a['bbox']
            for j in range(i + 1, len(items)):
                b, lb = items[j]
                if la == lb:
                    continue
                rb = b['bbox']
                ix = min(ra[2], rb[2]) - max(ra[0], rb[0])
                iy = min(ra[3], rb[3]) - max(ra[1], rb[1])
                if ix <= 0 or iy <= 0:
                    continue
                inter = ix * iy
                small = min(area(ra), area(rb))
                if small <= 0 or inter <= 0.3 * small:
                    continue
                if a['text'].strip() == b['text'].strip() and inter >= 0.8 * small:
                    continue  # the paper halo under a chart label, which may carry a leading space
                fails.append(f'page {pno}: "{a["text"][:30]}" overlaps "{b["text"][:30]}"')
        if pno > 1 and FOOT not in page.get_text():
            fails.append(f'page {pno}: no running foot')
    return doc.page_count, size, smallest, fails


def squash(text):
    return re.sub(r'\s+', ' ', norm(text)).strip()


def check_figures(path):
    doc = pymupdf.open(path)
    texts = [squash(p.get_text()) for p in doc]
    # charts.json, then the second revision's charts-s*.json, in the order the builder reads them
    charts = {}
    for f in [ROOT / 'outlook-2027' / 'book' / 'charts.json', *sorted((ROOT / 'outlook-2027' / 'book').glob('charts-s*.json'))]:
        charts.update(json.loads(f.read_text(encoding='utf-8'))['charts'])
    md = '\n'.join(f.read_text(encoding='utf-8') for f in sorted((ROOT / 'outlook-2027' / 'book' / 'md').glob('*.md')))
    figs = []
    for m in re.finditer(r'\{\{fig ([^|}]+)\|([^}]*)\}\}', md):
        figs.append((m.group(1).strip(), charts[m.group(1).strip()]['title'], m.group(2)))
    for m in re.finditer(r'\{\{chart [^|]+\|([^|]+)\|([^}]*)\}\}', md):
        figs.append((m.group(1).strip()[:30], m.group(1).strip(), m.group(2)))
    rpt = (ROOT / 'outlook-2027.html').read_text(encoding='utf-8')
    # RPT-030 exhibits drawn as a table may run on to the next page, row by row, as RPT-030 prints them. A table
    # is drawn by script, so the exhibit keys come from page.js: a draw function that writes a table, and the
    # key it is called with.
    js = (ROOT / 'assets' / 'js' / 'outlook-2027' / 'page.js').read_text(encoding='utf-8')
    tabular_fns = set()
    for m in re.finditer(r'\n  function (draw\w+)\(([\s\S]*?)(?=\n  function |\Z)', js):
        if re.search(r'<table|ledger\(|createElement\(.table.\)', m.group(2)):
            tabular_fns.add(m.group(1))
    tabular = {k for f, k in re.findall(r"(draw\w+)\(at\('([a-z-]+)'\)", js) if f in tabular_fns}
    for ex in re.findall(r'<figure class="o-exhibit[^"]*"[\s\S]*?</figure>', rpt):
        key = re.search(r'data-exhibit="([^"]+)"', ex)
        if len(re.findall(r'class="o-chart', ex)) != 1 or '<table' in ex or (key and key.group(1) in tabular):
            continue
        head = re.search(r'<h3>([\s\S]*?)</h3>', ex)
        foot = re.search(r'<div class="o-foot"><span>([\s\S]*?)</span>', ex)
        if head and foot:
            figs.append(('RPT-030 ' + html.unescape(re.sub(r'<[^>]+>', '', head.group(1)))[:30], html.unescape(re.sub(r'<[^>]+>', '', head.group(1))), html.unescape(re.sub(r'<[^>]+>', '', foot.group(1)))))
    fails = []
    for name, title, cap in figs:
        t = squash(title)[:40]
        c = squash(re.sub(r'<[^>]+>', '', cap).split(' || ')[0].split(' · ')[0])[:40]
        pages = [i for i, x in enumerate(texts) if t in x]
        if not pages:
            fails.append(f'{name}: title not found in the print edition')
        elif not any(c in texts[i] for i in pages):
            fails.append(f'{name}: title on page {pages[0] + 1} but its source is on another page')
    return len(figs), fails


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('--pack', help='the 12 December 2026 final PDF of the revision pack')
    ap.add_argument('--pdf', default=str(ROOT / 'outlook-2027' / 'longhand-outlook-2027-book.pdf'))
    args = ap.parse_args()
    bad = 0
    if args.pack:
        total, fails = check_numbers(args.pack)
        print(f'Numbers: {total} in the chapter text, {len(fails)} not found in the 12 Dec PDF or RPT-030.')
        for f in fails:
            print('  ' + f)
        bad += len(fails)
    else:
        print('Numbers: skipped, pass --pack with the 12 Dec PDF to run it.')
    pages, size, smallest, fails = check_pdf(args.pdf)
    print(f'Print edition: {pages} pages, {size / 1e6:.1f} MB, smallest text {smallest:.1f} pt, {len(fails)} problems.')
    for f in fails[:80]:
        print('  ' + f)
    bad += len(fails)
    n, ffails = check_figures(args.pdf)
    print(f'Figures: {n} checked, {len(ffails)} with title and source on different pages.')
    for f in ffails:
        print('  ' + f)
    bad += len(ffails)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
