import sympy as sp
from sympy.calculus.accumulationbounds import AccumulationBounds

from app.errors import InvalidExpression
from app.results import SolverResult
from app.safe_parser import parse_expression


def _scalar(source: str) -> sp.Expr:
    value = parse_expression(source, allow_vector=False)
    if not isinstance(value, sp.Expr):
        raise InvalidExpression("O integrando e os limites devem ser escalares.")
    return value


def solve_integrate(data):
    expr = _scalar(data.expression)
    if data.bounds is not None:
        if data.point_a is not None or data.point_b is not None or not 2 <= len(data.bounds) <= 3:
            raise InvalidExpression("Use bounds com dois ou três limites, sem point_a/point_b.")
        names = [bound[0] for bound in data.bounds]
        if len(set(names)) != len(names):
            raise InvalidExpression("Variáveis de integração duplicadas não são permitidas.")
        limits = []
        for index, (name, lower_source, upper_source) in enumerate(data.bounds):
            variable = sp.Symbol(name, real=True)
            outer_names = set(names[index + 1 :])
            lower, upper = _scalar(lower_source), _scalar(upper_source)
            for endpoint in (lower, upper):
                unexpected = {symbol.name for symbol in endpoint.free_symbols} - outer_names
                if unexpected:
                    raise InvalidExpression("Cada limite pode depender somente das variáveis externas posteriores em bounds.")
            limits.append((variable, lower, upper))
        try:
            result = sp.integrate(expr, *limits)
        except (NotImplementedError, ValueError, TypeError, RecursionError):
            return SolverResult(None, "unknown", {"integral_kind": "multiple_defined", "reason": "symbolic_integral_unresolved"})
        if result in (sp.oo, -sp.oo, sp.zoo, sp.nan):
            return SolverResult(None, "divergent", {"integral_kind": "multiple_defined", "dimensions": len(limits)})
        if result.has(sp.Integral, sp.Limit) or isinstance(result, AccumulationBounds):
            return SolverResult(None, "unknown", {"integral_kind": "multiple_defined", "reason": "unresolved"})
        return SolverResult(result, meta={"integral_kind": "multiple_defined", "dimensions": len(limits), "bounds_order": "inner_to_outer"})

    variable = sp.Symbol(data.variable, real=True)
    if data.point_a is None and data.point_b is None:
        try:
            result = sp.integrate(expr, variable)
        except (NotImplementedError, ValueError, TypeError, RecursionError):
            return SolverResult(None, "unknown", {"integral_kind": "indefinite", "reason": "symbolic_integral_unresolved"})
        if result.has(sp.Integral, sp.Limit) or result in (sp.nan, sp.zoo):
            return SolverResult(None, "unknown", {"integral_kind": "indefinite", "reason": "unresolved"})
        return SolverResult(result, meta={"integral_kind": "indefinite", "constant_of_integration": True}, display_suffix=" + C")

    if data.point_a is None or data.point_b is None:
        raise InvalidExpression("Forneça point_a e point_b juntos para uma integral definida.")
    lower, upper = _scalar(data.point_a), _scalar(data.point_b)
    if variable in lower.free_symbols or variable in upper.free_symbols:
        raise InvalidExpression("Os extremos da integral definida devem ser independentes da variável integrada.")
    try:
        result = sp.integrate(expr, (variable, lower, upper))
    except (NotImplementedError, ValueError, TypeError, RecursionError):
        return SolverResult(None, "unknown", {"integral_kind": "defined", "reason": "symbolic_integral_unresolved"})
    if result in (sp.oo, -sp.oo, sp.zoo, sp.nan):
        return SolverResult(None, "divergent", {"integral_kind": "improper_or_divergent", "lower": sp.srepr(lower), "upper": sp.srepr(upper)})
    if isinstance(result, AccumulationBounds) or result.has(sp.Integral, sp.Limit):
        return SolverResult(None, "unknown", {"integral_kind": "defined", "reason": "unresolved"})
    if result.is_finite is False:
        return SolverResult(None, "divergent", {"integral_kind": "improper_or_divergent"})
    return SolverResult(result, meta={"integral_kind": "defined", "lower": sp.srepr(lower), "upper": sp.srepr(upper)})
