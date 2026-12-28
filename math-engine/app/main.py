from __future__ import annotations

import hmac
import logging

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.responses import JSONResponse
from fastapi.security import APIKeyHeader

from app.config import get_settings
from app.errors import CalculationTimeout, InvalidExpression, MathEngineError
from app.runner import calculate_async, verify_async
from app.schemas import (
    CalcRequest,
    CalcResponse,
    EquivalenceRequest,
    EquivalenceResponse,
    StepsRequest,
    StepsResponse,
)

logger = logging.getLogger("delhess.math_engine.api")
app = FastAPI(title="DelHess Math Engine", version="0.2.0")
api_key_header = APIKeyHeader(name="X-API-Key", scheme_name="MathEngineApiKey", auto_error=False)


def require_api_key(supplied: str | None = Depends(api_key_header)) -> None:
    expected = get_settings().api_key
    if not expected or not supplied or not hmac.compare_digest(supplied, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_CREDENTIALS", "message": "Credenciais ausentes ou inválidas."},
            headers={"WWW-Authenticate": "ApiKey"},
        )


@app.get("/health")
def health():
    return {"status": "ok", "service": "math-engine"}


def _error_response(exc: MathEngineError, operation: str) -> CalcResponse | JSONResponse:
    if isinstance(exc, CalculationTimeout):
        return CalcResponse(
            status="unknown",
            operation=operation,
            warnings=[str(exc)],
            meta={"reason": exc.code},
        )
    if exc.status_code == 500:
        response = CalcResponse(
            status="error",
            operation=operation,
            error={"code": exc.code, "message": str(exc)},
            meta={"reason": exc.code},
        )
        return JSONResponse(status_code=500, content=response.model_dump())
    raise HTTPException(status_code=422, detail={"code": exc.code, "message": str(exc)}) from None


async def _run(operation: str, request: CalcRequest) -> CalcResponse | JSONResponse:
    try:
        request.validate_for(operation)
        return CalcResponse(**(await calculate_async(operation, request)))
    except KeyError:
        raise HTTPException(status_code=404, detail={"code": "OPERATION_NOT_FOUND", "message": "Operação não suportada."}) from None
    except MathEngineError as exc:
        return _error_response(exc, operation)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail={"code": "INVALID_ARGUMENT", "message": str(exc)}) from None
    except Exception:
        logger.exception("Falha interna ao executar a operação %s", operation)
        raise HTTPException(status_code=500, detail={"code": "INTERNAL_ERROR", "message": "Falha interna do motor matemático."}) from None


@app.post("/calc/{operation}", response_model=CalcResponse, dependencies=[Depends(require_api_key)])
async def calc(operation: str, request: CalcRequest):
    if operation not in {"limit", "diff", "integrate", "series", "vector"}:
        raise HTTPException(status_code=404, detail={"code": "OPERATION_NOT_FOUND", "message": "Operação não suportada."})
    return await _run(operation, request)


@app.post("/verify/equivalence", response_model=EquivalenceResponse, dependencies=[Depends(require_api_key)])
async def verify_equivalence(request: EquivalenceRequest):
    try:
        result = await verify_async("equivalence", request.model_dump())
        return EquivalenceResponse(**result)
    except CalculationTimeout as exc:
        return EquivalenceResponse(status="unknown", equivalent=None, meta={"reason": exc.code}, warnings=[str(exc)])
    except MathEngineError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": str(exc)}) from None
    except Exception:
        logger.exception("Falha interna na verificação de equivalência")
        raise HTTPException(status_code=500, detail={"code": "INTERNAL_ERROR", "message": "Falha interna do motor matemático."}) from None


@app.post("/verify/steps", response_model=StepsResponse, dependencies=[Depends(require_api_key)])
async def verify_steps(request: StepsRequest):
    try:
        result = await verify_async("steps", request.model_dump())
        return StepsResponse(**result)
    except CalculationTimeout as exc:
        return StepsResponse(status="unknown", checked=[], verified=False, meta={"reason": exc.code}, warnings=[str(exc)])
    except MathEngineError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": str(exc)}) from None
    except Exception:
        logger.exception("Falha interna na verificação de transições")
        raise HTTPException(status_code=500, detail={"code": "INTERNAL_ERROR", "message": "Falha interna do motor matemático."}) from None
