import sympy as sp
from app.safe_parser import parse_expression


def solve_diff(data):
    return sp.diff(parse_expression(data.expression), sp.Symbol(data.variable, real=True), data.order)
