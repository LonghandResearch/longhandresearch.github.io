"""Shared paths, loaders and run manifests for the quant scripts."""
import datetime
import hashlib
import json
import pathlib
import subprocess

import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[1]          # outlook-2027/quant
RAW = ROOT / "data" / "raw"
PROCESSED = ROOT / "data" / "processed"
OUTPUTS = ROOT / "outputs"
MODEL = ROOT.parent / "predictions-model"
AUDIT = ROOT.parent / "audit"
SEED = 2027


def panel():
    df = pd.read_csv(PROCESSED / "monthly_panel.csv")
    df.index = pd.PeriodIndex(df.pop("month"), freq="M")
    return df


def consensus():
    df = pd.read_csv(PROCESSED / "consensus.csv")
    df["origin"] = pd.PeriodIndex(df["origin"], freq="M")
    df["target"] = pd.PeriodIndex(df["target"], freq="M")
    return df


def sha256(path):
    return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()


def git_commit():
    try:
        return subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
    except Exception:  # noqa: BLE001
        return "unknown"


def manifest(stage_dir, script, inputs, extra=None):
    """Record what produced the files in a stage folder: script and input hashes, seed, the git commit the run
    started from and the run date. Rerunning on unchanged inputs gives the same results and a new date."""
    path = stage_dir / "manifest.json"
    data = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    name = pathlib.Path(script).name
    data[name] = {
        "seed": SEED,
        "git_commit": git_commit(),
        "run_date": datetime.date.today().isoformat(),
        "script_sha256": sha256(script),
        "inputs": {str(pathlib.Path(p).resolve().relative_to(ROOT.parent)).replace("\\", "/"): sha256(p) for p in inputs},
    }
    if extra:
        data[name].update(extra)
    path.write_text(json.dumps(data, indent=2, sort_keys=True) + "\n", encoding="utf-8", newline="\n")


def write_csv(df, path, **kw):
    path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(path, index=kw.pop("index", False), float_format=kw.pop("float_format", "%.6g"), lineterminator="\n", **kw)
