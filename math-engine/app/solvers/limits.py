import sympy as sp
from sympy.calculus.accumulationbounds import AccumulationBounds

from app.errors import InvalidExpression
from app.results import SolverResult
from app.safe_parser import parse_expression


def _point_value(source: str | None, variable: str) -> sp.Expr:
    if source in {"oo", "+oo", "infinity", "+infinity"}:
        return sp.oo
    if source in {"-oo", "-infinity"}:
        return -sp.oo
    value = parse_expression(source or "0", allow_vector=False)
    if sp.Symbol(variable, real=True) in value.free_symbols:
        raise InvalidExpression("O ponto do limite deve ser independente da variável limite.")
    if value.is_real is False or value.is_finite is False:
        raise InvalidExpression("O ponto do limite deve ser real e finito, salvo ±oo.")
    return value


def _classify_side(value: sp.Expr) -> tuple[str, dict]:
    if isinstance(value, AccumulationBounds):
        lower, upper = value.args
        if lower == upper:
            return "exact", {"accumulation_bounds": sp.latex(value)}
        return "does_not_exist", {"accumulation_bounds": sp.latex(value)}
    if value.has(sp.Limit) or value in (sp.nan, sp.zoo):
        return "unknown", {}
    if value in (sp.oo, -sp.oo):
        return "exact", {"limit_kind": "infinite", "direction": "+" if value == sp.oo else "-"}
    if value.is_finite is True:
        return "exact", {"limit_kind": "finite"}
    return "unknown", {}


def solve_limit(data):
    expr = parse_expression(data.expression, allow_vector=False)
    x = sp.Symbol(data.variable, real=True)
    point = _point_value(data.point, data.variable)
    if point in (sp.oo, -sp.oo):
        direction = "-" if point == sp.oo else "+"
        try:
            value = sp.limit(expr, x, point, dir=direction)
        except (NotImplementedError, ValueError, TypeError, RecursionError):
            return SolverResult(None, "unknown", {"point": str(point), "variable": data.variable, "reason": "symbolic_limit_unresolved"})
        status, meta = _classify_side(value)
        return SolverResult(value if status == "exact" else None, status, {**meta, "point": str(point), "variable": data.variable})

    if data.direction == "+-":
        try:
            right = sp.limit(expr, x, point, dir="+")
            left = sp.limit(expr, x, point, dir="-")
        except (NotImplementedError, ValueError, TypeError, RecursionError):
            return SolverResult(None, "unknown", {"point": sp.srepr(point), "variable": data.variable, "reason": "symbolic_limit_unresolved"})
        right_status, right_meta = _classify_side(right)
        left_status, left_meta = _classify_side(left)
        meta = {"point": sp.srepr(point), "variable": data.variable, "direction": "+-"}
        if right_status == "does_not_exist" or left_status == "does_not_exist":
            meta["accumulation_bounds"] = right_meta.get("accumulation_bounds") or left_meta.get("accumulation_bounds")
            return SolverResult(None, "does_not_exist", meta, ["O limite bilateral não existe: há mais de um valor de acumulação."])
        if right_status == "unknown" or left_status == "unknown":
            return SolverResult(None, "unknown", {**meta, "reason": "one_sided_limit_unresolved"})
        if right != left:
            return SolverResult(None, "does_not_exist", {**meta, "right_limit": sp.latex(right), "left_limit": sp.latex(left)})
        status, side_meta = _classify_side(right)
        return SolverResult(right if status == "exact" else None, status, {**meta, **side_meta})

    try:
        value = sp.limit(expr, x, point, dir=data.direction)
    except (NotImplementedError, ValueError, TypeError, RecursionError):
        return SolverResult(None, "unknown", {"point": sp.srepr(point), "variable": data.variable, "direction": data.direction, "reason": "symbolic_limit_unresolved"})
    status, meta = _classify_side(value)
    return SolverResult(value if status == "exact" else None, status, {**meta, "point": sp.srepr(point), "variable": data.variable, "direction": data.direction})
