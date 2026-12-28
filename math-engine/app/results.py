from dataclasses import dataclass, field
from typing import Any


@dataclass
class SolverResult:
    value: Any | None
    status: str = "exact"
    meta: dict[str, Any] = field(default_factory=dict)
    warnings: list[str] = field(default_factory=list)
    display_suffix: str = ""
    display_latex: str | None = None
