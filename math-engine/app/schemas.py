from __future__ import annotations

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

VariableName = Annotated[str, StringConstraints(pattern=r"^(?:[a-z]|theta|phi)$")]
ShortMathText = Annotated[str, StringConstraints(min_length=1, max_length=100)]
VectorOperation = Literal["gradient", "hessian", "divergence", "curl"]


class StrictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class CalcRequest(StrictRequest):
    """Common calculation payload; `validate_for` enforces operation-specific fields."""

    expression: str = Field(min_length=1, max_length=500, description="Expressão na gramática ASCII segura.")
    variable: VariableName = Field(default="x", pattern=r"^(?:[a-z]|theta|phi)$", description="Variável escalar para limite, derivada, integral ou série.")
    variables: list[VariableName] | None = Field(default=None, min_length=2, max_length=3, description="Variáveis vetoriais, na ordem desejada. Padrão: x, y, z.")
    point: ShortMathText | None = Field(default=None, description="Ponto de limite ou centro da expansão.")
    direction: Literal["+", "-", "+-"] = Field(default="+-", description="Direção do limite; +-, + ou -.")
    order: int = Field(default=1, ge=1, le=8, description="Ordem da derivada.")
    point_a: ShortMathText | None = Field(default=None, description="Limite inferior de integral definida.")
    point_b: ShortMathText | None = Field(default=None, description="Limite superior de integral definida.")
    bounds: list[tuple[VariableName, ShortMathText, ShortMathText]] | None = Field(default=None, min_length=2, max_length=3, description="Limites de integrais múltiplas, em ordem de integração interna para externa.")
    n: int = Field(default=5, ge=0, le=12, description="Grau máximo solicitado da expansão de Taylor.")
    operation: VectorOperation | None = Field(default=None, description="Operação vetorial exigida por /calc/vector.")

    @field_validator("variables")
    @classmethod
    def unique_variables(cls, value: list[str] | None) -> list[str] | None:
        if value is not None and len(set(value)) != len(value):
            raise ValueError("variables não pode conter variáveis duplicadas.")
        return value

    @field_validator("bounds")
    @classmethod
    def unique_bound_variables(cls, value: list[tuple[str, str, str]] | None) -> list[tuple[str, str, str]] | None:
        if value is not None:
            names = [bound[0] for bound in value]
            if len(set(names)) != len(names):
                raise ValueError("bounds não pode repetir variáveis de integração.")
        return value

    def validate_for(self, operation: str) -> None:
        supplied = self.model_fields_set
        allowed: dict[str, set[str]] = {
            "limit": {"expression", "variable", "point", "direction"},
            "diff": {"expression", "variable", "order"},
            "integrate": {"expression", "variable", "point_a", "point_b", "bounds"},
            "series": {"expression", "variable", "point", "n"},
            "vector": {"expression", "variables", "operation"},
        }
        if operation not in allowed:
            raise ValueError("Operação não suportada.")
        incompatible = (supplied - allowed[operation]) - {"expression"}
        if incompatible:
            raise ValueError(f"Parâmetro incompatível com {operation}: {', '.join(sorted(incompatible))}.")
        if operation == "vector" and self.operation is None:
            raise ValueError("Informe uma operação vetorial permitida.")
        if operation == "limit" and "direction" in supplied and self.point in {"oo", "+oo", "infinity", "+infinity", "-oo", "-infinity"}:
            raise ValueError("Em ±oo, a direção de aproximação é determinada pelo próprio infinito.")
        if operation == "integrate":
            if (self.point_a is None) != (self.point_b is None):
                raise ValueError("point_a e point_b devem ser informados juntos.")
            if self.bounds is not None and (self.point_a is not None or self.point_b is not None):
                raise ValueError("bounds não pode ser combinado com point_a/point_b.")


class CalcResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["exact", "numeric", "unknown", "does_not_exist", "divergent", "error"]
    operation: str
    result_latex: str | None = None
    sympy_expr: str | None = None
    approx_value: float | None = None
    result_type: Literal["scalar", "vector", "matrix"] | None = None
    shape: list[int] | None = None
    steps: list[dict] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    error: dict | None = None
    meta: dict = Field(default_factory=dict)


class EquivalenceRequest(StrictRequest):
    left: str = Field(min_length=1, max_length=500, description="Expressão à esquerda.")
    right: str = Field(min_length=1, max_length=500, description="Expressão à direita.")


class StepsRequest(StrictRequest):
    steps: list[str] = Field(min_length=2, max_length=20, description="Expressões consecutivas da resolução, na ordem original.")

    @field_validator("steps")
    @classmethod
    def step_lengths(cls, value: list[str]) -> list[str]:
        if any(not item.strip() or len(item) > 500 for item in value):
            raise ValueError("Cada passo deve conter entre 1 e 500 caracteres.")
        return value


class EquivalenceResponse(BaseModel):
    status: Literal["exact", "unknown"]
    equivalent: bool | None
    meta: dict = Field(default_factory=dict)
    warnings: list[str] = Field(default_factory=list)


class StepsResponse(BaseModel):
    status: Literal["exact", "unknown"]
    checked: list[bool | None]
    verified: bool
    meta: dict = Field(default_factory=dict)
    warnings: list[str] = Field(default_factory=list)
