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


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings(
        api_key=os.getenv("MATH_ENGINE_API_KEY", "").strip(),
        timeout_seconds=float(os.getenv("CALC_TIMEOUT_SECONDS", "3")),
        max_expr_length=int(os.getenv("MAX_EXPR_LENGTH", "500")),
        max_ast_nodes=int(os.getenv("MAX_EXPR_NODES", "120")),
        max_exponent=int(os.getenv("MAX_EXPONENT", "20")),
    )
