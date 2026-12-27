"""Hard timeout using a child process; SymPy never runs in the API process."""
import multiprocessing as mp
from queue import Empty
import sympy as sp
from app.config import get_settings
from app.errors import CalculationTimeout
from app.safe_parser import parse_expression
from app.solvers.limits import solve_limit
from app.solvers.derivatives import solve_diff
from app.solvers.integrals import solve_integrate
from app.solvers.series import solve_series
from app.solvers.vector_calc import solve_vector

SOLVERS = {"limit": solve_limit, "diff": solve_diff, "integrate": solve_integrate,
           "series": solve_series, "vector": solve_vector}


def _compute(operation, payload, output):
    try:
        result = SOLVERS[operation](payload)
        if result in (sp.nan, sp.zoo) or result.has(sp.Limit, sp.Integral, sp.Derivative):
            output.put(("unknown", "undefined", "A expressão não possui um valor definido neste caso."))
            return
        output.put(("ok", sp.srepr(result), sp.latex(result), float(result.evalf()) if result.is_number and result.is_real else None))
    except Exception as exc:
        # Return a narrow, controlled failure. Never serialize traceback or internal details.
        output.put(("error", type(exc).__name__, "O motor não conseguiu determinar um resultado exato para esta entrada."))


def _verify_job(kind, payload, output):
    try:
        if kind == "equivalence":
            left, right = parse_expression(payload["left"]), parse_expression(payload["right"])
            answer = sp.simplify(left - right) == 0
            output.put(("ok", [bool(answer)]))
        else:
            parsed = [parse_expression(item) for item in payload["steps"]]
            output.put(("ok", [sp.simplify(a-b) == 0 for a,b in zip(parsed, parsed[1:])]))
    except Exception as exc:
        output.put(("error", type(exc).__name__))


def calculate(operation, payload):
    if operation not in SOLVERS:
        raise KeyError(operation)
    # Parent-side syntax/size validation prevents malformed structures entering worker.
    parse_expression(payload.expression)
    ctx = mp.get_context("spawn")
    output = ctx.Queue(maxsize=1)
    process = ctx.Process(target=_compute, args=(operation, payload, output), daemon=True)
    process.start()
    process.join(get_settings().timeout_seconds)
    if process.is_alive():
        process.terminate()
        process.join(0.2)
        raise CalculationTimeout()
    try:
        result = output.get(timeout=0.1)
    except Empty:
        return {"status":"unknown", "operation":operation, "warnings":["O cálculo terminou sem resultado simbólico."], "meta":{}}
    if result[0] == "unknown":
        return {"status":"unknown", "operation":operation, "warnings":[result[2]], "meta":{"reason":result[1]}}
    if result[0] == "error":
        return {"status":"unknown", "operation":operation, "warnings":[result[2]], "meta":{"reason":result[1]}}
    _, exact, latex, approx = result
    return {"status":"exact", "operation":operation, "result_latex":latex, "sympy_expr":exact,
            "approx_value":approx, "steps":[], "warnings":["Resultado simbólico calculado; passos de resolução não foram gerados nem verificados."], "meta":{}}


def verify(kind, payload):
    values = [payload["left"], payload["right"]] if kind == "equivalence" else payload["steps"]
    for value in values:
        parse_expression(value)
    ctx = mp.get_context("spawn")
    output = ctx.Queue(maxsize=1)
    process = ctx.Process(target=_verify_job, args=(kind, payload, output), daemon=True)
    process.start()
    process.join(get_settings().timeout_seconds)
    if process.is_alive():
        process.terminate()
        process.join(0.2)
        raise CalculationTimeout()
    try:
        result = output.get(timeout=0.1)
    except Empty:
        return None
    if result[0] == "error":
        return None
    return result[1]
