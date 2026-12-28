import json
import os
import subprocess
import sys
from pathlib import Path


ENGINE_ROOT = Path(__file__).resolve().parents[1]


def _run_probe(mode: str) -> dict:
    completed = subprocess.run(
        [sys.executable, str(ENGINE_ROOT / "tests" / "worker_probe.py"), mode],
        cwd=ENGINE_ROOT,
        env={**os.environ, "PYTHONPATH": str(ENGINE_ROOT)},
        capture_output=True,
        text=True,
        timeout=20,
        check=True,
    )
    return json.loads(completed.stdout.strip().splitlines()[-1])


def test_spawn_worker_serializes_hessian_without_scalar_attribute_errors():
    result = _run_probe("hessian")
    assert result["status"] == "exact"
    assert result["result_type"] == "matrix"
    assert result["shape"] == [2, 2]
    assert result["approx_value"] is None


def test_spawn_timeout_reaps_child_process():
    result = _run_probe("timeout")
    assert result == {"status": "timeout", "children": 0}


def test_spawn_step_verification_preserves_order_and_unknown_transitions():
    result = _run_probe("steps")
    assert result["first"]["checked"] == [True, True]
    assert result["first"]["verified"] is True
    assert result["second"]["checked"] == [True, False]
    assert result["second"]["verified"] is False
    assert result["unknown"]["equivalent"] is None
    assert result["unknown"]["status"] == "unknown"
