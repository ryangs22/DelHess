import os
os.environ["MATH_ENGINE_API_KEY"] = "test-key"

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
HEADERS = {"X-API-Key":"test-key"}


def test_health_is_public():
    assert client.get("/health").json()["status"] == "ok"


def test_api_requires_key():
    assert client.post("/calc/diff", json={"expression":"x"}).status_code == 401


def test_derivative_returns_exact_contract():
    response = client.post("/calc/diff", headers=HEADERS, json={"expression":"x**3", "order":2})
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "exact"
    assert data["result_latex"] == "6 x"
    assert data["steps"] == []


def test_limit_one_sided_and_infinite():
    right = client.post("/calc/limit", headers=HEADERS, json={"expression":"1/x", "point":"0", "direction":"+"}).json()
    infinity = client.post("/calc/limit", headers=HEADERS, json={"expression":"1/x", "point":"oo"}).json()
    assert right["sympy_expr"] == "oo"
    assert infinity["sympy_expr"] == "Integer(0)"


def test_defined_and_indefinite_integrals():
    indefinite = client.post("/calc/integrate", headers=HEADERS, json={"expression":"x", "variable":"x"}).json()
    definite = client.post("/calc/integrate", headers=HEADERS, json={"expression":"x", "point_a":"0", "point_b":"1"}).json()
    assert indefinite["status"] == "exact"
    assert definite["sympy_expr"] == "Rational(1, 2)"


def test_series_and_gradient():
    series = client.post("/calc/series", headers=HEADERS, json={"expression":"sin(x)", "n":3}).json()
    assert series["status"] == "exact"
    gradient = client.post("/calc/vector", headers=HEADERS, json={"expression":"x**2+y**2", "operation":"gradient"}).json()
    assert gradient["status"] == "exact"


def test_rejects_code_and_unknown_operation():
    bad = client.post("/calc/diff", headers=HEADERS, json={"expression":"__import__('os').system('whoami')"})
    unsupported = client.post("/calc/nope", headers=HEADERS, json={"expression":"x"})
    assert bad.status_code == 422
    assert unsupported.status_code == 404


def test_invalid_contract_and_equivalence():
    bad = client.post("/calc/diff", headers=HEADERS, json={"expression":"x", "order":0})
    equivalent = client.post("/verify/equivalence", headers=HEADERS, json={"left":"x+x", "right":"2*x"})
    assert bad.status_code == 422
    assert equivalent.json() == {"status":"exact", "equivalent":True}


def test_undefined_result_is_unknown():
    response = client.post("/calc/limit", headers=HEADERS, json={"expression":"1/x", "point":"0"})
    assert response.json()["status"] == "unknown"


def test_multiple_integral():
    response = client.post("/calc/integrate", headers=HEADERS, json={
        "expression":"x+y", "bounds":[["x","0","1"],["y","0","1"]]
    })
    assert response.json()["status"] == "exact"
    assert response.json()["sympy_expr"] == "Integer(1)"


def test_step_verification_checks_each_transition():
    response = client.post("/verify/steps", headers=HEADERS, json={"steps":["x+x", "2*x", "3*x"]})
    assert response.json()["checked"] == [True, False]
    assert response.json()["status"] == "exact"


def test_parser_accepts_single_letter_variable():
    response = client.post("/calc/diff", headers=HEADERS, json={"expression":"u**2", "variable":"u"})
    assert response.json()["result_latex"] == "2 u"


def test_timeout_returns_unknown(monkeypatch):
    from app.config import get_settings
    monkeypatch.setenv("CALC_TIMEOUT_SECONDS", "0.001")
    get_settings.cache_clear()
    try:
        response = client.post("/calc/diff", headers=HEADERS, json={"expression":"x**2"})
        assert response.json()["status"] == "unknown"
    finally:
        monkeypatch.delenv("CALC_TIMEOUT_SECONDS", raising=False)
        get_settings.cache_clear()
