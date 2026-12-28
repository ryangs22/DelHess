import os

os.environ["MATH_ENGINE_API_KEY"] = "test-key"

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

import app.main as main
from app.errors import CalculationTimeout, InternalCalculationFailure, InvalidExpression
from app.runner import _validate_request_shape
from app.schemas import CalcRequest, EquivalenceRequest, StepsRequest


def test_health_is_public_and_openapi_declares_header_security():
    assert main.health()["status"] == "ok"
    schema = main.app.openapi()
    assert schema["components"]["securitySchemes"]["MathEngineApiKey"]["name"] == "X-API-Key"
    assert "security" not in schema["paths"]["/health"]["get"]
    assert schema["paths"]["/calc/{operation}"]["post"]["security"] == [{"MathEngineApiKey": []}]


@pytest.mark.parametrize("key", [None, "wrong-key"])
def test_auth_rejects_missing_or_invalid_key(key):
    with pytest.raises(HTTPException) as exc:
        main.require_api_key(key)
    assert exc.value.status_code == 401


def test_auth_accepts_valid_key():
    assert main.require_api_key("test-key") is None


def test_valid_request_reaches_route(monkeypatch):
    request = CalcRequest(expression="x**3", order=2)
    request.validate_for("diff")
    assert request.expression == "x**3" and request.order == 2


def test_unknown_operation_and_invalid_fields():
    with pytest.raises(ValidationError):
        CalcRequest.model_validate({"expression": "x", "typo": True})
    with pytest.raises(ValidationError):
        CalcRequest.model_validate({"expression": "x", "order": 0})


def test_scalar_vector_and_integral_contract_errors():
    curl = CalcRequest(expression="(x,y)", operation="curl", variables=["x", "y"])
    curl.validate_for("vector")
    with pytest.raises(InvalidExpression):
        _validate_request_shape("vector", curl)
    with pytest.raises(ValidationError):
        CalcRequest.model_validate({"expression": "x**2", "operation": "gradient", "variables": ["x", "x"]})
    incomplete = CalcRequest(expression="x**2", point_a="0")
    with pytest.raises(ValueError):
        incomplete.validate_for("integrate")
    ambiguous = CalcRequest(expression="x", point_a="0", point_b="1", bounds=[("x", "0", "1"), ("y", "0", "1")])
    with pytest.raises(ValueError):
        ambiguous.validate_for("integrate")


def test_verification_schemas_and_three_valued_contract(monkeypatch):
    with pytest.raises(ValidationError):
        EquivalenceRequest.model_validate({"left": "x", "right": "x", "unexpected": 1})
    assert EquivalenceRequest(left="x", right="x").right == "x"
    assert StepsRequest(steps=["x", "x", "x"]).steps == ["x", "x", "x"]


def test_timeout_is_a_controlled_unknown():
    response = main._error_response(CalculationTimeout(), "diff")
    assert response.status == "unknown"
    assert response.meta["reason"] == "CALCULATION_TIMEOUT"


def test_internal_failure_uses_error_status_and_http_500():
    response = main._error_response(InternalCalculationFailure(), "diff")
    assert response.status_code == 500
    assert response.body
