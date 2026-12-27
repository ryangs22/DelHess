"""Small arithmetic grammar converted from Python AST; never evaluates input code."""
import ast
import string
import sympy as sp
from app.config import get_settings
from app.errors import InvalidExpression

SYMBOLS = {name: sp.Symbol(name, real=True) for name in (*string.ascii_lowercase, "theta", "phi")}
CONSTANTS = {"pi": sp.pi, "E": sp.E, "I": sp.I, "oo": sp.oo}
FUNCTIONS = {
    "sin": sp.sin, "cos": sp.cos, "tan": sp.tan,
    "asin": sp.asin, "acos": sp.acos, "atan": sp.atan,
    "sinh": sp.sinh, "cosh": sp.cosh, "tanh": sp.tanh,
    "exp": sp.exp, "log": sp.log, "sqrt": sp.sqrt,
    "Abs": sp.Abs,
}
BINOPS = {ast.Add: lambda a,b: a+b, ast.Sub: lambda a,b: a-b,
          ast.Mult: lambda a,b: a*b, ast.Div: lambda a,b: a/b,
          ast.Pow: lambda a,b: a**b}


def parse_expression(source: str) -> sp.Expr:
    settings = get_settings()
    if len(source) > settings.max_expr_length:
        raise InvalidExpression("A expressão excede o tamanho máximo permitido.")
    try:
        tree = ast.parse(source, mode="eval")
    except (SyntaxError, ValueError, RecursionError):
        raise InvalidExpression("Expressão inválida. Use a sintaxe matemática ASCII permitida.") from None
    nodes = list(ast.walk(tree))
    if len(nodes) > settings.max_ast_nodes:
        raise InvalidExpression("A expressão excede a complexidade máxima permitida.")

    def visit(node):
        if isinstance(node, ast.Expression): return visit(node.body)
        if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)) and not isinstance(node.value, bool):
            return sp.Integer(node.value) if isinstance(node.value, int) else sp.Rational(str(node.value))
        if isinstance(node, ast.Name):
            if node.id in SYMBOLS: return SYMBOLS[node.id]
            if node.id in CONSTANTS: return CONSTANTS[node.id]
            raise InvalidExpression(f"Símbolo não permitido: {node.id}.")
        if isinstance(node, (ast.Tuple, ast.List)) and 1 <= len(node.elts) <= 3:
            return sp.Tuple(*(visit(item) for item in node.elts))
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
            value = visit(node.operand)
            return value if isinstance(node.op, ast.UAdd) else -value
        if isinstance(node, ast.BinOp) and type(node.op) in BINOPS:
            left, right = visit(node.left), visit(node.right)
            if isinstance(node.op, ast.Pow) and right.is_Integer and abs(int(right)) > settings.max_exponent:
                raise InvalidExpression("Expoente acima do limite permitido.")
            return BINOPS[type(node.op)](left, right)
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in FUNCTIONS and not node.keywords and 1 <= len(node.args) <= 2:
            return FUNCTIONS[node.func.id](*(visit(arg) for arg in node.args))
        raise InvalidExpression("A expressão contém uma operação não permitida.")

    try:
        result = visit(tree)
        if result.count_ops() > settings.max_ast_nodes:
            raise InvalidExpression("A expressão excede a complexidade máxima permitida.")
        return result
    except (TypeError, ValueError, OverflowError, RecursionError):
        raise InvalidExpression("Não foi possível interpretar a expressão.") from None
