"""Structural validation and explicit AST-to-SymPy construction.

`validate_expression_structure` is deliberately SymPy-free and is safe to run in
the API process. `parse_expression` must only be called inside an isolated worker.
"""

from __future__ import annotations

import ast
import math
import string
from fractions import Fraction
from typing import Any

import sympy as sp

from app.config import get_settings
from app.errors import InvalidExpression

ALLOWED_SYMBOLS = frozenset((*string.ascii_lowercase, "theta", "phi"))
CONSTANT_NAMES = frozenset(("pi", "E", "I", "oo"))
FUNCTIONS = {
    "sin": (sp.sin, 1), "cos": (sp.cos, 1), "tan": (sp.tan, 1),
    "asin": (sp.asin, 1), "acos": (sp.acos, 1), "atan": (sp.atan, 1),
    "sinh": (sp.sinh, 1), "cosh": (sp.cosh, 1), "tanh": (sp.tanh, 1),
    "exp": (sp.exp, 1), "log": (sp.log, (1, 2)), "sqrt": (sp.sqrt, 1),
    "Abs": (sp.Abs, 1),
}
BINOPS = {
    ast.Add: lambda a, b: a + b,
    ast.Sub: lambda a, b: a - b,
    ast.Mult: lambda a, b: a * b,
    ast.Div: lambda a, b: a / b,
    ast.Pow: lambda a, b: a**b,
}


def _invalid(message: str = "Expressão inválida. Use a sintaxe matemática ASCII permitida.") -> InvalidExpression:
    return InvalidExpression(message)


def _numeric_literal(node: ast.AST) -> Fraction | int | None:
    sign = 1
    current = node
    if isinstance(current, ast.UnaryOp) and isinstance(current.op, ast.USub):
        sign = -1
        current = current.operand
    elif isinstance(current, ast.UnaryOp) and isinstance(current.op, ast.UAdd):
        current = current.operand
    if not isinstance(current, ast.Constant) or isinstance(current.value, bool):
        return None
    if isinstance(current.value, int):
        return sign * current.value
    if isinstance(current.value, float) and math.isfinite(current.value):
        return sign * Fraction(str(current.value))
    return None


def validate_expression_structure(source: str, *, allow_vector: bool = True) -> ast.Expression:
    settings = get_settings()
    if not isinstance(source, str) or not source.strip() or len(source) > settings.max_expr_length:
        raise _invalid("A expressão está vazia ou excede o tamanho máximo permitido.")
    try:
        tree = ast.parse(source, mode="eval")
    except (SyntaxError, ValueError, RecursionError, MemoryError):
        raise _invalid() from None

    nodes = list(ast.walk(tree))
    if len(nodes) > settings.max_ast_nodes:
        raise _invalid("A expressão excede a quantidade máxima de elementos.")
    max_depth = 0
    stack: list[tuple[ast.AST, int]] = [(tree, 0)]
    while stack:
        node, depth = stack.pop()
        max_depth = max(max_depth, depth)
        if depth > 32:
            raise _invalid("A expressão excede a profundidade máxima permitida.")
        stack.extend((child, depth + 1) for child in ast.iter_child_nodes(node))
    if max_depth > 32:
        raise _invalid("A expressão excede a profundidade máxima permitida.")

    if isinstance(tree.body, (ast.Tuple, ast.List)):
        if not allow_vector or not 2 <= len(tree.body.elts) <= 3:
            raise _invalid("A expressão vetorial deve conter dois ou três componentes.")
        if any(isinstance(item, (ast.Tuple, ast.List)) for item in tree.body.elts):
            raise _invalid("Vetores aninhados não são permitidos.")

    for node in nodes:
        if isinstance(node, ast.Name):
            if node.id not in ALLOWED_SYMBOLS and node.id not in CONSTANT_NAMES and node.id not in FUNCTIONS:
                raise _invalid(f"Símbolo ou função não permitido: {node.id}.")
        elif isinstance(node, ast.Constant):
            if isinstance(node.value, bool) or not isinstance(node.value, (int, float)):
                raise _invalid("Somente números reais finitos são permitidos.")
            if isinstance(node.value, float) and not math.isfinite(node.value):
                raise _invalid("Números não finitos não são permitidos como literais.")
            raw = ast.get_source_segment(source, node) or ""
            if len(raw.replace("_", "")) > 100:
                raise _invalid("Um literal numérico excede o tamanho máximo permitido.")
        elif isinstance(node, ast.Call):
            if not isinstance(node.func, ast.Name) or node.func.id not in FUNCTIONS or node.keywords:
                raise _invalid("A chamada contém uma função ou argumento não permitido.")
            _, arity = FUNCTIONS[node.func.id]
            allowed_counts = (arity,) if isinstance(arity, int) else arity
            if len(node.args) not in allowed_counts:
                raise _invalid(f"Quantidade de argumentos inválida para {node.func.id}.")
        elif isinstance(node, ast.BinOp):
            if type(node.op) not in BINOPS:
                raise _invalid("Operação binária não permitida.")
            if isinstance(node.op, ast.Pow):
                exponent = _numeric_literal(node.right)
                if exponent is not None and abs(exponent) > settings.max_exponent:
                    raise _invalid("Expoente acima do limite permitido.")
        elif isinstance(node, ast.UnaryOp):
            if not isinstance(node.op, (ast.UAdd, ast.USub)):
                raise _invalid("Operação unária não permitida.")
        elif isinstance(node, (ast.Expression, ast.Load, ast.Tuple, ast.List, ast.Add, ast.Sub, ast.Mult, ast.Div, ast.Pow, ast.UAdd, ast.USub)):
            continue
        else:
            raise _invalid("A expressão contém uma construção não permitida.")

    return tree


def _build(tree: ast.AST, source: str) -> Any:
    if isinstance(tree, ast.Expression):
        return _build(tree.body, source)
    if isinstance(tree, ast.Constant):
        raw = ast.get_source_segment(source, tree) or str(tree.value)
        if isinstance(tree.value, int):
            return sp.Integer(raw.replace("_", ""))
        rational = Fraction(raw.replace("_", ""))
        return sp.Rational(rational.numerator, rational.denominator)
    if isinstance(tree, ast.Name):
        if tree.id in ALLOWED_SYMBOLS:
            return sp.Symbol(tree.id, real=True)
        if tree.id in CONSTANT_NAMES:
            return {"pi": sp.pi, "E": sp.E, "I": sp.I, "oo": sp.oo}[tree.id]
        raise _invalid(f"Símbolo não permitido: {tree.id}.")
    if isinstance(tree, (ast.Tuple, ast.List)):
        return sp.Tuple(*(_build(item, source) for item in tree.elts))
    if isinstance(tree, ast.UnaryOp):
        value = _build(tree.operand, source)
        return value if isinstance(tree.op, ast.UAdd) else -value
    if isinstance(tree, ast.BinOp):
        left, right = _build(tree.left, source), _build(tree.right, source)
        result = BINOPS[type(tree.op)](left, right)
        if result.count_ops() > get_settings().max_ast_nodes * 4:
            raise _invalid("A expressão simbólica excede o limite de operações.")
        return result
    if isinstance(tree, ast.Call):
        function = FUNCTIONS[tree.func.id][0]
        args = [_build(arg, source) for arg in tree.args]
        result = function(*args)
        if result.count_ops() > get_settings().max_ast_nodes * 4:
            raise _invalid("A expressão simbólica excede o limite de operações.")
        return result
    raise _invalid()


def parse_expression(source: str, *, allow_vector: bool = True) -> sp.Expr | sp.Tuple:
    """Build a SymPy expression. Call only inside the isolated worker process."""
    tree = validate_expression_structure(source, allow_vector=allow_vector)
    try:
        result = _build(tree, source)
    except InvalidExpression:
        raise
    except (TypeError, ValueError, OverflowError, RecursionError, MemoryError):
        raise _invalid("Não foi possível construir a expressão matemática.") from None
    if not isinstance(result, sp.Tuple) and result.count_ops() > get_settings().max_ast_nodes * 4:
        raise _invalid("A expressão excede a complexidade máxima permitida.")
    return result
