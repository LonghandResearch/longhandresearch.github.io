"""Label each of the 71 calls as model-derived or analyst judgment (fix F2), from the restored register and model v1.1.

    python outlook-2027/quant/models/calls_basis.py
"""
import pandas as pd

import lib

INPUTS = {"expert": "probability set directly", "continuous": "sourced central estimate by scenario and error spread",
          "scenario": "simulated; conditional probabilities set by judgment", "market": "simulated; drift and loadings set by judgment"}


def main():
    reg = pd.read_csv(lib.AUDIT / "forecast_register_original.csv")
    reg = reg[reg.series.str.startswith("P")].set_index("forecast_id")
    calls = pd.read_csv(lib.MODEL / "v1_1" / "outputs" / "calls_v11.csv")
    current = reg.probability_pct.astype(float).to_dict()
    for u in pd.read_csv(lib.AUDIT / "forecast_register_updates.csv").itertuples():
        if u.field_changed == "probability_pct" and u.forecast_id in current:
            current[u.forecast_id] = float(u.updated_value)
    out = pd.DataFrame({"id": calls.id, "call": calls.id.map(reg.forecast_variable),
                        "probability_original": calls.id.map(reg.probability_pct),
                        "probability_v11_published": calls.prob_v11_published,
                        "probability_current": calls.id.map(current),
                        "basis": calls.type.map(lambda t: "analyst judgment" if t == "expert" else "model-derived"),
                        "model_type": calls.type, "inputs": calls.type.map(INPUTS)})
    lib.write_csv(out, lib.OUTPUTS / "stage1" / "calls_basis.csv")
    lib.manifest(lib.OUTPUTS / "stage1", __file__, [lib.AUDIT / "forecast_register_original.csv", lib.AUDIT / "forecast_register_updates.csv",
                                                    lib.MODEL / "v1_1" / "outputs" / "calls_v11.csv"])
    print(out.groupby(["basis", "model_type"]).size())


if __name__ == "__main__":
    main()
