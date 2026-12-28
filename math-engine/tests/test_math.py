import sympy as sp
import pytest

from app.errors import InvalidExpression
from app.results import SolverResult
from app.runner import _serialize_solver_result
from app.safe_parser import parse_expression, validate_expression_structure
from app.schemas import CalcRequest
from app.solvers.derivatives import solve_diff
from app.solvers.integrals import solve_integrate
from app.solvers.limits import solve_limit
from app.solvers.series import solve_series
from app.solvers.vector_calc import solve_vector
from app.verification import check_equivalence


def test_derivative_orders_and_exact_decimal_parsing():
    assert solve_diff(CalcRequest(expression="x**3", order=2)) == 6 * sp.Symbol("x", real=True)
    assert solve_diff(CalcRequest(expression="sin(x**2)", order=1)) == 2 * sp.Symbol("x", real=True) * sp.cos(sp.Symbol("x", real=True) ** 2)
    assert solve_diff(CalcRequest(expression="x*y", variable="x", order=1)) == sp.Symbol("y", real=True)
    assert parse_expression("0.1") == sp.Rational(1, 10)


@pytest.mark.parametrize(
    ("expression", "direction", "status", "value"),
    [
        ("sin(x)/x", "+-", "exact", 1),
        ("1/x", "+", "exact", sp.oo),
        ("1/x", "-", "exact", -sp.oo),
        ("1/x", "+-", "does_not_exist", None),
        ("sin(1/x)", "+-", "does_not_exist", None),
    ],
)
def test_limit_classification(expression, direction, status, value):
    result = solve_limit(CalcRequest(expression=expression, point="0", direction=direction))
    assert result.status == status
    if value is not None:
        assert result.value == value


def test_unresolved_limit_is_unknown(monkeypatch):
    import app.solvers.limits as limits

    monkeypatch.setattr(limits.sp, "limit", lambda *args, **kwargs: sp.Limit(args[0], args[1], args[2]))
    result = solve_limit(CalcRequest(expression="x", point="0"))
    assert result.status == "unknown"


def test_limit_at_negative_infinity_uses_approach_from_right():
    assert solve_limit(CalcRequest(expression="1/x", point="-oo")).value == 0


def test_limit_point_may_depend_on_another_real_parameter():
    result = solve_limit(CalcRequest(expression="x-y", variable="x", point="y"))
    assert result.status == "exact" and result.value == 0


@pytest.mark.parametrize(
    ("expression", "a", "b", "expected"),
    [
        ("x**2", None, None, sp.Symbol("x", real=True) ** 3 / 3),
        ("x*exp(x)", None, None, (sp.Symbol("x", real=True) - 1) * sp.exp(sp.Symbol("x", real=True))),
        ("exp(-x**2)", None, None, sp.sqrt(sp.pi) * sp.erf(sp.Symbol("x", real=True)) / 2),
        ("x**2", "0", "2", sp.Rational(8, 3)),
        ("exp(-x)", "0", "oo", 1),
    ],
)
def test_integral_results(expression, a, b, expected):
    result = solve_integrate(CalcRequest(expression=expression, point_a=a, point_b=b))
    assert result.status == "exact"
    assert sp.simplify(result.value - expected) == 0
    assert (result.display_suffix == " + C") is (a is None)


@pytest.mark.parametrize(("a", "b"), [("1", "oo"), ("-1", "1")])
def test_improper_integrals_are_divergent_not_principal_values(a, b):
    result = solve_integrate(CalcRequest(expression="1/x", point_a=a, point_b=b))
    assert result.status == "divergent"
    assert result.display_suffix == ""


def test_double_and_triple_integrals_preserve_bounds_order_contract():
    double = solve_integrate(CalcRequest(expression="x+y", bounds=[("x", "0", "1"), ("y", "0", "1")]))
    triple = solve_integrate(CalcRequest(expression="1", bounds=[("x", "0", "1"), ("y", "0", "1"), ("z", "0", "1")]))
    assert double.value == 1 and double.meta["bounds_order"] == "inner_to_outer"
    assert triple.value == 1 and triple.meta["dimensions"] == 3


@pytest.mark.parametrize(
    ("expression", "point", "degree", "expected", "kind"),
    [
        ("exp(x)", "0", 5, 1 + sp.Symbol("x", real=True) + sp.Symbol("x", real=True) ** 2 / 2 + sp.Symbol("x", real=True) ** 3 / 6 + sp.Symbol("x", real=True) ** 4 / 24 + sp.Symbol("x", real=True) ** 5 / 120, "truncated"),
        ("sin(x)", "0", 3, sp.Symbol("x", real=True) - sp.Symbol("x", real=True) ** 3 / 6, "truncated"),
        ("exp(x)", "1", 2, sp.E * (1 + (sp.Symbol("x", real=True) - 1) + (sp.Symbol("x", real=True) - 1) ** 2 / 2), "truncated"),
        ("x**2+1", "0", 5, sp.Symbol("x", real=True) ** 2 + 1, "exact"),
        ("x", "0", 0, 0, "truncated"),
    ],
)
def test_taylor_degree_and_remainder_contract(expression, point, degree, expected, kind):
    result = solve_series(CalcRequest(expression=expression, point=point, n=degree))
    assert result.status == "exact"
    assert sp.simplify(result.value - expected) == 0
    assert result.meta["degree_requested"] == degree
    assert result.meta["expansion_kind"] == kind
    assert result.meta["remainder_latex"] is None if kind == "exact" else result.meta["remainder_latex"] is not None


def test_singular_series_is_not_reported_as_regular_taylor():
    result = solve_series(CalcRequest(expression="1/x", point="0", n=4))
    assert result.status == "unknown"
    assert result.meta["expansion_kind"] == "non_taylor_or_singular"


def test_gradient_hessian_divergence_and_curl_dimensions():
    x, y, z = (sp.Symbol(name, real=True) for name in "xyz")
    assert solve_vector(CalcRequest(expression="x**2+y**2", operation="gradient", variables=["x", "y"])).value == sp.Tuple(2 * x, 2 * y)
    assert solve_vector(CalcRequest(expression="x**2+y**2", operation="gradient", variables=["y", "x"])).value == sp.Tuple(2 * y, 2 * x)
    assert solve_vector(CalcRequest(expression="x**2+y**2", operation="gradient", variables=["x", "y", "z"])).value == sp.Tuple(2 * x, 2 * y, 0)
    assert solve_vector(CalcRequest(expression="x**2+y**2+z**2", operation="gradient", variables=["x", "y", "z"])).value == sp.Tuple(2 * x, 2 * y, 2 * z)
    hessian = solve_vector(CalcRequest(expression="x**3+x*y+y**2", operation="hessian", variables=["x", "y"])).value
    assert hessian == sp.Matrix([[6 * x, 1], [1, 2]])
    assert solve_vector(CalcRequest(expression="(x,y)", operation="divergence")).value == 2
    assert solve_vector(CalcRequest(expression="(x,y,z)", operation="divergence", variables=["x", "y", "z"])).value == 3
    curl = solve_vector(CalcRequest(expression="(y,z,x)", operation="curl", variables=["x", "y", "z"])).value
    assert curl == sp.Tuple(-1, -1, -1)
    with pytest.raises(InvalidExpression):
        solve_vector(CalcRequest(expression="(x,y)", operation="curl", variables=["x", "y"]))


def test_matrix_vector_scalar_serialization_and_nonreal_approximation():
    matrix = _serialize_solver_result("vector", SolverResult(sp.Matrix([[1, 2], [3, 4]])))
    vector = _serialize_solver_result("vector", SolverResult(sp.Tuple(1, 2)))
    scalar = _serialize_solver_result("diff", SolverResult(sp.Rational(1, 3)))
    complex_scalar = _serialize_solver_result("diff", SolverResult(sp.I))
    assert matrix["status"] == "exact" and matrix["result_type"] == "matrix" and matrix["shape"] == [2, 2]
    assert vector["result_type"] == "vector" and vector["shape"] == [2]
    assert scalar["approx_value"] == pytest.approx(1 / 3)
    assert complex_scalar["approx_value"] is None


@pytest.mark.parametrize(
    ("left", "right", "expected"),
    [
        ("(x+1)**2", "x**2+2*x+1", True),
        ("x**2+1", "x**2-1", False),
        ("sin(x)**2+cos(x)**2", "1", True),
        ("sqrt(x**2)", "x", False),
        ("sqrt(x**2)", "Abs(x)", True),
        ("(x**2-1)/(x-1)", "x+1", False),
        ("x/x", "1", False),
        ("log(x**2)", "2*log(x)", False),
    ],
)
def test_real_domain_equivalence(left, right, expected):
    answer, meta = check_equivalence(left, right)
    assert answer is expected
    assert meta["domain_policy"] == "natural_real_domain"


def test_multivariable_domain_verification_can_remain_inconclusive():
    answer, meta = check_equivalence("sqrt(x+y)", "sqrt(x-y)")
    assert answer is None
    assert meta["reason"] == "domain_inconclusive"


def test_parser_rejects_code_complexity_bad_arity_and_nonfinite_literals():
    for source in ("__import__('os')", "sin(x,y)", "log(x,2,3)", "1e999", "x**21", "x.__class__"):
        with pytest.raises(InvalidExpression):
            validate_expression_structure(source)
    deeply_nested = "sin(" * 40 + "x" + ")" * 40
    with pytest.raises(InvalidExpression):
        validate_expression_structure(deeply_nested)
