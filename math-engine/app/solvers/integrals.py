import sympy as sp
from app.safe_parser import parse_expression


def solve_integrate(data):
    expr = parse_expression(data.expression)
    if data.bounds is not None:
        if not data.bounds or any(len(bound) != 3 for bound in data.bounds):
            raise ValueError("Cada limite múltiplo deve conter variável, início e fim.")
        limits = []
        for variable, lower, upper in data.bounds:
            if not variable.isalpha() or len(variable) > 1:
                raise ValueError("Variável de integração inválida.")
            limits.append((sp.Symbol(variable, real=True), parse_expression(lower), parse_expression(upper)))
        return sp.integrate(expr, *limits)
    x = sp.Symbol(data.variable, real=True)
    if data.point_a is None and data.point_b is None:
        return sp.integrate(expr, x)
    if data.point_a is None or data.point_b is None:
        raise ValueError("Forneça point_a e point_b juntos para uma integral definida.")
    return sp.integrate(expr, (x, parse_expression(data.point_a), parse_expression(data.point_b)))
