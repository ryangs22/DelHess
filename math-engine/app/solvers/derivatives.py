import sympy as sp
from app.safe_parser import parse_expression


def solve_diff(data):
    expression = parse_expression(data.expression, allow_vector=False)
    return sp.diff(expression, sp.Symbol(data.variable, real=True), data.order)
