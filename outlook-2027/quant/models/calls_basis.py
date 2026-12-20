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
    out = pd.DataFrame({"id": calls.id, "call": calls.id.map(reg.forecast_variable),
                        "probability_original": calls.id.map(reg.probability_pct),
                        "probability_current": calls.prob_v11_published,
                        "basis": calls.type.map(lambda t: "analyst judgment" if t == "expert" else "model-derived"),
                        "model_type": calls.type, "inputs": calls.type.map(INPUTS)})
    lib.write_csv(out, lib.OUTPUTS / "stage1" / "calls_basis.csv")
    lib.manifest(lib.OUTPUTS / "stage1", __file__, [lib.AUDIT / "forecast_register_original.csv",
                                                    lib.MODEL / "v1_1" / "outputs" / "calls_v11.csv"])
    print(out.groupby(["basis", "model_type"]).size())


if __name__ == "__main__":
    main()
