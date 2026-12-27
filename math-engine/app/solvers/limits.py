import sympy as sp
from app.safe_parser import parse_expression


def solve_limit(data):
    expr = parse_expression(data.expression)
    x = sp.Symbol(data.variable, real=True)
    point = sp.oo if data.point in ("oo", "+oo", "infinity") else -sp.oo if data.point in ("-oo", "-infinity") else parse_expression(data.point or "0")
    if point in (sp.oo, -sp.oo):
        return sp.limit(expr, x, point, dir="-")
    if data.direction == "+-":
        right = sp.limit(expr, x, point, dir="+")
        left = sp.limit(expr, x, point, dir="-")
        return right if right == left else sp.Limit(expr, x, point)
    return sp.limit(expr, x, point, dir=data.direction)
