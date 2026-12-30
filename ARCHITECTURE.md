# ARCHITECTURE.md — DelHess

> Plataforma de Cálculo 1–4: motor simbólico exato (**SymPy**) + visualização **2D/3D** + IA tutora (**Gemini**).
>
> **Filosofia do projeto:** poucas features, bem acabadas, com infraestrutura mínima.

---

## 1. Princípio Central

> **A IA explica. O SymPy calcula, valida e prova.**

Regras derivadas:
1. Toda derivada, integral, limite, gabarito ou verificação passa pelo **SymPy** antes de chegar ao aluno.
2. O SymPy só afirma o que consegue provar. Se não conseguir (timeout, expressão não suportada, equivalência indecidível), a resposta é `status: "unknown"`, nunca um chute.
3. A calculadora rotula os estados devolvidos pelo motor; explicações da IA deverão ser identificadas separadamente quando o Tutor existir. Resultado exato não equivale a uma demonstração dos passos.

---

## 2. Escopo do MVP

Esta seção registra o escopo-alvo, não um inventário do que já está concluído. Previews e interfaces demonstrativas não contam como funcionalidades conectadas; consulte a seção 13 para a sequência e o estado das fases.

| # | Feature | Depende de |
| :- | :--- | :--- |
| **1** | Calculadora simbólica com passos | `math-engine/` (SymPy) |
| **2** | Estúdio de gráficos 2D/3D (link compartilhável) | Só `web/` |
| **3** | Laboratório (Taylor, Gradiente 3D, Div/Rot) | Só `web/` |
| **4** | Tutor IA com *tool calling* no SymPy | `math-engine/` + Gemini |
| **5** | Corretor "Onde Eu Errei?" (digitado) | `math-engine/` + Gemini |
| **6** | Caderno de Erros (SM-2) | Corretor + Auth |
| **7** | Pegadinhas & Contraexemplos | Conteúdo estático |
| **8** | Formulário + Cola de Prova (print) | Conteúdo estático |
| **9** | Dashboard mínimo | Auth |
| **+** | 5–8 aulas curtas em MDX | Labs / gráficos |

Tudo o mais está no [ROADMAP.md](./ROADMAP.md).

---

## 3. Stack

A tabela inclui a stack-alvo do MVP. Next.js, MathLive, KaTeX, Zod, FastAPI e SymPy já integram o caminho da calculadora; os outros módulos seguem as fases da seção 13.

| Camada | Tecnologia | Observação |
| :--- | :--- | :--- |
| **Web + API Routes (`web/`)** | Next.js 16 (App Router), React, TypeScript | BFF: o navegador nunca fala direto com o Python. |
| **UI** | Tailwind CSS + shadcn/ui | Tema escuro, foco em legibilidade de equações. |
| **Matemática na UI** | KaTeX + MathLive | Renderização e entrada visual de LaTeX. |
| **2D / 3D** | Mafs (ou Canvas) + React Three Fiber | Funções avaliadas no navegador (`mathjs` ou `compute-engine`): sliders fluidos sem round-trip. |
| **Auth** | Auth.js v5 (`next-auth@beta`) + `@auth/prisma-adapter` | Google/GitHub + e-mail/senha, sessão JWT. *(Alternativa para projetos novos: Better Auth.)* |
| **Validação** | Zod | Inputs das rotas e JSON retornado pelo Gemini. |
| **Motor matemático (`math-engine/`)** | Python 3.13, FastAPI, SymPy | Microserviço *stateless*: não acessa banco de dados. Versão fixada em `math-engine/.python-version` e no Render (`PYTHON_VERSION`). |
| **IA** | Gemini API + Vercel AI SDK | Padronizado em `GEMINI_API_KEY` + `GEMINI_MODEL` via `createGoogleGenerativeAI({ apiKey })` em `web/src/lib/ai.ts`. |
| **Banco** | PostgreSQL (Neon) + Prisma ORM **7** | Ver `web/prisma/schema.prisma` e `web/prisma.config.ts`. Fixar `@7` (não instalar `latest`, que aponta para o RC do v8). |
| **Driver Adapter** | `@prisma/adapter-neon@7` + `dotenv` | Requer **Node.js 22.12+**; `prisma.config.ts` carrega `.env.local`/`.env` explicitamente. |
| **Testes** | `pytest` + Node Test Runner + regressões de busca | Matemática, contratos, parser, cliente HTTP, Route Handler e catálogo. Integração real, build e navegador são verificações separadas. |
| **Deploy** | Vercel (`web/`) + Render (`math-engine/`) | Deploy automático por `git push`. Sem Docker, sem Redis, sem CI externo. |

---

## 4. Visão Geral

Arquitetura-alvo completa; no estágio atual o fluxo do navegador para o motor via Next.js está implementado. Auth, Gemini, persistência e cotas permanecem planejados.

```text
Navegador (KaTeX · MathLive · R3F · Mafs)
                  │ HTTPS
                  ▼
         web/  (Next.js 16 · Vercel)
  • src/proxy.ts     → redirecionamento leve de rotas privadas
  • Auth.js          → sessão JWT (checagem real em páginas/rotas)
  • Route Handlers   → Zod + cota diária + Prisma + proxy
        │                 │                  │
      Prisma          X-API-Key           AI SDK
 (@prisma/adapter-neon)   │                  │
        ▼                 ▼                  ▼
       Neon          math-engine/          Gemini
   (PostgreSQL)    FastAPI + SymPy
                     (Render)
```

---

## 5. Acesso e Autenticação

**Planejamento:** a calculadora atual é pública, sem sessão e sem cota diária por IP. O controle de concorrência local da API não substitui as cotas ou autenticação previstas aqui.

| Nível | O que pode |
| :--- | :--- |
| **Anônimo (demo)** | Calculadora, gráficos, labs, formulário, pegadinhas, aulas e tutor. Com cota diária por IP. Favoritos/progresso apenas em `localStorage`. |
| **Logado** | Tudo acima com cota maior, mais salvar gráficos, histórico, progresso, favoritos, Corretor e Caderno de Erros. |

**Decisões:**
- **Auth.js com sessão JWT:** o provider `Credentials` não funciona com sessão em banco; a tabela `Session` existe por exigência do `@auth/prisma-adapter`.
- **Next.js 16 (`src/proxy.ts`):** substitui `middleware.ts`, exportando `export { auth as proxy } from "@/auth"` apenas para redirecionamentos leves; a validação real de sessão e autorização acontece nas páginas e Route Handlers.
- **Login social primeiro** (Google/GitHub). E-mail/senha com hash argon2/bcrypt e validação Zod.
- **Autorização:** todo acesso a dados do usuário filtra pelo `userId` da sessão, nunca por ID vindo do corpo da requisição.
- **Sync ao logar:** o `localStorage` anônimo (favoritos, progresso) é enviado para `POST /api/sync`.
- **Compartilhamento:** gráficos públicos são lidos por `shareSlug`, somente se `isPublic = true`.
- **Excluir conta (`DELETE /api/me`):** os `onDelete: Cascade` do schema removem todos os dados do usuário.

---

## 6. Estrutura de Pastas

Árvore de referência (inclui arquivos planejados). Os módulos da calculadora e do motor abaixo refletem os caminhos implementados; módulos de IA, autenticação e conteúdo seguem a entrega futura.

```text
DelHess/
├── web/                              # App Next.js 16 (UI + BFF + dono do banco)
│   ├── prisma/
│   │   └── schema.prisma             # Prisma 7 (sem url/directUrl)
│   ├── prisma.config.ts              # Config da CLI + DATABASE_URL_UNPOOLED
│   ├── content/                      # Conteúdo versionado no git (sem tabelas)
│   │   ├── lessons/*.mdx             # 5–8 aulas
│   │   ├── formulas.ts               # Catálogo do formulário
│   │   └── counterexamples.ts        # Pegadinhas
│   ├── src/
│   │   ├── generated/prisma/         # Client gerado pelo Prisma 7 (no .gitignore)
│   │   ├── proxy.ts                  # Substitui middleware.ts no Next.js 16
│   │   ├── auth.ts                   # Config Auth.js
│   │   ├── app/
│   │   │   ├── page.tsx              # Landing com mini-demo 3D
│   │   │   ├── (auth)/               # Login e cadastro
│   │   │   ├── calculator/
│   │   │   ├── grapher/              # + [shareSlug]
│   │   │   ├── lab/                  # taylor, gradient-3d, vector-fields
│   │   │   ├── tutor/
│   │   │   ├── checker/
│   │   │   ├── errors/               # Revisão SM-2
│   │   │   ├── counterexamples/
│   │   │   ├── formulas/             # + Cola de Prova (print)
│   │   │   ├── learn/[slug]/
│   │   │   ├── dashboard/
│   │   │   └── api/                  # calc, tutor, checker, graphs, errors, sync, me
│   │   ├── components/               # math/, calculator/, search/, ui/; visual-2d/ e visual-3d/ planejados
│   │   └── lib/
│   │       ├── ai.ts                 # Prompts + tools (SymPy) + cliente Gemini
│   │       ├── math-engine-client.ts # Cliente HTTP exclusivamente servidor
│   │       ├── calculator/          # contracts, latex-parser, explicit-operator, integral-editor, vector-display, build-payload, navigation, use-calculator
│   │       ├── search/              # Catálogo local de conceitos e funcionalidades
│   │       ├── usage.ts              # Cota diária (AiUsage)
│   │       ├── schemas.ts            # Schemas de módulos futuros
│   │       ├── sm2.ts
│   │       └── prisma.ts             # PrismaClient + PrismaNeon({ connectionString })
│   └── package.json
│
├── math-engine/                      # Microserviço Python stateless (só SymPy)
│   ├── app/
│   │   ├── main.py                   # Rotas + checagem de X-API-Key
│   │   ├── schemas.py                # Pydantic
│   │   ├── safe_parser.py            # ASCII -> SymPy com AST e whitelist
│   │   ├── runner.py                 # Execução em subprocesso com timeout real
│   │   ├── solvers/                  # limits, derivatives, integrals, series, vector_calc
│   │   ├── results.py               # Serialização e classificação de resultados
│   │   └── verification.py          # Equivalência e transições de passos
│   ├── tests/
│   └── requirements.txt
│
├── ARCHITECTURE.md
├── ROADMAP.md
├── README.md
└── .gitignore
```

**Por que conteúdo em arquivos e não no banco?** Editar uma aula vira editar um `.mdx` (com diff no git), elimina o seed e o banco guarda somente dados do usuário.

---

## 7. Modelagem de Dados

Schema de referência para persistência futura; não é necessário conectar o Neon para calcular.

Completa em `web/prisma/schema.prisma`. São **11 modelos**:

| Grupo | Modelos |
| :--- | :--- |
| **Auth** | `User`, `Account`, `Session`, `VerificationToken` |
| **Gráficos e cálculos** | `SavedGraph`, `CalcHistory` |
| **Progresso e formulário** | `TopicProgress`, `FormulaBookmark` *(referenciam slugs de arquivos)* |
| **Revisão (SM-2)** | `ErrorCard`, `ReviewLog` |
| **Controle de custo** | `AiUsage` *(cota diária, substitui Redis)* |

**Neon + Prisma 7:**
- `DATABASE_URL` (pooled, hostname com `-pooler`): usada em runtime pelo `@prisma/adapter-neon@7` em `web/src/lib/prisma.ts`.
- `DATABASE_URL_UNPOOLED` (conexão direta): lida pelo `web/prisma.config.ts` nos comandos `prisma migrate` / CLI.

---

## 8. Fluxos

1. **Calculadora (implementada):** MathLive → `extractExplicitOperator` (quando aplicável) → `latexToExpression` → `buildPayload` → `POST /api/calc/[operation]` → Zod → `math-engine-client` → `POST /calc/{operation}` com `X-API-Key` → parser AST e worker → SymPy → contrato JSON validado → KaTeX. A hook `useCalculator` mantém loading/erro/resultado, cancela requisições anteriores e descarta respostas obsoletas.
2. **Passos (planejado):** o SymPy não entrega passos prontos para tudo. Estratégia:
   - Derivadas: regras próprias em `steps/` (produto, quociente, cadeia).
   - Integrais: `manualintegrate.integral_steps` + `apart`.
   - Limites e séries: passos próprios apenas para os casos clássicos.
   - Fora disso: resultado exato verificado + explicação da IA rotulada **💬**.
3. **Tutor:** Gemini com *tool calling* nos endpoints do SymPy; a resposta diferencia o que veio da ferramenta do que é explicação.
4. **Corretor:** o aluno cola os passos em LaTeX → `step_checker` encontra a primeira linha onde a equivalência quebra → Gemini escreve uma dica → só depois libera a solução → cria um `ErrorCard`.
5. **Revisão SM-2:** `GET /api/errors` devolve cards com `nextReviewAt <= now()`; a nota (0–5) grava `ReviewLog` e recalcula `easeFactor`/`intervalDays`.
6. **Cola de Prova:** página com `@media print` (A4, duas colunas, fundo branco) + botão que chama `window.print()`.

---

## 9. Endpoints

**`web/` (Next.js):** somente a rota de cálculo abaixo está implementada no recorte atual; as demais representam o contrato planejado (rotas privadas exigirão sessão).

| Rota | Acesso |
| :--- | :--- |
| `POST /api/calc/[operation]` | Público, validado por Zod; concorrência local, sem cota diária implementada |
| `POST /api/tutor` | Público com cota |
| `POST /api/checker` | Público com cota; salva `ErrorCard` se logado |
| `GET / POST /api/graphs` · `GET /api/graphs/public/[slug]` | Logado / público |
| `GET / POST /api/errors` | Logado |
| `POST /api/sync` | Logado (merge do `localStorage`) |
| `GET /api/me` · `DELETE /api/me` | Logado |

**`math-engine/` (FastAPI — protegido por `X-API-Key`):**
- `POST /calc/{limit,diff,integrate,series,vector}`
- `POST /verify/{equivalence,steps}`
- `GET /health`

As rotas de cálculo e verificação declaram `X-API-Key` como `APIKeyHeader` no OpenAPI; `/health` é público. Resultados usam `exact`, `numeric`, `unknown`, `does_not_exist`, `divergent` ou `error`; erros de entrada são HTTP 422, operação inexistente 404 e falha interna 500. O motor desenvolvido na Fase 2 é chamado pela calculadora web desde a Fase 3. O navegador chama apenas o Route Handler do Next.js, sem acesso à credencial. Os endpoints de verificação existem no motor, mas ainda não são integrados a um corretor web.

---

## 10. Segurança e Robustez

- **Parser seguro:** gramática ASCII implementada sobre AST do Python, sem `eval`, `exec`, `sympify` ou `parse_expr`. O processo principal valida apenas estrutura, símbolos, aridade de funções, tamanho, profundidade, nós e expoentes; construção SymPy e cálculo acontecem no worker isolado.
- **Timeout e capacidade:** workers `multiprocessing` com contexto `spawn` (Windows), pipe consumido antes de aguardar a saída, prazo rígido, encerramento e limpeza do processo. Concorrência, tamanho da expressão, custo do AST e tamanho serializado têm limites configuráveis com tetos internos.
- **Equivalência:** resultado trivalente `true`/`false`/`null`, sem amostragem como prova. A política padrão compara funções nos domínios naturais reais; restrições de divisão, raiz, logaritmo e funções inversas são extraídas da AST antes das simplificações automáticas. Domínios multivariáveis não demonstráveis retornam inconclusivo.
- **Resultados simbólicos:** serialização distingue escalares, vetores e matrizes (`result_type`, `shape`); aproximação só é preenchida para escalar real finito. Integrais indefinidas exibem `+ C`, mantendo a primitiva em `sympy_expr`.
- **Cota diária (`AiUsage`, planejada)** por usuário/IP em tutor, corretor e cálculo, protegendo os serviços na demo aberta. O limite de concorrência atual não é rate limiting distribuído.
- **Segredos só no servidor:** o FastAPI requer `X-API-Key` para cálculo e verificação. O cliente web usa um módulo `server-only` para enviá-la. A chave não é uma restrição de origem na rede; o acesso à infraestrutura deve ser avaliado antes do deploy.
- **Saída do Gemini (planejada)** deverá ser validada com Zod.
- **Privacidade:** não logar conteúdo de expressões nem passos dos alunos; botão de excluir conta.

---

## 11. Deploy

Planejamento de produção; não houve validação de deploy nesta subfase.

- **Vercel (`web/`):** Root Directory definido como `web/`. Faz deploy a cada `git push`. Rodar `npx prisma generate` no build antes do `next build`. (`prisma.config.ts` usa fallback vazio para `DATABASE_URL_UNPOOLED` para não quebrar `prisma generate` sem DB.)
- **Render (`math-engine/`):** Root Directory `math-engine/`, Web Service Python com build `pip install -r requirements.txt` e start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Healthcheck em `/health`.
- **Cold start:** o plano gratuito do Render dorme após inatividade. Mitigação atual: erros de indisponibilidade/timeout na UI. Um estado específico de cold start e estratégias de disponibilidade são planejados, não implementados.
- **Banco:** Neon (free), com `prisma migrate deploy` executado manualmente ou no deploy usando `DATABASE_URL_UNPOOLED`.

---

## 12. Variáveis de Ambiente

Para a calculadora local, apenas `MATH_ENGINE_URL` e `MATH_ENGINE_API_KEY` são necessárias no servidor Next.js; a mesma chave deve estar no ambiente do Python. Banco, OAuth e IA são configurações reservadas aos módulos futuros. A chave é um segredo compartilhado entre os dois serviços, definido pelo desenvolvedor — não é uma chave Gemini nem exige cadastro em serviço externo.

**Configuração mínima local:**

No arquivo `web/.env.local` (crie se necessário e preserve as demais variáveis):

```env
MATH_ENGINE_URL=http://127.0.0.1:8000
MATH_ENGINE_API_KEY=chave-local-de-desenvolvimento
```

No terminal PowerShell em que o FastAPI será iniciado:

```powershell
$env:MATH_ENGINE_API_KEY = "chave-local-de-desenvolvimento"
```

No Linux/macOS, use `export MATH_ENGINE_API_KEY='chave-local-de-desenvolvimento'`. Inicie o Uvicorn nesse mesmo terminal. A variável de processo precisa ser definida novamente ao abrir outro terminal; reinicie o Next.js após alterar `web/.env.local`. Não se pressupõe que o FastAPI carregue automaticamente um arquivo `.env`. A chave de exemplo é exclusivamente local; em produção, configure uma chave aleatória forte nos ambientes do Render e da Vercel. Nunca prefixe a chave com `NEXT_PUBLIC_`, envie-a ao navegador ou versione arquivos de segredos. Apenas os templates `.env.example` devem entrar no Git. Consulte o [README](./README.md) para os comandos completos de execução.

**Configuração ampliada (inclui módulos futuros):**

**`web/.env.local`**
```env
DATABASE_URL=postgresql://...-pooler.../delhess?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://.../delhess?sslmode=require
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
AUTH_GITHUB_ID=
AUTH_GITHUB_SECRET=
IP_HASH_SALT=
GEMINI_API_KEY=
GEMINI_MODEL=
MATH_ENGINE_URL=http://127.0.0.1:8000
MATH_ENGINE_API_KEY=
```

**Ambiente do `math-engine/`** (veja `math-engine/.env.example`; exporte as variáveis no processo, conforme o README)
```env
MATH_ENGINE_API_KEY=
CALC_TIMEOUT_SECONDS=3
MAX_EXPR_LENGTH=500
MAX_EXPR_NODES=120
MAX_EXPONENT=20
MAX_CONCURRENT_WORKERS=4
MAX_RESULT_BYTES=262144
```

---

## 13. Roadmap de Construção do MVP

1. **Fase 0 — Fundação (concluída):** repositório, Neon + Prisma 7 (`prisma.config.ts` + `@prisma/adapter-neon@7`), Auth.js, configuração e infraestrutura inicial dos serviços.
2. **Fase 1 — Interface (concluída):** identidade visual, responsividade, navegação, componentes matemáticos e interfaces demonstrativas do MVP. Previews não representam funcionalidades conectadas ou implementadas no backend.
3. **Fase 2 — Motor matemático independente (concluída):** FastAPI + SymPy, schemas, parser AST seguro, solvers, isolamento com timeout, classificação de resultados, verificação conservadora de domínios e testes. Não inclui integração da calculadora web.
4. **Fase 3 — Calculadora integrada (escopo funcional básico concluído):** parser LaTeX, contratos, comunicação, cinco categorias, interface, busca e documentação implementados; testes manuais e regressões de cálculo aprovados. O build final de produção e o registro Git ainda devem ser confirmados no ambiente local. Histórico, permalink de cálculo, exportação LaTeX/SymPy, derivação implícita e passos verificáveis permanecem pendências registradas, sem antecipar sua conclusão.
5. **Fase 4 — Visual:** Estúdio de gráficos 2D/3D, permalinks e os três laboratórios, com avaliação client-side onde previsto.
6. **Fase 5 — IA verificada:** Tutor Gemini com *tool calling* para o motor, selos ✅/💬 e cota diária.
7. **Fase 6 — Corretor + Caderno de Erros:** `step_checker`, dicas, persistência e revisão SM-2.
8. **Fase 7 — Acabamento do MVP:** Pegadinhas, Formulário + Cola de Prova, Dashboard, 5–8 aulas, README com GIFs e demo no ar.

Depois do MVP, siga o [ROADMAP.md](./ROADMAP.md).

---

## 14. Riscos Técnicos

| Risco | Mitigação |
| :--- | :--- |
| Passo a passo do SymPy é limitado | Cobrir por regra o que dá; fallback rotulado **💬** |
| Equivalência indecidível ou domínio não demonstrado | Prova simbólica e comparação conservadora dos domínios naturais → `unknown`; sem amostragem numérica como prova |
| Cold start do Render | Mensagem na UI + ping opcional |
| Custo da IA em demo aberta | Cota diária (`AiUsage`) + limite de tamanho de entrada |
| Escopo crescer demais | Tudo novo vai para o `ROADMAP.md`, não para o MVP |

---

## 15. Como o Projeto Cresce (Pontos de Extensão)

| Para adicionar... | Você mexe em... |
| :--- | :--- |
| Novo tipo de cálculo | `math-engine/app/solvers/`, contratos em `web/src/lib/calculator/`, allowlist do Route Handler e interface |
| Nova simulação | Pasta nova em `web/src/app/lab/` (sem mexer no Python) |
| Nova aula / fórmula / pegadinha | Arquivo em `web/content/` |
| Nova tabela (ex.: simulados) | Novo model em `web/prisma/schema.prisma` + `prisma migrate` |
| Nova checagem da IA | Nova tool em `web/src/lib/ai.ts` apontando para `/verify/*` |
## 16. Expansão Curricular e Extensibilidade Futura

A expansão curricular é planejamento posterior ao MVP. A organização deve admitir variações entre instituições sem prender os tópicos a uma única sequência; tópicos devem usar identificadores estáveis para progresso e associação a ferramentas, com unidades de conteúdo versionadas em `web/content/`.

O catálogo futuro previsto inclui:

- **Cálculo I:** limites laterais, infinitos e no infinito; continuidade; assíntotas; teoremas de limites e continuidade; derivada da inversa; máximos e mínimos; concavidade; inflexão; otimização.
- **Cálculo II:** técnicas de integração; integrais impróprias; sólidos de revolução; sequências; séries e testes de convergência.
- **Cálculo III:** cálculo multivariável; multiplicadores de Lagrange; integrais múltiplas; campos vetoriais; teoremas de Green, Gauss e Stokes.
- **Cálculo IV e conteúdos avançados:** EDOs; sistemas diferenciais; transformadas de Laplace e Fourier; séries de Fourier; introdução às EDPs.

Ferramentas especializadas futuras podem incluir análise de convergência, visualização de sólidos e coordenadas, campos de direções, decomposição em séries e apoio a sistemas diferenciais. Devem ser módulos independentes associados a tópicos, sem concentrar toda a interação na calculadora genérica. Cada ferramenta deve declarar entradas, saídas, limites e capacidades de visualização. Usar contratos tipados e validação nas fronteiras; manter cálculos simbólicos no serviço matemático, com resultados verificáveis, e permitir visualizações no navegador quando apropriado. Novas ferramentas do tutor só devem ser adicionadas com contratos validados e origem dos resultados identificada.

Novos solvers, rotas e componentes visuais devem seguir os pontos de extensão da seção 15, favorecendo composição de capacidades pequenas e conteúdo versionado. Alterações no schema só devem ser consideradas quando existir requisito persistente que não possa ser atendido pelo conteúdo e pelos modelos existentes. Essas diretrizes não ampliam o MVP.

## 17. Pesquisa Global Contextual

A pesquisa é um recurso local e determinístico da interface, independente de IA, banco de dados e serviços externos. `web/src/lib/search/` mantém registros separados e fortemente tipados: conceitos matemáticos, módulos e funcionalidades. Cada conceito tem ID estável, nome canônico, aliases, abreviações, símbolos e, quando aplicável, um `parentId` para representar a hierarquia curricular. Cada funcionalidade tem ID estável, título, descrição curta, módulo, IDs dos conceitos relacionados, destino de navegação, ícone e disponibilidade (`available`, `preview` ou `planned`). Os termos de um conceito são registrados uma vez e compartilhados por todas as funcionalidades associadas; não se devem criar combinações manuais de frases pesquisáveis para cada ferramenta.

O mecanismo percorre etapas determinísticas: nome canônico exato, alias exato, prefixo para autocomplete, combinação de palavras relevantes e, por último, tolerância conservadora a erros com Fuse.js sobre o catálogo de conceitos. O Fuse é auxiliar e não indexa descrições genéricas de funcionalidades; há fallback separado sobre títulos quando nenhum conceito corresponde. Uma correspondência precisa de conceito é expandida apenas aos subconceitos relacionados na hierarquia, e os resultados vêm exclusivamente de funcionalidades associadas a esses IDs; a lista não é preenchida com conceitos alheios. Quando não há correspondência confiável, a pesquisa retorna estado vazio. Normalização ignora capitalização, acentos e espaços excedentes.

A interface agrupa resultados por módulo e sempre exibe a disponibilidade. Destinos são declarados com rota e parâmetros tipados e devem apontar somente para rotas existentes. Operações implementadas da calculadora são `available` e usam destinos `/calculator?tool=<id>` definidos em `calculator/navigation.ts`. O identificador seleciona uma operação/modalidade permitida; entradas inválidas retornam à calculadora padrão, sem interpretar LaTeX da URL. O estado dos cálculos atuais não é persistido pela busca. Os demais módulos continuam com estados de preview ou planejado, sem simular operação nem criar links quebrados. Novos conceitos e funcionalidades entram nos registros modulares e se conectam por IDs, sem alterações no mecanismo central. Testes de regressão cobrem relevância, exclusão de falsos positivos, aliases, acentos, typos, estados e destinos.

A mesma experiência é usada no Hero e na área interna. A pesquisa global abre por botão e por Ctrl+K/Cmd+K; o atalho não intercepta edição em inputs, áreas de texto, conteúdo editável ou MathLive. O diálogo mantém foco modal e suporte a setas, Enter e Esc. Novos registros são adicionados aos módulos do catálogo sem alterar o mecanismo de pesquisa.


---

## 18. Calculadora integrada — contrato e limites da Fase 3

### 18.1 Camadas e responsabilidades

| Arquivo | Responsabilidade |
| :--- | :--- |
| `web/src/components/calculator/CalculatorPreview.tsx` | Parâmetros por operação, MathLive, seletores, responsividade, estado visual e renderização KaTeX |
| `web/src/lib/calculator/latex-parser.ts` | Tokenização e precedência; converte subconjunto de LaTeX para ASCII sem simplificar expressões |
| `web/src/lib/calculator/explicit-operator.ts` | Reconhece notação explícita de derivadas, limites e integrais simples, duplas e triplas iteradas |
| `web/src/lib/calculator/integral-editor.ts` | Sincroniza modalidade, limites e variáveis; inicia um rascunho vazio e promove os atalhos simples → dupla → tripla |
| `web/src/lib/calculator/vector-display.ts` | Produz as formas de vetor linha e coluna a partir do LaTeX do motor, preservando a Hessiana |
| `web/src/lib/calculator/build-payload.ts` | Monta parâmetros por operação, rejeita combinações inválidas |
| `web/src/lib/calculator/contracts.ts` | Schemas Zod estritos de entrada e resposta |
| `web/src/lib/calculator/use-calculator.ts` | Loading, erro, resultado e cancelamento; invalida resultado ao editar |
| `web/src/lib/math-engine-client.ts` | Fetch servidor-a-servidor, chave privada, timeout, limite de resposta e validação |
| `web/src/app/api/calc/[operation]/route.ts` | Endpoint público, allowlist, JSON limitado e tratamento de erros |
| `web/src/lib/calculator/navigation.ts` | Presets de navegação por categoria/modalidade (sem expressão arbitrária na URL) |

### 18.2 Entrada matemática

O frontend suporta frações, potências, multiplicação implícita e explícita, agrupamentos, sinais, raiz quadrada, valor absoluto, funções trigonométricas/inversas/hiperbólicas, logaritmos e algumas constantes (pi, e, infinito), decimais e tuplas planas de 2–3 componentes. A vírgula decimal é aceita no nível superior; dentro de parênteses ela separa componentes. A gramática ASCII do motor e o subconjunto LaTeX do frontend são contratos distintos: não se assume suporte integral a todos os comandos do MathLive.

Notação explícita aceita derivadas comuns/parciais com diferencial e função entre parênteses, limites com subscrito incluindo lado e integrais simples ou múltiplas iteradas com diferenciais correspondentes. Integrais duplas e triplas reconhecem os limites em ordem interna → externa, sincronizam dimensão e variáveis e rejeitam diferenciais ausentes ou repetidos. A região de uma notação compacta não é convertida automaticamente em limites de integração; os intervalos devem ser informados separadamente. Ao editar parâmetros após uma notação reconhecida, a interface mantém a função e substitui o operador explícito pelo modo estruturado.

Os atalhos de integral começam com um novo rascunho vazio; cliques consecutivos promovem definida → dupla → tripla, acrescentando variáveis distintas e preservando apenas os valores já preenchidos nesse rascunho. Após calcular, limpar ou trocar a operação, o próximo atalho inicia um novo ciclo. Frações e potências incompletas, placeholders e campos vazios têm mensagens de validação; divisão por zero literal (inclusive fração sem chaves serializada pelo MathLive) é distinguida de denominador ausente.

Operações de campo vetorial continuam estruturadas por campos. Integrais de contorno, somatório genérico, operadores vetoriais arbitrários, raízes de índice diferente de 2, matrizes de entrada e equações implícitas não são suportados por esse parser.

### 18.3 Operações e estados

| Rota web | Parâmetros relevantes |
| :--- | :--- |
| `POST /api/calc/diff` | `expression`, `variable`, `order` de 1 a 8 (parcial em relação à variável indicada) |
| `POST /api/calc/limit` | `expression`, `variable`, `point`, `direction` (`+-`, `+`, `-`); omitir direção em infinito |
| `POST /api/calc/integrate` | `expression`, `variable`; par `point_a`/`point_b` ou `bounds` de 2–3 tuplas, em ordem interna → externa |
| `POST /api/calc/series` | `expression`, `variable`, `point` (centro), `n` de 0 a 12 |
| `POST /api/calc/vector` | `expression` escalar ou tupla de componentes, `operation` (`gradient`, `hessian`, `divergence`, `curl`), `variables` ordenadas e distintas; curl somente 3D |

Estados do motor:

- `exact`: valor simbólico determinado (pode ser infinito); em séries, verificar a informação de truncamento/resto.
- `numeric`: previsto no contrato; sem fallback numérico implementado.
- `does_not_exist`: limite comprovadamente inexistente.
- `divergent`: integral divergente.
- `unknown`: resultado matemático inconclusivo.
- `error`: erro representado no contrato de cálculo.

A UI apresenta `result_latex`, aproximações fornecidas para escalares reais finitos, avisos e metadados selecionados. Gradiente e rotacional exibem vetor linha e vetor coluna quando o formato retornado permite a conversão segura, sem refazer o cálculo; a Hessiana mantém a forma matricial. `sympy_expr`, `result_type`, `shape` e `steps` integram o contrato, mas não implicam exportação, cópia ou passos de resolução disponíveis na interface.

### 18.4 Fronteira HTTP

- Expressão convertida: até 500 caracteres; textos de parâmetros até 100 caracteres; variáveis de uma letra minúscula ou `theta`/`phi`.
- Corpo JSON: até 8 KiB, inclusive via stream sem Content-Length. Resposta do motor: até 256 KiB.
- Timeout do cliente: 34 segundos; timeout do worker Python configurável, padrão 3 segundos, teto descrito no README do motor.
- Controle de até 12 cálculos em andamento por instância Next.js via contador local e verificação antes da leitura do corpo. Não é proteção distribuída; a aquisição concorrente durante leitura do corpo ainda merece teste de carga na validação.
- Não há retry automático de POST. Operação inexistente → 404; JSON inválido → 400; mídia incompatível → 415; corpo muito grande → 413; parâmetros inválidos → 422; capacidade local → 429; indisponibilidade/configuração → 503; timeout → 504; erros de contrato/upstream → 502; falhas internas → 500. Cancelamento do fetch pode produzir 499.
- URL e chave do motor vêm apenas do ambiente do servidor. Cotas, autenticação de usuário e persistência não entram neste fluxo.

### 18.5 Validação e limites da entrega

A calculadora conectada foi validada manualmente pelo desenvolvedor nas cinco categorias, nos atalhos de pesquisa, na interface e nos casos de erro. O motor independente passou anteriormente por 48 testes Python; não foi alterado nos ajustes finais da Fase 3. Após as correções finais, 75 testes de lógica (parser, payloads, atalhos de integral e formas de vetor) passaram no ambiente de revisão sem as dependências completas do Next.js. Isso não substitui a suíte completa, os testes de contrato/API, o lint, o typecheck ou o build de produção no repositório local. O resultado do build final ainda precisa ser registrado.

O encerramento funcional da Fase 3 é limitado à calculadora básica integrada. Permalink completo, histórico, exportação LaTeX/SymPy, passos verificáveis e derivação implícita permanecem expressamente registrados no [ROADMAP.md](./ROADMAP.md). Não há fallback numérico, geração de passos ou integração do Corretor neste estágio.
