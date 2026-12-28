"""Conservative real-domain-aware symbolic equivalence checks."""

from __future__ import annotations

import ast
from dataclasses import dataclass

import sympy as sp

from app.errors import InvalidExpression
from app.safe_parser import ALLOWED_SYMBOLS, CONSTANT_NAMES, FUNCTIONS, _build, validate_expression_structure


@dataclass(frozen=True)
class ParsedWithDomain:
    expression: sp.Expr
    variables: tuple[sp.Symbol, ...]
    constraints: tuple[sp.logic.boolalg.Boolean, ...]
    domain: sp.Set | None


def _source_constraints(tree: ast.Expression, source: str) -> list[sp.logic.boolalg.Boolean]:
    constraints: list[sp.logic.boolalg.Boolean] = []

    def visit(node: ast.AST) -> None:
        if isinstance(node, ast.BinOp):
            if isinstance(node.op, ast.Div):
                denominator = _build(node.right, source)
                constraints.append(sp.Ne(denominator, 0))
            if isinstance(node.op, ast.Pow):
                exponent = _build(node.right, source)
                base = _build(node.left, source)
                if exponent.is_Rational:
                    if exponent.q % 2 == 0 and exponent.is_positive:
                        constraints.append(sp.Ge(base, 0))
                    elif exponent.q % 2 == 0 and exponent.is_negative:
                        constraints.append(sp.Gt(base, 0))
                    if exponent.is_negative:
                        if exponent.q % 2 == 1:
                            constraints.append(sp.Ne(base, 0))
            visit(node.left)
            visit(node.right)
        elif isinstance(node, ast.UnaryOp):
            visit(node.operand)
        elif isinstance(node, ast.Call):
            args = [_build(arg, source) for arg in node.args]
            name = node.func.id
            arg = args[0]
            if name == "sqrt":
                constraints.append(sp.Ge(arg, 0))
            elif name == "log":
                constraints.append(sp.Gt(arg, 0))
                if len(args) == 2:
                    constraints.extend((sp.Gt(args[1], 0), sp.Ne(args[1], 1)))
            elif name in {"asin", "acos"}:
                constraints.extend((sp.Ge(arg, -1), sp.Le(arg, 1)))
            elif name == "tan":
                constraints.append(sp.Ne(sp.cos(arg), 0))
            for child in node.args:
                visit(child)

    visit(tree.body)
    return constraints


def _real_domain(constraints: list[sp.logic.boolalg.Boolean], variables: tuple[sp.Symbol, ...]) -> sp.Set | None:
    if not constraints:
        return sp.S.Reals
    if len(variables) != 1:
        return None
    variable = variables[0]
    try:
        result: sp.Set = sp.S.Reals
        for condition in constraints:
            if condition is sp.true:
                continue
            if condition is sp.false:
                return sp.S.EmptySet
            result = sp.Intersection(result, sp.solve_univariate_inequality(condition, variable, relational=False, domain=sp.S.Reals))
        return result
    except (NotImplementedError, ValueError, TypeError, RecursionError):
        return None


def parse_with_domain(source: str) -> ParsedWithDomain:
    tree = validate_expression_structure(source, allow_vector=False)
    expression = _build(tree, source)
    if not isinstance(expression, sp.Expr):
        raise InvalidExpression("A verificação exige expressões escalares.")
    constraints = _source_constraints(tree, source)

    names = {
        node.id for node in ast.walk(tree)
        if isinstance(node, ast.Name) and node.id in ALLOWED_SYMBOLS and node.id not in FUNCTIONS and node.id not in CONSTANT_NAMES
    }
    variables = tuple(sp.Symbol(name, real=True) for name in sorted(names))
    if sp.I in expression.atoms(sp.Number):
        return ParsedWithDomain(expression, variables, tuple(constraints), None)
    return ParsedWithDomain(expression, variables, tuple(constraints), _real_domain(constraints, variables))


def _domains_equal(left: ParsedWithDomain, right: ParsedWithDomain) -> bool | None:
    if left.constraints == right.constraints:
        return True
    variables = tuple(sorted(set(left.variables + right.variables), key=str))
    if not left.constraints and not right.constraints:
        return True
    if len(variables) != 1:
        return None
    try:
        left_domain = _real_domain(list(left.constraints), variables)
        right_domain = _real_domain(list(right.constraints), variables)
        if left_domain is None or right_domain is None:
            return None
        difference = left_domain.symmetric_difference(right_domain)
        empty = difference.is_empty
        return empty if isinstance(empty, bool) else None
    except (AttributeError, NotImplementedError, TypeError, ValueError):
        return None


def check_equivalence(left_source: str, right_source: str) -> tuple[bool | None, dict[str, object]]:
    left = parse_with_domain(left_source)
    right = parse_with_domain(right_source)
    if left.expression.has(sp.I) or right.expression.has(sp.I):
        return None, {"domain_policy": "natural_real_domain", "domains_equal": None, "reason": "complex_domain_unsupported"}
    if left.expression == right.expression and left.constraints == right.constraints:
        return True, {"domain_policy": "natural_real_domain", "domains_equal": True}
    domains_equal = _domains_equal(left, right)
    if domains_equal is False:
        return False, {"domain_policy": "natural_real_domain", "domains_equal": False}
    if domains_equal is None:
        return None, {"domain_policy": "natural_real_domain", "domains_equal": None, "reason": "domain_inconclusive"}
    try:
        difference = sp.simplify(sp.trigsimp(left.expression - right.expression))
        equal = True if difference == 0 else False if difference.is_number and difference.is_zero is False else None
    except (NotImplementedError, ValueError, TypeError, RecursionError):
        difference = None
        equal = None
    if equal is None and difference is not None:
        variables = tuple(sorted(set(left.variables + right.variables), key=str))
        if len(variables) == 1:
            try:
                nonzero_domain = sp.solve_univariate_inequality(sp.Ne(difference, 0), variables[0], relational=False, domain=sp.S.Reals)
                is_empty = nonzero_domain.is_empty
                if is_empty is False:
                    equal = False
                elif is_empty is True:
                    equal = True
            except (NotImplementedError, ValueError, TypeError, RecursionError):
                common_domain = _real_domain(list(left.constraints), variables)
                if common_domain is not None:
                    for witness in (sp.Integer(-1), sp.Integer(0), sp.Integer(1), sp.Integer(2)):
                        if common_domain.contains(witness) not in (True, sp.true):
                            continue
                        witness_difference = sp.simplify(difference.subs(variables[0], witness))
                        if witness_difference.is_finite is True and witness_difference.is_zero is False:
                            # One exact in-domain counterexample proves non-equivalence; samples never prove equality.
                            equal = False
                            break
    value = bool(equal) if equal is True or equal is False else None
    return value, {"domain_policy": "natural_real_domain", "domains_equal": True}
