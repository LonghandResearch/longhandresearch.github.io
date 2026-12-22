"""Trace every number in the second-revision draft chapters to a file.

A number passes if it equals, at its printed precision, a value in the outputs, the report inputs, the register or
the model files (allowing percent and thousands scaling, and ignoring sign). What fails is listed for a person to
check. Dates and years are not traced.

    python outlook-2027/quant/models/check_drafts.py
"""
import csv
import pathlib
import re
import sys

import lib

DRAFTS = lib.ROOT.parents[1] / "docs" / "second-revision" / "chapters"
MONTHS = r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)"
# quantities that are definitions of the method rather than data
METHOD = {"10", "12", "0.75", "0.3", "2", "1", "5", "20", "25", "50", "15", "7", "71", "3", "4"}


# Stage 4 and 5 chapters are held to a narrower pool: their own outputs, the stage they lean on, the inputs and the
# register. A number that only matches an unrelated stage's file does not count as traced.
NARROW = {"stage4-breadth.md": ["stage4", "stage1", "stage3"], "stage5-liquidity.md": ["stage5", "stage2"],
          "stage6-inconsistencies.md": ["stage6", "stage1", "stage2", "stage5"],
          "stage7-accountability.md": ["stage7", "stage1", "stage6"]}


def pool(stages=None):
    values = set()
    outputs = lib.OUTPUTS.rglob("*.csv") if stages is None else \
        [f for st in stages for f in (lib.OUTPUTS / st).rglob("*.csv")]
    files = list(outputs) + list((lib.RAW / "report_inputs").glob("*.csv")) \
        + [p for p in lib.AUDIT.glob("*.csv")] + list((lib.MODEL / "v1_1" / "outputs").glob("*.csv"))
    for path in files:
        with open(path, encoding="utf-8", newline="") as fh:
            for row in csv.reader(fh):
                for cell in row:
                    for tok in re.findall(r"-?\d[\d,]*\.?\d*(?:e-?\d+)?", cell):
                        try:
                            values.add(abs(float(tok.replace(",", ""))))
                        except ValueError:
                            pass
    return sorted(values)


def numbers(text):
    text = re.sub(r"<[^>]+>|\{[^}]*\}|outputs/\S+|data/\S+|audit/\S+", " ", text)
    text = re.sub(rf"\b\d{{1,2}}(?: to \d{{1,2}})? {MONTHS}\b|\b{MONTHS}[a-z]* \d{{4}}\b|\b(?:19|20)\d\d\b", " ", text)
    text = re.sub(r"\bv1\.\d\b|\b[A-Z]\d{1,3}\b|\bQ[1-4]\b|\b424\(b\)\(4\)|\bU0\d\d\b", " ", text)
    return re.findall(r"(?<![\w.])\d[\d,]*(?:\.\d+)?", text)


def traced(tok, values):
    import bisect
    raw = tok.replace(",", "").rstrip(".")
    x = float(raw)
    decimals = len(raw.split(".")[1]) if "." in raw else 0
    half = 0.5 * 10 ** -decimals + 1e-9
    if decimals == 0 and x >= 1000:
        half = max(half, 50.0 if x % 100 == 0 else 0.5)          # 19,100 stands for 19,079
    for scale in (1, 100, 0.01, 1000, 0.001):
        lo, hi = (x - half) / scale, (x + half) / scale
        i = bisect.bisect_left(values, min(lo, hi))
        if i < len(values) and values[i] <= max(lo, hi):
            return True
    return False


def main():
    wide = pool()
    narrow = {name: pool(stages) for name, stages in NARROW.items()}
    total, failed = 0, []
    # Stage 8: `check_drafts.py FILE... [--pool stage4,stage1]` traces other markdown files (the book's chapters)
    # against all outputs, or against the stages named after --pool.
    args = sys.argv[1:]
    stages = None
    if "--pool" in args:
        k = args.index("--pool")
        stages = args[k + 1].split(",")
        args = args[:k] + args[k + 2:]
    paths = [pathlib.Path(a) for a in args] if args else sorted(DRAFTS.glob("*.md"))
    chosen = pool(stages) if stages else None
    for path in paths:
        values = chosen or narrow.get(path.name, wide)
        for n, line in enumerate(path.read_text(encoding="utf-8").split("\n"), 1):
            for tok in numbers(line):
                total += 1
                if tok.rstrip(".,") in METHOD:
                    continue
                if not traced(tok.rstrip(".,"), values):
                    failed.append((path.name, n, tok, line.strip()[:120]))
    print(f"{total} numbers in the drafts, {len(failed)} not traced")
    for row in failed:
        print("  {}:{}  {}  | {}".format(*row))


if __name__ == "__main__":
    main()
