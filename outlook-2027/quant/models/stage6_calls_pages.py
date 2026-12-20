"""Stage 6, item 7: model-derived and analyst-judgment probabilities, with the first edition's pages (82 to 94).

Stage 1 labelled the 71 calls in `outputs/stage1/calls_basis.csv`. This script adds the page of each call in the first
edition's scorecard and estimates tables, and the label the first edition's own scorecard put in its Driver column, so
that the split can be checked against the page it is printed on. The page file comes from `original_index.py`, which
reads the first edition PDF.

    python outlook-2027/quant/models/stage6_calls_pages.py
"""
import pandas as pd

import lib

OUT = lib.OUTPUTS / "stage6"
INDEX = lib.RAW / "report_inputs" / "original_edition_index.csv"
BASIS = lib.OUTPUTS / "stage1" / "calls_basis.csv"

CLASS = {"expert": "A. Analyst judgment: the probability is set directly",
         "continuous": "B. Model-derived: sourced central estimate, error spread from the source's own record",
         "scenario": "C. Model-derived, but simulated from inputs set by judgment",
         "market": "C. Model-derived, but simulated from inputs set by judgment"}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    idx = pd.read_csv(INDEX)
    b = pd.read_csv(BASIS)
    m = b.merge(idx[["call_id", "scorecard_page", "estimate_page", "scorecard_driver_label", "how_read"]], left_on="id", right_on="call_id", how="left")
    assert m.scorecard_page.notna().all() and len(m) == 71
    m["first_edition_label"] = m.scorecard_driver_label.map(lambda d: "Judgment" if d == "Judgment" else "a model driver")
    m["label_agrees_with_stage1"] = (m.first_edition_label == "Judgment") == (m.basis == "analyst judgment")
    m["class"] = m.model_type.map(CLASS)
    cols = ["id", "call", "scorecard_page", "estimate_page", "scorecard_driver_label", "first_edition_label", "basis", "model_type", "class",
            "probability_original", "probability_v11_published", "probability_current", "label_agrees_with_stage1", "how_read"]
    out = m[cols]
    lib.write_csv(out, OUT / "calls_basis_pages.csv", float_format="%.7g")

    g = out.groupby("class").agg(calls=("id", "count"), mean_probability_original=("probability_original", "mean"),
                                 pages=("scorecard_page", lambda s: f"{int(s.min())} to {int(s.max())}")).reset_index()
    g["share_of_71_pct"] = 100 * g.calls / len(out)
    total = pd.DataFrame([{"class": "All calls", "calls": len(out), "mean_probability_original": out.probability_original.mean(),
                           "pages": "82 to 87", "share_of_71_pct": 100.0}])
    summary = pd.concat([g, total], ignore_index=True)
    summary["first_edition_label_judgment"] = summary["class"].map(
        lambda c: int((out[out["class"] == c].first_edition_label == "Judgment").sum()) if c != "All calls" else int((out.first_edition_label == "Judgment").sum()))
    lib.write_csv(summary, OUT / "calls_basis_summary.csv", float_format="%.7g")
    lib.manifest(OUT, __file__, [INDEX, BASIS])
    print(summary.round(1).to_string(index=False))
    print("label disagreements:", int((~out.label_agrees_with_stage1).sum()))


if __name__ == "__main__":
    main()
