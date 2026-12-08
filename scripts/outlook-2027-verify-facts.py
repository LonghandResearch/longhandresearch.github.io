"""Check every Outlook 2027 fact against the saved copy of its source.

Each fact carries `check`: the text exactly as its source prints it. This script
extracts the text of each raw file and fails if any check string is missing.

Usage:
  python -I scripts/outlook-2027-verify-facts.py <raw reports dir> outlook-2027/data/facts-2026-12-07.json
"""
import html, json, re, sys
from pathlib import Path

FILES = {
    'iea-energy-ai': 'iea_energy_ai_exec.html',
    'wsts-autumn-2026': 'wsts_autumn2026.pdf',
    'wsts-q2-2026': 'wsts_recent.html',
    'ifr-industrial-2026': 'ifr_five-million-robots-now-operate-in-factories-globally.html',
    'ifr-service-2026': 'ifr_global-sales-of-professional-service-robots-surge-24-percent.html',
    'fbi-ic3-2025': 'ic3_2025.pdf',
    'kemenkeu-sp172': 'kemenkeu_sp172_apbn2027.pdf',
    'kemenkeu-mediakeuangan-apbn2027': 'mediakeuangan_apbn2027.html',
    'bps-gdp-q3-2026': 'bps_169700.html',
    'bps-gdp-q2-2026': 'bps_169699.html',
    'bps-gdp-q1-2026': 'bps_169698.html',
    'bps-gdp-2025': 'bps_169697.html',
    'sia-oct-2026': 'sia_oct_2026.html',
    'sia-q3-2026': 'sia_q3_2026.html',
    'insg-oct-2026': 'insg_press_oct2026.pdf',
    'wgc-gdt-q3-2026': 'wgc_gdt_q3_2026.pdf',
    'ojk-iasc-2026-12-03': 'ojk_antiscam_intl.html',
    'icsg-oct-2026': 'icsg_forecast_2026-10-14.pdf',
    'reuters-icsg-2025-10-27': 'reuters_icsg_2025-10-27.txt',
    'bssn-2026-10-13': 'bssn_susec_2026-10-13.html',
    'bssn-2026-10-14': 'bssn_i40_2026-10-14.html',
    'ojk-rdkb-okt-2026': 'ojk_rdkb_okt2026.pdf',
    'ojk-rdkb-des-2025': 'ojk_rdkb_des2025.pdf',
}

def text_of(path):
    if path.suffix == '.pdf':
        import pymupdf
        doc = pymupdf.open(path)
        raw = ' '.join(page.get_text() for page in doc)
    else:
        raw = path.read_bytes().decode('utf-8', 'replace')
        raw = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', raw, flags=re.S)
        raw = re.sub(r'<[^>]+>', ' ', raw)
        raw = html.unescape(raw.replace('&nbsp;', ' ').replace('&mdash;', '-'))
    return ' '.join(raw.split())

def main(raw_dir, facts_path):
    facts = json.loads(Path(facts_path).read_text(encoding='utf-8'))
    texts = {src: text_of(Path(raw_dir) / name) for src, name in FILES.items()}
    failed = 0
    for f in facts['facts']:
        check = f.get('check')
        if not check:
            print('NO CHECK ', f['key']); failed += 1; continue
        if check not in texts[f['source']]:
            print('NOT FOUND', f['key'], repr(check)); failed += 1
    print(f"{len(facts['facts']) - failed} of {len(facts['facts'])} facts found in their sources")
    return 1 if failed else 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1], sys.argv[2]))
