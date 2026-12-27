from typing import Literal
from pydantic import BaseModel, Field


class CalcRequest(BaseModel):
    expression: str = Field(min_length=1, max_length=500)
    variable: str = Field(default="x", pattern=r"^[a-zA-Z]$")
    point: str | None = Field(default=None, max_length=100)
    direction: Literal["+", "-", "+-"] = "+-"
    order: int = Field(default=1, ge=1, le=8)
    point_a: str | None = Field(default=None, max_length=100)
    point_b: str | None = Field(default=None, max_length=100)
    bounds: list[list[str]] | None = Field(default=None, max_length=3)
    n: int = Field(default=5, ge=0, le=12)
    operation: str | None = None


class CalcResponse(BaseModel):
    status: Literal["exact", "numeric", "unknown", "error"]
    operation: str
    result_latex: str | None = None
    sympy_expr: str | None = None
    approx_value: float | None = None
    steps: list[dict] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    error: dict | None = None
    meta: dict = Field(default_factory=dict)
