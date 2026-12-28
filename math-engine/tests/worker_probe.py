"""Standalone spawn-safe probe used by a pytest subprocess test on Windows."""

import json
import os
import sys

from app.errors import CalculationTimeout
from app.runner import calculate, verify
from app.schemas import CalcRequest


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "hessian":
        result = calculate("vector", CalcRequest(expression="x**3+x*y+y**2", operation="hessian", variables=["x", "y"]))
        print(json.dumps(result))
    elif mode == "timeout":
        os.environ["CALC_TIMEOUT_SECONDS"] = "0.01"
        from app.config import get_settings

        get_settings.cache_clear()
        try:
            calculate("diff", CalcRequest(expression="x**2"))
        except CalculationTimeout:
            import multiprocessing as mp

            print(json.dumps({"status": "timeout", "children": len(mp.active_children())}))
    elif mode == "steps":
        first = verify("steps", {"steps": ["(x+1)**2", "x**2+2*x+1", "x**2+x+x+1"]})
        second = verify("steps", {"steps": ["(x+1)**2", "x**2+2*x+1", "x**2+2*x-1"]})
        unknown = verify("equivalence", {"left": "sqrt(x+y)", "right": "sqrt(x-y)"})
        print(json.dumps({"first": first, "second": second, "unknown": unknown}))
