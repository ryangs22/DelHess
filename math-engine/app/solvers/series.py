import sympy as sp
from app.safe_parser import parse_expression


def solve_series(data):
    expr = parse_expression(data.expression)
    x = sp.Symbol(data.variable, real=True)
    point = parse_expression(data.point or "0")
    return sp.series(expr, x, point, data.n + 1).removeO()
