import sympy as sp

from app.results import SolverResult
from app.safe_parser import parse_expression


def solve_series(data):
    expr = parse_expression(data.expression, allow_vector=False)
    variable = sp.Symbol(data.variable, real=True)
    point = parse_expression(data.point or "0", allow_vector=False)
    if variable in point.free_symbols:
        return SolverResult(None, "unknown", {"expansion_kind": "unresolved", "reason": "center_depends_on_variable"})
    if point.is_real is False or point.is_finite is False:
        return SolverResult(None, "unknown", {"expansion_kind": "unresolved", "reason": "center_must_be_real_and_finite"})
    try:
        expanded = sp.series(expr, variable, point, data.n + 1)
    except (NotImplementedError, ValueError, TypeError, RecursionError):
        return SolverResult(None, "unknown", {"expansion_kind": "unresolved", "reason": "series_not_available"})

    polynomial = expanded.removeO() if expanded.has(sp.Order) else expanded
    order_term = expanded.getO() if expanded.has(sp.Order) else None
    try:
        sp.Poly(polynomial, variable)
    except (sp.PolynomialError, TypeError, ValueError):
        return SolverResult(
            None,
            "unknown",
            {
                "expansion_kind": "non_taylor_or_singular",
                "point": sp.srepr(point),
                "degree_requested": data.n,
                "variable": data.variable,
                "diagnostic_latex": sp.latex(expanded),
            },
            ["A expansão no ponto não é um polinômio de Taylor regular."] ,
        )

    exact = order_term is None and sp.simplify(expr - polynomial) == 0
    meta = {
        "point": sp.srepr(point),
        "degree_requested": data.n,
        "variable": data.variable,
        "expansion_kind": "exact" if exact else "truncated",
        "equals_original_function": bool(exact),
        "remainder_latex": sp.latex(order_term) if order_term is not None else None,
    }
    return SolverResult(polynomial, meta=meta, display_latex=sp.latex(expanded))
