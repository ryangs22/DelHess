# DelHess Math Engine

Serviço stateless implementado na Fase 2: FastAPI + SymPy, sem banco de dados. Na Fase 3 a calculadora web passou a consumi-lo através do Route Handler do Next.js; a integração funcional básica foi validada manualmente pelo desenvolvedor. A API calcula/verifica apenas o que consegue decidir simbolicamente; etapas didáticas não são geradas.

## Instalação e execução

Windows PowerShell:

```powershell
cd math-engine
py -3.13 -m venv .venv313
.\.venv313\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:MATH_ENGINE_API_KEY = "chave-local-de-desenvolvimento"
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Linux/macOS:

```sh
cd math-engine
python3.13 -m venv .venv313
. .venv313/bin/activate
python -m pip install -r requirements.txt
export MATH_ENGINE_API_KEY='chave-local-de-desenvolvimento'
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Se o ambiente virtual e suas dependências já existirem, não é necessário recriá-lo a cada execução.

`MATH_ENGINE_API_KEY` deve ser configurada no ambiente do serviço, nunca commitada. Trata-se de uma chave escolhida pelo desenvolvedor e compartilhada com o Next.js, não uma credencial do Gemini ou de outro fornecedor. O valor acima é fictício e destinado exclusivamente ao desenvolvimento local; use uma chave aleatória forte em produção. A exportação é válida para o terminal atual e seus processos filhos; ao abrir outro terminal, configure a variável novamente antes de iniciar o Uvicorn.

O arquivo `.env.example` documenta limites ajustáveis; este procedimento exporta explicitamente as variáveis do processo, sem presumir carregamento automático de `.env`. `/health` não exige autenticação.

### Integração web

No arquivo `web/.env.local`, defina (ou ajuste, preservando as demais variáveis):

```env
MATH_ENGINE_URL=http://127.0.0.1:8000
MATH_ENGINE_API_KEY=chave-local-de-desenvolvimento
```

A chave precisa ser idêntica à configurada no processo Python. Reinicie os serviços após alterar as configurações. O navegador usa `POST /api/calc/[operation]` no Next.js; o cliente exclusivamente servidor encaminha ao `/calc/{operation}` do FastAPI, enviando `X-API-Key`. Não use `NEXT_PUBLIC_` na chave nem versione os arquivos reais de ambiente. LaTeX é convertido no frontend para a gramática ASCII do motor. Não são necessários Neon ou Gemini para a calculadora. Para executar os dois serviços, veja o [README do projeto](../README.md).

### Verificação de funcionamento

Com o motor ativo, a rota pública `http://127.0.0.1:8000/health` deve responder com o estado do serviço. Para testar cálculos diretamente, use o Swagger em `http://127.0.0.1:8000/docs` e informe a chave local no botão **Authorize**. A integração completa também pode ser testada na página `http://localhost:3000/calculator`.

## Rotas e autenticação

As rotas abaixo exigem `X-API-Key`; o esquema aparece como `MathEngineApiKey` no OpenAPI e no botão **Authorize** do Swagger (`/docs`). A exceção é `GET /health`, que permanece público.

| Método e rota | Operação |
| --- | --- |
| `GET /health` | Estado do serviço; público |
| `POST /calc/limit` | Limites finitos, laterais e no infinito |
| `POST /calc/diff` | Derivadas de ordem 1 a 8 |
| `POST /calc/integrate` | Integrais indefinidas, definidas, duplas e triplas |
| `POST /calc/series` | Expansões regulares de Taylor/Maclaurin |
| `POST /calc/vector` | `gradient`, `hessian`, `divergence` e `curl` |
| `POST /verify/equivalence` | Equivalência de duas expressões nos domínios naturais reais |
| `POST /verify/steps` | Equivalência entre expressões consecutivas; não valida técnicas inteiras |

Credencial ausente ou inválida retorna HTTP 401. Operação inexistente retorna 404; entrada ou combinação de parâmetros inválida retorna 422; falha interna inesperada retorna 500. Cálculos válidos, divergentes, inexistentes ou inconclusivos usam HTTP 200 com estado matemático explícito.

## Contrato de cálculo

`CalcRequest` rejeita campos desconhecidos. Campos comuns: `expression` (1–500 caracteres) e `variable` (padrão `x`). Campos opcionais são validados de acordo com a rota.

```json
{
  "status": "exact",
  "operation": "diff",
  "result_latex": "6 x",
  "sympy_expr": "Mul(Integer(6), Symbol('x', real=True))",
  "approx_value": null,
  "result_type": "scalar",
  "shape": [],
  "steps": [],
  "warnings": [],
  "meta": {}
}
```

`result_type` distingue `scalar`, `vector` e `matrix`; `shape` é `[]` para escalar, `[n]` para vetor e `[rows, columns]` para matriz. `approx_value` só existe para escalares reais finitos; matrizes, vetores, valores complexos e infinitos mantêm `null`. `sympy_expr` conserva a expressão simbólica (`srepr`).

Estados: `exact` para resultado simbólico determinado (limites infinitos são identificados em `meta.limit_kind`); `numeric` é reservado para uma futura operação numérica e não é produzido por fallback; `unknown` significa que o motor não decidiu; `does_not_exist` indica limite comprovadamente inexistente; `divergent` indica integral divergente; `error` é reservado a falhas internas representadas no contrato HTTP.

### Limites

`point` aceita uma expressão real independente da variável; omitido, é `0`. `direction` aceita `+-` (padrão), `+` ou `-` para pontos finitos. No infinito, omita `direction`: `+∞` é abordado pela esquerda e `-∞` pela direita.

```json
{"expression":"1/x","variable":"x","point":"0","direction":"+"}
```

Resultado: `status: exact`, `result_latex: \infty`, `meta.limit_kind: infinite`. Se os limites laterais diferem ou retornam um intervalo não degenerado de valores de acumulação, o estado é `does_not_exist`. Se SymPy deixa um `Limit` ou falha em decidir, o estado é `unknown`, sem concluir inexistência.

### Derivadas

`variable` escolhe a variável; `order` vai de 1 a 8. A diferenciação é da expressão fornecida em relação à variável indicada, tratando as demais como símbolos independentes. Isso não constitui resolução automática de derivação implícita de equações.

```json
{"expression":"x**3","variable":"x","order":2}
```

### Integrais

Sem extremos, `integrate` é indefinida: `result_latex` inclui `+ C`, `sympy_expr` contém somente a primitiva e `meta` inclui `integral_kind: indefinite` e `constant_of_integration: true`. Integrais definidas exigem `point_a` e `point_b` juntos. Integrais múltiplas usam 2 ou 3 tuplas `[variável, início, fim]` em `bounds`; a ordem do array é **integração interna para externa** (a primeira variável é integrada primeiro). `bounds` não pode ser combinado com `point_a`/`point_b`. Integrais definidas e múltiplas não incluem `+ C`.

```json
{"expression":"x*y","bounds":[["x","0","y"],["y","0","1"]]}
```

Integrais impróprias que resultam em infinito ou indefinição, como `∫[-1,1] 1/x dx`, são `divergent`; não se usa valor principal de Cauchy.

### Taylor e Maclaurin

`n` é o **grau máximo** solicitado (0–12), não a quantidade de termos não nulos. `point` é o centro, padrão `0`. O polinômio sem `O` fica em `sympy_expr`; `result_latex` mantém o resto assintótico `O((x-a)^(n+1))` quando existe. `meta` registra variável, ponto, grau e `expansion_kind` (`truncated` ou `exact`). Polinômios cujo grau não excede `n` são exatos e não recebem resto artificial. Expansões singulares/Laurent não são rotuladas como Taylor regular e retornam `unknown` com diagnóstico em metadados.

### Vetores e matrizes

`variables` aceita 2 ou 3 nomes distintos na ordem de diferenciação. Para gradiente/Hessiana sem `variables`, o padrão é `[x,y,z]`; gradiente/Hessiana são escalares de entrada. Divergente sem `variables` infere 2 ou 3 variáveis conforme o número de componentes do vetor (com `x,y,z` nessa ordem). `curl` permanece tridimensional e requer três componentes e três variáveis compatíveis. Vetor é enviado como `(f1,f2)` ou `(f1,f2,f3)`.

```json
{"expression":"x**2+y**2","operation":"gradient","variables":["x","y"]}
```

## Verificação e domínios

`/verify/equivalence` retorna `equivalent: true`, `false` ou `null`. O padrão é equivalência de funções em seus **domínios naturais reais**; igualdade somente no domínio comum não basta. A AST original preserva restrições antes que simplificações do SymPy possam cancelar, por exemplo, divisores nulos e argumentos de logaritmo/raiz. Domínios multivariáveis que o motor não demonstra produzem `null`. Nenhuma amostragem numérica é usada como prova universal; um contraexemplo exato válido pode demonstrar não equivalência.

`/verify/steps` conserva a ordem das expressões e retorna `checked` com um booleano por transição. `null` indica transição inconclusiva. `verified` só é `true` se todas forem demonstradas equivalentes; o endpoint verifica equivalência entre expressões adjacentes, não a validade universal de uma técnica de resolução.

## Gramática e segurança

A entrada é convertida por AST explícita do Python, sem `eval`, `exec`, `sympify` irrestrito ou `parse_expr`. São aceitos números reais finitos, símbolos de uma letra minúscula mais `theta`/`phi`, constantes `pi`, `E`, `I`, `oo`, operadores `+ - * / **`, chamadas `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sinh`, `cosh`, `tanh`, `exp`, `log`, `sqrt`, `Abs` e tuplas vetoriais planas de 2–3 componentes. Cada função tem aridade explícita.

Padrões e tetos internos: expressão até 500 caracteres, 120 nós AST, profundidade 32, expoente numérico absoluto até 20, literal numérico até 100 caracteres, concorrência até 8 workers, execução até 30 segundos e resposta serializada até 256 KiB. Variáveis e símbolos usam a mesma gramática. Apenas validação AST barata ocorre na API; construção e simplificação SymPy ficam em workers `multiprocessing` com `spawn`, timeout efetivo, pipe consumido antes de aguardar o processo e encerramento/reaproveitamento de recursos em timeout.

## Testes

Com `.venv313` ativo na pasta `math-engine/`:

```powershell
python -m pytest -q
python -m compileall -q app tests
```

Os testes cobrem matemática, contratos, autenticação/OpenAPI, domínios, parsing hostil, serialização e isolamento spawn/timeout. A suíte de 48 testes passou no encerramento da Fase 2. Os ajustes finais da Fase 3 foram realizados no frontend sem modificar o contrato do motor.
