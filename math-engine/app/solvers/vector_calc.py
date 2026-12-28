import sympy as sp

from app.errors import InvalidExpression
from app.results import SolverResult
from app.safe_parser import parse_expression

DEFAULT_VARIABLES = ("x", "y", "z")


def _variables(data, *, inferred_dimension: int | None = None) -> tuple[sp.Symbol, ...]:
    names = data.variables
    if names is None:
        count = inferred_dimension or 3
        names = list(DEFAULT_VARIABLES[:count])
    if len(names) not in (2, 3) or len(set(names)) != len(names):
        raise InvalidExpression("variables deve conter duas ou três variáveis distintas.")
    return tuple(sp.Symbol(name, real=True) for name in names)


def solve_vector(data):
    op = data.operation
    expression = parse_expression(data.expression, allow_vector=True)
    if op in {"gradient", "hessian"}:
        if isinstance(expression, sp.Tuple):
            raise InvalidExpression(f"{op} exige uma expressão escalar.")
        variables = _variables(data)
        if op == "gradient":
            value = sp.Tuple(*(sp.diff(expression, variable) for variable in variables))
            return SolverResult(value, meta={"operation": op, "dimensions": len(variables), "variables": [str(v) for v in variables]})
        value = sp.hessian(expression, variables)
        return SolverResult(value, meta={"operation": op, "dimensions": len(variables), "variables": [str(v) for v in variables]})

    if op not in {"divergence", "curl"}:
        raise InvalidExpression("Operação vetorial não suportada.")
    if not isinstance(expression, sp.Tuple):
        raise InvalidExpression(f"{op} exige um campo vetorial escrito como (f1,f2,...).")
    dimension = len(expression)
    variables = _variables(data, inferred_dimension=dimension)
    if len(variables) != dimension:
        raise InvalidExpression("A dimensão do campo vetorial deve corresponder à quantidade de variables.")
    if op == "curl" and dimension != 3:
        raise InvalidExpression("curl mantém o contrato tridimensional e exige três componentes.")
    if op == "divergence":
        value = sum(sp.diff(expression[index], variables[index]) for index in range(dimension))
        return SolverResult(value, meta={"operation": op, "dimensions": dimension, "variables": [str(v) for v in variables]})
    f, g, h = expression
    x, y, z = variables
    value = sp.Tuple(sp.diff(h, y) - sp.diff(g, z), sp.diff(f, z) - sp.diff(h, x), sp.diff(g, x) - sp.diff(f, y))
    return SolverResult(value, meta={"operation": op, "dimensions": 3, "variables": [str(v) for v in variables]})
