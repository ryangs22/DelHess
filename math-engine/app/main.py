import hmac
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from app.config import get_settings
from app.errors import MathEngineError
from app.runner import calculate, verify
from app.schemas import CalcRequest, CalcResponse

app = FastAPI(title="DelHess Math Engine", version="0.1.0")


@app.middleware("http")
async def protect_api(request, call_next):
    if request.url.path.startswith("/calc/") or request.url.path.startswith("/verify/"):
        expected = get_settings().api_key
        supplied = request.headers.get("X-API-Key", "")
        if not expected or not hmac.compare_digest(supplied, expected):
            return JSONResponse(status_code=401, content={"detail":"Credenciais inválidas."})
    return await call_next(request)


@app.get("/health")
def health():
    return {"status":"ok", "service":"math-engine"}


def _run(operation: str, request: CalcRequest):
    try:
        result = calculate(operation, request)
        return CalcResponse(**result)
    except KeyError:
        raise HTTPException(status_code=404, detail="Operação não suportada.") from None
    except MathEngineError as exc:
        if exc.code == "CALCULATION_TIMEOUT":
            return CalcResponse(status="unknown", operation=operation, warnings=[str(exc)], meta={"reason":exc.code})
        raise HTTPException(status_code=exc.status_code, detail={"code":exc.code,"message":str(exc)}) from None
    except ValueError as exc:
        raise HTTPException(status_code=422, detail={"code":"INVALID_ARGUMENT","message":str(exc)}) from None


@app.post("/calc/{operation}", response_model=CalcResponse)
def calc(operation: str, request: CalcRequest):
    if operation not in {"limit","diff","integrate","series","vector"}:
        raise HTTPException(status_code=404, detail="Operação não suportada.")
    if operation == "vector" and request.operation not in {"gradient","hessian","divergence","curl"}:
        raise HTTPException(status_code=422, detail={"code":"INVALID_ARGUMENT","message":"Informe uma operação vetorial permitida."})
    return _run(operation, request)


@app.post("/verify/equivalence")
def verify_equivalence(request: dict):
    # Verification route is intentionally bounded to the same safe grammar.
    left, right = request.get("left"), request.get("right")
    if not isinstance(left, str) or not isinstance(right, str):
        raise HTTPException(status_code=422, detail="left e right devem ser expressões em texto.")
    try:
        result = verify("equivalence", {"left":left,"right":right})
        value = result[0] if result else None
        return {"status":"exact" if value is True or value is False else "unknown", "equivalent":value}
    except MathEngineError as exc:
        if exc.code == "CALCULATION_TIMEOUT":
            return {"status":"unknown","equivalent":None,"warnings":[str(exc)]}
        raise HTTPException(status_code=422, detail={"code":exc.code,"message":str(exc)}) from None


@app.post("/verify/steps")
def verify_steps(request: dict):
    steps = request.get("steps")
    if not isinstance(steps, list) or len(steps) < 2 or not all(isinstance(item, str) for item in steps):
        raise HTTPException(status_code=422, detail="steps deve conter ao menos duas expressões em texto.")
    if len(steps) > 20:
        raise HTTPException(status_code=422, detail="Máximo de 20 passos.")
    try:
        checked = verify("steps", {"steps":steps})
        return {"status":"exact" if checked is not None else "unknown", "checked":checked or []}
    except MathEngineError as exc:
        if exc.code == "CALCULATION_TIMEOUT":
            return {"status":"unknown","checked":[],"warnings":[str(exc)]}
        raise HTTPException(status_code=422, detail={"code":exc.code,"message":str(exc)}) from None


