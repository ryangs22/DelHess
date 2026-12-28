"""Spawn-isolated SymPy execution with bounded IPC and hard timeouts."""

from __future__ import annotations

import asyncio
import ast
import json
import logging
import math
import multiprocessing as mp
from multiprocessing.connection import Connection
from threading import BoundedSemaphore
from typing import Any

import sympy as sp

from app.config import get_settings
from app.errors import CalculationTimeout, InternalCalculationFailure, InvalidExpression, WorkerCapacityExceeded
from app.results import SolverResult
from app.safe_parser import validate_expression_structure
from app.schemas import CalcRequest
from app.solvers.derivatives import solve_diff
from app.solvers.integrals import solve_integrate
from app.solvers.limits import solve_limit
from app.solvers.series import solve_series
from app.solvers.vector_calc import solve_vector

logger = logging.getLogger("delhess.math_engine")
SOLVERS = {"limit": solve_limit, "diff": solve_diff, "integrate": solve_integrate, "series": solve_series, "vector": solve_vector}
_WORKER_SLOTS = BoundedSemaphore(max(1, get_settings().max_concurrent_workers))


def _has_unresolved(value: Any) -> bool:
    return isinstance(value, sp.Basic) and (value in (sp.nan, sp.zoo) or value.has(sp.Limit, sp.Integral, sp.Derivative))


def _approximate_scalar(value: Any) -> float | None:
    if not isinstance(value, sp.Expr) or value.is_number is not True or value.is_real is not True or value.is_finite is not True:
        return None
    try:
        approximation = float(value.evalf())
        return approximation if math.isfinite(approximation) else None
    except (TypeError, ValueError, OverflowError):
        return None


def _serialize_solver_result(operation: str, output: SolverResult) -> dict[str, Any]:
    response: dict[str, Any] = {
        "status": output.status,
        "operation": operation,
        "result_latex": output.display_latex,
        "sympy_expr": None,
        "approx_value": None,
        "result_type": None,
        "shape": None,
        "steps": [],
        "warnings": list(output.warnings),
        "meta": dict(output.meta),
    }
    value = output.value
    if value is None or output.status not in {"exact", "numeric"}:
        return response
    if _has_unresolved(value):
        response.update(status="unknown", result_latex=None, meta={**output.meta, "reason": "unresolved_symbolic_result"})
        return response
    if isinstance(value, sp.MatrixBase):
        result_type = "matrix"
        shape = [int(value.rows), int(value.cols)]
        serialized = sp.srepr(value)
        rendered = sp.latex(value)
    elif isinstance(value, sp.Tuple):
        result_type = "vector"
        shape = [len(value)]
        serialized = sp.srepr(value)
        rendered = sp.latex(value)
    elif isinstance(value, sp.Expr):
        result_type = "scalar"
        shape = []
        serialized = sp.srepr(value)
        rendered = sp.latex(value)
    else:
        response.update(status="unknown", meta={**output.meta, "reason": "unsupported_result_type"})
        return response

    response.update(
        result_latex=(output.display_latex if output.display_latex is not None else rendered + output.display_suffix),
        sympy_expr=serialized,
        approx_value=_approximate_scalar(value) if result_type == "scalar" else None,
        result_type=result_type,
        shape=shape,
    )
    return response


def _send(connection: Connection, message: dict[str, Any], max_bytes: int) -> None:
    payload = json.dumps(message, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if len(payload) > max_bytes:
        payload = json.dumps({"kind": "ok", "result": {
            "status": "unknown", "operation": message.get("result", {}).get("operation", ""),
            "warnings": ["O resultado excedeu o limite de serialização."],
            "meta": {"reason": "result_size_limit"},
        }}, separators=(",", ":")).encode("utf-8")
    connection.send_bytes(payload)


def _calculate_worker(operation: str, payload: dict[str, Any], connection: Connection) -> None:
    try:
        request = CalcRequest.model_validate(payload)
        outcome = SOLVERS[operation](request)
        if not isinstance(outcome, SolverResult):
            outcome = SolverResult(outcome)
        _send(connection, {"kind": "ok", "result": _serialize_solver_result(operation, outcome)}, get_settings().max_result_bytes)
    except InvalidExpression as exc:
        _send(connection, {"kind": "invalid", "message": str(exc)}, get_settings().max_result_bytes)
    except Exception:
        logger.exception("Falha inesperada no worker matemático da operação %s", operation)
        _send(connection, {"kind": "internal"}, get_settings().max_result_bytes)
    finally:
        connection.close()


def _verify_worker(kind: str, payload: dict[str, Any], connection: Connection) -> None:
    try:
        from app.verification import check_equivalence

        if kind == "equivalence":
            value, meta = check_equivalence(payload["left"], payload["right"])
            response = {"kind": "ok", "result": {"status": "exact" if value is not None else "unknown", "equivalent": value, "meta": meta, "warnings": []}}
        else:
            checked: list[bool | None] = []
            for left, right in zip(payload["steps"], payload["steps"][1:]):
                value, _ = check_equivalence(left, right)
                checked.append(value)
            complete = all(value is not None for value in checked)
            response = {"kind": "ok", "result": {
                "status": "exact" if complete else "unknown",
                "checked": checked,
                "verified": complete and all(checked),
                "meta": {"verification": "adjacent_expression_equivalence", "domain_policy": "natural_real_domain"},
                "warnings": [] if complete else ["Uma ou mais transições são inconclusivas e não foram marcadas como incorretas."],
            }}
        _send(connection, response, get_settings().max_result_bytes)
    except InvalidExpression as exc:
        _send(connection, {"kind": "invalid", "message": str(exc)}, get_settings().max_result_bytes)
    except Exception:
        logger.exception("Falha inesperada no worker de verificação %s", kind)
        _send(connection, {"kind": "internal"}, get_settings().max_result_bytes)
    finally:
        connection.close()


def _run_isolated(target, args: tuple[Any, ...]) -> dict[str, Any]:
    settings = get_settings()
    if not _WORKER_SLOTS.acquire(timeout=0.05):
        raise WorkerCapacityExceeded()
    process = None
    started = False
    parent_connection = child_connection = None
    try:
        context = mp.get_context("spawn")
        parent_connection, child_connection = context.Pipe(duplex=False)
        process = context.Process(target=target, args=(*args, child_connection), daemon=True)
        process.start()
        started = True
        child_connection.close()
        child_connection = None
        if not parent_connection.poll(settings.timeout_seconds):
            if process.is_alive():
                raise CalculationTimeout()
            raise InternalCalculationFailure()
        try:
            raw = parent_connection.recv_bytes(maxlength=settings.max_result_bytes)
            message = json.loads(raw.decode("utf-8"))
        except (OSError, ValueError, UnicodeDecodeError):
            raise InternalCalculationFailure() from None
        process.join(0.25)
        if process.is_alive():
            process.terminate()
            process.join(0.25)
        if message.get("kind") == "invalid":
            raise InvalidExpression(message.get("message", "Parâmetro matemático inválido."))
        if message.get("kind") != "ok":
            raise InternalCalculationFailure()
        return message["result"]
    except CalculationTimeout:
        if process is not None and process.is_alive():
            process.terminate()
            process.join(0.25)
            if process.is_alive() and hasattr(process, "kill"):
                process.kill()
                process.join(0.25)
        raise
    finally:
        for connection in (child_connection, parent_connection):
            if connection is not None:
                connection.close()
        if process is not None and started:
            if process.is_alive():
                process.terminate()
                process.join(0.25)
                if process.is_alive() and hasattr(process, "kill"):
                    process.kill()
                    process.join(0.25)
            try:
                process.close()
            except ValueError:
                pass
        _WORKER_SLOTS.release()


def calculate(operation: str, request: CalcRequest) -> dict[str, Any]:
    if operation not in SOLVERS:
        raise KeyError(operation)
    _validate_request_shape(operation, request)
    return _run_isolated(_calculate_worker, (operation, request.model_dump()))


async def _run_isolated_async(target, args: tuple[Any, ...]) -> dict[str, Any]:
    """Start spawn workers on the ASGI event-loop thread and await their pipe asynchronously."""
    settings = get_settings()
    if not _WORKER_SLOTS.acquire(timeout=0.05):
        raise WorkerCapacityExceeded()
    process = None
    started = False
    parent_connection = child_connection = None
    try:
        context = mp.get_context("spawn")
        parent_connection, child_connection = context.Pipe(duplex=False)
        process = context.Process(target=target, args=(*args, child_connection), daemon=True)
        process.start()
        started = True
        child_connection.close()
        child_connection = None
        deadline = asyncio.get_running_loop().time() + settings.timeout_seconds
        while not parent_connection.poll():
            if not process.is_alive():
                raise InternalCalculationFailure()
            if asyncio.get_running_loop().time() >= deadline:
                raise CalculationTimeout()
            await asyncio.sleep(0.01)
        try:
            raw = parent_connection.recv_bytes(maxlength=settings.max_result_bytes)
            message = json.loads(raw.decode("utf-8"))
        except (OSError, ValueError, UnicodeDecodeError):
            raise InternalCalculationFailure() from None
        process.join(0.1)
        if process.is_alive():
            process.terminate()
            process.join(0.25)
            if process.is_alive() and hasattr(process, "kill"):
                process.kill()
                process.join(0.25)
        if message.get("kind") == "invalid":
            raise InvalidExpression(message.get("message", "Parâmetro matemático inválido."))
        if message.get("kind") != "ok":
            raise InternalCalculationFailure()
        return message["result"]
    except CalculationTimeout:
        if process is not None and process.is_alive():
            process.terminate()
            process.join(0.25)
            if process.is_alive() and hasattr(process, "kill"):
                process.kill()
                process.join(0.25)
        raise
    finally:
        for connection in (child_connection, parent_connection):
            if connection is not None:
                connection.close()
        if process is not None and started:
            if process.is_alive():
                process.terminate()
                process.join(0.25)
                if process.is_alive() and hasattr(process, "kill"):
                    process.kill()
                    process.join(0.25)
            try:
                process.close()
            except ValueError:
                pass
        _WORKER_SLOTS.release()


async def calculate_async(operation: str, request: CalcRequest) -> dict[str, Any]:
    if operation not in SOLVERS:
        raise KeyError(operation)
    _validate_request_shape(operation, request)
    return await _run_isolated_async(_calculate_worker, (operation, request.model_dump()))


async def verify_async(kind: str, payload: dict[str, Any]) -> dict[str, Any]:
    values = [payload["left"], payload["right"]] if kind == "equivalence" else payload["steps"]
    for value in values:
        validate_expression_structure(value, allow_vector=False)
    return await _run_isolated_async(_verify_worker, (kind, payload))


def _validate_request_shape(operation: str, request: CalcRequest) -> None:
    tree = validate_expression_structure(request.expression, allow_vector=(operation == "vector"))
    is_vector = isinstance(tree.body, (ast.Tuple, ast.List))
    if operation != "vector":
        if is_vector:
            raise InvalidExpression("Esta operação exige uma expressão escalar.")
        return
    if request.operation in {"gradient", "hessian"}:
        if is_vector:
            raise InvalidExpression(f"{request.operation} exige uma expressão escalar.")
        return
    if request.operation not in {"divergence", "curl"} or not is_vector:
        raise InvalidExpression("divergence e curl exigem um vetor entre parênteses.")
    dimensions = len(tree.body.elts)
    if request.operation == "curl" and dimensions != 3:
        raise InvalidExpression("curl exige um campo vetorial tridimensional.")
    if request.variables is not None and len(request.variables) != dimensions:
        raise InvalidExpression("A dimensão do campo vetorial deve corresponder à quantidade de variables.")


def verify(kind: str, payload: dict[str, Any]) -> dict[str, Any]:
    values = [payload["left"], payload["right"]] if kind == "equivalence" else payload["steps"]
    for value in values:
        validate_expression_structure(value, allow_vector=False)
    return _run_isolated(_verify_worker, (kind, payload))
