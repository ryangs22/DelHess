# DelHess Math Engine

Serviço independente FastAPI + SymPy. A API exige `X-API-Key` em rotas de cálculo/verificação; `/health` é público. Entradas usam uma gramática ASCII restrita e são calculadas em subprocesso com timeout.

## Local

```powershell
cd math-engine
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:MATH_ENGINE_API_KEY = "local-dev-key"
uvicorn app.main:app --reload
```

Testes: `python -m pytest -q`.

## Rotas

- `GET /health`
- `POST /calc/limit` — `expression`, `variable`, `point`, `direction`
- `POST /calc/diff` — `expression`, `variable`, `order`
- `POST /calc/integrate` — `expression`, `variable`, opcionalmente `point_a` e `point_b`, ou `bounds` como `[variável, início, fim]` (até três dimensões)
- `POST /calc/series` — `expression`, `variable`, `point`, `n`
- `POST /calc/vector` — `expression`, `operation` (`gradient`, `hessian`, `divergence`, `curl`)
- `POST /verify/equivalence` — `left`, `right`
- `POST /verify/steps` — `steps`

Exemplo:

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/calc/diff `
  -Headers @{"X-API-Key"=$env:MATH_ENGINE_API_KEY} `
  -ContentType "application/json" -Body '{"expression":"sin(x)**2","order":1}'
```

O serviço não gera etapas de resolução. Quando uma operação não é provada, responde `unknown`; a lista `steps` permanece vazia e não é apresentada como verificada.
