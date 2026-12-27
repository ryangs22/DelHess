import sympy as sp
from app.safe_parser import parse_expression


def solve_vector(data):
    expr = parse_expression(data.expression)
    variables = [sp.Symbol(name, real=True) for name in ("x", "y", "z")]
    op = data.operation
    if op == "gradient":
        return sp.Tuple(*(sp.diff(expr, v) for v in variables))
    if op == "hessian":
        return sp.hessian(expr, variables)
    if op == "divergence":
        if not isinstance(expr, sp.Tuple) or len(expr) != 3:
            raise ValueError("divergence exige um vetor (f1,f2,f3).")
        return sum(sp.diff(expr[i], variables[i]) for i in range(3))
    if op == "curl":
        if not isinstance(expr, sp.Tuple) or len(expr) != 3:
            raise ValueError("curl exige um vetor (f1,f2,f3).")
        f, g, h = expr
        x, y, z = variables
        return sp.Tuple(sp.diff(h,y)-sp.diff(g,z), sp.diff(f,z)-sp.diff(h,x), sp.diff(g,x)-sp.diff(f,y))
    raise ValueError("Operação vetorial não suportada.")
