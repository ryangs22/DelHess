class MathEngineError(Exception):
    code = "MATH_ENGINE_ERROR"

    def __init__(self, message: str, *, status_code: int = 400):
        super().__init__(message)
        self.status_code = status_code


class InvalidExpression(MathEngineError):
    code = "INVALID_EXPRESSION"

    def __init__(self, message: str, *, status_code: int = 422):
        super().__init__(message, status_code=status_code)


class UnsupportedOperation(MathEngineError):
    code = "UNSUPPORTED_OPERATION"


class CalculationTimeout(MathEngineError):
    code = "CALCULATION_TIMEOUT"

    def __init__(self):
        super().__init__("O cálculo excedeu o tempo limite.", status_code=200)


class InternalCalculationFailure(MathEngineError):
    code = "INTERNAL_CALCULATION_FAILURE"

    def __init__(self):
        super().__init__("O motor não conseguiu concluir o cálculo.", status_code=500)


class WorkerCapacityExceeded(MathEngineError):
    code = "WORKER_CAPACITY_EXCEEDED"

    def __init__(self):
        super().__init__("O motor está ocupado. Tente novamente em instantes.", status_code=500)
