from functools import lru_cache
import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    api_key: str
    timeout_seconds: float
    max_expr_length: int
    max_ast_nodes: int
    max_exponent: int
    max_concurrent_workers: int
    max_result_bytes: int


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    timeout = max(0.05, min(float(os.getenv("CALC_TIMEOUT_SECONDS", "3")), 30.0))
    workers = max(1, min(int(os.getenv("MAX_CONCURRENT_WORKERS", "4")), 8))
    result_bytes = max(4096, min(int(os.getenv("MAX_RESULT_BYTES", "262144")), 262144))
    return Settings(
        api_key=os.getenv("MATH_ENGINE_API_KEY", "").strip(),
        timeout_seconds=timeout,
        max_expr_length=max(32, min(int(os.getenv("MAX_EXPR_LENGTH", "500")), 500)),
        max_ast_nodes=max(16, min(int(os.getenv("MAX_EXPR_NODES", "120")), 120)),
        max_exponent=max(1, min(int(os.getenv("MAX_EXPONENT", "20")), 20)),
        max_concurrent_workers=workers,
        max_result_bytes=result_bytes,
    )
