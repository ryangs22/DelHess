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
3. A interface sempre rotula a origem: **✅ verificado pelo SymPy** ou **💬 explicação da IA**.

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
| **Testes** | `pytest` (só no motor matemático) | ~10–15 testes provando a promessa "sem alucinação". |
| **Deploy** | Vercel (`web/`) + Render (`math-engine/`) | Deploy automático por `git push`. Sem Docker, sem Redis, sem CI externo. |

---

## 4. Visão Geral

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
│   │   ├── components/               # math/, visual-3d/, visual-2d/, ui/
│   │   └── lib/
│   │       ├── ai.ts                 # Prompts + tools (SymPy) + cliente Gemini
│   │       ├── math-api.ts           # Fetch tipado para o math-engine
│   │       ├── usage.ts              # Cota diária (AiUsage)
│   │       ├── schemas.ts            # Zod
│   │       ├── sm2.ts
│   │       └── prisma.ts             # PrismaClient + PrismaNeon({ connectionString })
│   └── package.json
│
├── math-engine/                      # Microserviço Python stateless (só SymPy)
│   ├── app/
│   │   ├── main.py                   # Rotas + checagem de X-API-Key
│   │   ├── schemas.py                # Pydantic
│   │   ├── safe_parser.py            # LaTeX/ASCII -> SymPy com whitelist
│   │   ├── runner.py                 # Execução em subprocesso com timeout real
│   │   ├── solvers/                  # limits, derivatives, integrals, series, vector_calc
│   │   ├── steps/                    # Geradores de passos por regra
│   │   └── verification/             # equivalence.py, step_checker.py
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

1. **Calculadora:** MathLive → LaTeX → `POST /api/calc/[op]` (Zod + cota) → `math-engine/` → `safe_parser` → `runner` (subprocesso com timeout) → SymPy → JSON `{ status, operation, result_latex, sympy_expr, approx_value, steps, warnings, error, meta }` → KaTeX com selo **✅** / **⚠️ numérico** / **❓ unknown**.
2. **Passos:** o SymPy não entrega passos prontos para tudo. Estratégia:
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

**`web/` (Next.js — todos validados com Zod; privados exigem sessão):**

| Rota | Acesso |
| :--- | :--- |
| `POST /api/calc/[op]` | Público (cota IP) / logado (cota maior) |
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

As rotas de cálculo e verificação declaram `X-API-Key` como `APIKeyHeader` no OpenAPI; `/health` é público. Resultados usam `exact`, `numeric`, `unknown`, `does_not_exist`, `divergent` ou `error`; erros de entrada são HTTP 422, operação inexistente 404 e falha interna 500. O motor da Fase 2 não está integrado à calculadora web; isso permanece na Fase 3.

Na Fase 2, o serviço é implementado e validado de forma independente; as interfaces web demonstrativas da Fase 1 não chamam essas rotas. A Fase 3 conecta a calculadora ao motor.

---

## 10. Segurança e Robustez

- **Parser seguro:** gramática ASCII implementada sobre AST do Python, sem `eval`, `exec`, `sympify` ou `parse_expr`. O processo principal valida apenas estrutura, símbolos, aridade de funções, tamanho, profundidade, nós e expoentes; construção SymPy e cálculo acontecem no worker isolado.
- **Timeout e capacidade:** workers `multiprocessing` com contexto `spawn` (Windows), pipe consumido antes de aguardar a saída, prazo rígido, encerramento e limpeza do processo. Concorrência, tamanho da expressão, custo do AST e tamanho serializado têm limites configuráveis com tetos internos.
- **Equivalência:** resultado trivalente `true`/`false`/`null`, sem amostragem como prova. A política padrão compara funções nos domínios naturais reais; restrições de divisão, raiz, logaritmo e funções inversas são extraídas da AST antes das simplificações automáticas. Domínios multivariáveis não demonstráveis retornam inconclusivo.
- **Resultados simbólicos:** serialização distingue escalares, vetores e matrizes (`result_type`, `shape`); aproximação só é preenchida para escalar real finito. Integrais indefinidas exibem `+ C`, mantendo a primitiva em `sympy_expr`.
- **Cota diária (`AiUsage`)** por usuário/IP em tutor, corretor e cálculo, protegendo a chave do Gemini na demo aberta.
- **Segredos só no servidor:** o FastAPI aceita apenas chamadas servidor-a-servidor vindas do Next.js com `X-API-Key`.
- **Saída do Gemini** sempre validada com Zod.
- **Privacidade:** não logar conteúdo de expressões nem passos dos alunos; botão de excluir conta.

---

## 11. Deploy

- **Vercel (`web/`):** Root Directory definido como `web/`. Faz deploy a cada `git push`. Rodar `npx prisma generate` no build antes do `next build`. (`prisma.config.ts` usa fallback vazio para `DATABASE_URL_UNPOOLED` para não quebrar `prisma generate` sem DB.)
- **Render (`math-engine/`):** Root Directory `math-engine/`, Web Service Python com build `pip install -r requirements.txt` e start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Healthcheck em `/health`.
- **Cold start:** o plano gratuito do Render dorme após inatividade. Mitigações: estado *"acordando o motor…"* na UI e, opcionalmente, um ping gratuito (`cron-job.org`) em `/health`.
- **Banco:** Neon (free), com `prisma migrate deploy` executado manualmente ou no deploy usando `DATABASE_URL_UNPOOLED`.

---

## 12. Variáveis de Ambiente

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
MATH_ENGINE_URL=http://localhost:8000
MATH_ENGINE_API_KEY=
```

**`math-engine/.env`**
```env
MATH_ENGINE_API_KEY=
CALC_TIMEOUT_SECONDS=3
MAX_EXPR_LENGTH=500
```

---

## 13. Roadmap de Construção do MVP

1. **Fase 0 — Fundação (concluída):** repositório, Neon + Prisma 7 (`prisma.config.ts` + `@prisma/adapter-neon@7`), Auth.js, configuração e infraestrutura inicial dos serviços.
2. **Fase 1 — Interface (concluída):** identidade visual, responsividade, navegação, componentes matemáticos e interfaces demonstrativas do MVP. Previews não representam funcionalidades conectadas ou implementadas no backend.
3. **Fase 2 — Motor matemático independente (concluída):** FastAPI + SymPy, schemas, parser AST seguro, solvers, isolamento com timeout, classificação de resultados, verificação conservadora de domínios e testes. Não inclui integração da calculadora web.
4. **Fase 3 — Calculadora integrada:** conectar MathLive/KaTeX ao serviço, contratos da API web, histórico e apresentação de resultados/etapas; preservar resultados exatos, estados `unknown` e rótulos de verificação.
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
| Novo tipo de cálculo | `math-engine/app/solvers/` + um caso em `web/src/app/api/calc/[op]` |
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

O mecanismo percorre etapas determinísticas: nome canônico exato, alias exato, prefixo para autocomplete, combinação de palavras relevantes e, por último, tolerância conservadora a erros com Fuse.js sobre o catálogo de conceitos. O Fuse é auxiliar e não indexa descrições genéricas de funcionalidades. Uma correspondência precisa de conceito é expandida apenas aos subconceitos relacionados na hierarquia, e os resultados vêm exclusivamente de funcionalidades associadas a esses IDs; a lista não é preenchida com conceitos alheios. Quando não há correspondência confiável, a pesquisa retorna estado vazio. Normalização ignora capitalização, acentos e espaços excedentes.

A interface agrupa resultados por módulo e sempre exibe a disponibilidade. Destinos são declarados com rota e parâmetros tipados e devem apontar somente para rotas existentes. Operações sem contrato real levam à tela identificada como preview; itens planejados podem ser encontrados, mas não podem simular operação nem criar links quebrados. Novos conceitos e funcionalidades entram nos registros modulares e se conectam por IDs, sem alterações no mecanismo central. Testes de regressão cobrem relevância, exclusão de falsos positivos, aliases, acentos, typos, estados e destinos.

A mesma experiência é usada no Hero e na área autenticada/interna. A pesquisa global abre por botão e por Ctrl+K/Cmd+K; o atalho não intercepta edição em inputs, áreas de texto, conteúdo editável ou MathLive. O diálogo mantém foco modal e suporte a setas, Enter e Esc. Novos registros são adicionados aos módulos do catálogo sem alterar o mecanismo de pesquisa.
