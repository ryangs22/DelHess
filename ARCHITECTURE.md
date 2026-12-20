# ARCHITECTURE.md — DelHess

> Plataforma Full Stack de Cálculo 1 ao 4 que une **motor simbólico exato (SymPy)**, **visualização 2D/3D interativa** e **IA pedagógica (Gemini)** — sem alucinações algébricas e com infraestrutura simples de manter e publicar.

*(Nomes reservados para eventual rebrand futuro: `L∇place`, `∂irac`, `FOURIΣR`, `|H|essian`, `∫tokes`.)*

---

## 1. Princípio Central

> **A IA explica, adapta e gera enunciados. O motor simbólico (`SymPy`) calcula, valida e prova.**

Toda derivada, integral, limite, classificação de ponto crítico, troca de coordenadas ou gabarito de exercício passa pelo `SymPy` no back-end antes de chegar ao aluno.

---

## 2. Stack Tecnológica

| Camada | Tecnologia | Papel |
| :--- | :--- | :--- |
| **Frontend & Rotas de API** | Next.js (App Router) + React + TypeScript | Interface, páginas de Cálculo 1–4, auth, chamadas à IA e ponte com o back-end Python. |
| **Estilização & UI** | Tailwind CSS + shadcn/ui | Interface dark minimalista focada em legibilidade de equações e gráficos. |
| **Matemática na UI** | KaTeX + MathLive | Renderização rápida de LaTeX e teclado visual de símbolos (`∫`, `∂`, `∇`, `∑`, `lim`). |
| **Gráficos 2D / 3D** | Mafs (ou Canvas 2D) + Three.js / React Three Fiber | Laboratórios de intuição, superfícies 3D, planos tangentes, campos vetoriais e sólidos. |
| **Backend Matemático** | Python + FastAPI + SymPy + NumPy + SciPy | Cálculos simbólicos exatos, verificação passo a passo, troca de coordenadas e malhas 3D. |
| **IA (Texto + Visão)** | Gemini API + Vercel AI SDK | Tutor contextual com *tool calling* no `SymPy`, leitura de foto de rascunho em memória e geração de enunciados. |
| **Banco de Dados & ORM** | PostgreSQL (Neon) + Prisma ORM | Ementas, tópicos, gráficos salvos, histórico de exercícios, flashcards e progresso. |
| **Exportação PDF** | CSS `@media print` + `window.print()` | Geração de Cola de Prova (A4) e Simulados com KaTeX nítido, sem serviços extras. |
| **Deploy** | Vercel (`frontend`) + Render (`backend`) | Deploy automático direto pelo `git push` no GitHub. |

---

## 3. Como as Peças Conversam

```text
                    ┌──────────────────────────────┐
                    │      Navegador (Usuário)     │
                    │ KaTeX · MathLive · Three.js  │
                    │        Mafs / Canvas         │
                    └──────────────┬───────────────┘
                                   │ HTTPS
                                   ▼
                 ┌──────────────────────────────────┐
                 │     frontend/ (Next.js / Vercel) │
                 │  • Páginas C1–C4 e Labs 2D/3D    │
                 │  • Auth simples + Prisma         │
                 │  • Route Handlers (/api/*)       │
                 │  • Chamadas ao Gemini (AI SDK)   │
                 └──┬──────────────┬─────────────┬──┘
                    │              │             │
              Prisma│     JSON/HTTP│    AI SDK   │ (foto enviada só
                    ▼              ▼             ▼  em memória p/ OCR)
           ┌─────────────┐  ┌─────────────┐  ┌──────────┐
           │ PostgreSQL  │  │  backend/   │  │  Gemini  │
           │   (Neon)    │  │  FastAPI +  │  │  Text +  │
           │             │  │   SymPy     │  │  Vision  │
           └─────────────┘  │  (Render)   │  └──────────┘
                            └─────────────┘
```

**Decisões simples que evitam dor de cabeça:**
- **Acesso aberto para demonstração:** Calculadora, Gráficos, Laboratório, Formulário e Pegadinhas funcionam sem login. Login só é pedido para salvar gráficos, progresso, simulados e caderno de erros.
- **Sem armazenamento de fotos:** no corretor *"Onde Eu Errei?"*, a foto do caderno vai direto na requisição para o Gemini Vision em memória. O banco guarda apenas o LaTeX transcrito e o diagnóstico.
- **Sem Redis / Filas / Containers:** cache leve em memória no Python (`functools.lru_cache`) cobre expressões repetidas, e um timeout simples protege o servidor caso o usuário digite uma integral pesada.

---

## 4. Estrutura de Pastas

Mesmo padrão enxuto `frontend/` + `backend/`:

```text
DelHess/
├── frontend/                         # Next.js (App Router) + Prisma
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts                   # Conteúdo inicial C1–C4, fórmulas e contraexemplos
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx              # Landing page com mini-demo 3D
│   │   │   ├── (auth)/               # Login e cadastro
│   │   │   ├── learn/                # Trilhas C1–C4 com ordem de blocos flexível
│   │   │   │   └── [moduleSlug]/[topicSlug]/
│   │   │   ├── grapher/              # Estúdio de gráficos 2D & 3D (+ /grapher/[shareId])
│   │   │   ├── lab/                  # Laboratório de Intuição Visual
│   │   │   │   ├── epsilon-delta/
│   │   │   │   ├── riemann/
│   │   │   │   ├── taylor/
│   │   │   │   ├── gradient-3d/
│   │   │   │   ├── vector-fields/    # Divergente, rotacional, Green, Stokes, Gauss
│   │   │   │   └── slope-fields/     # Campos de direções de EDOs
│   │   │   ├── regions-3d/           # Sólidos de integração & troca de coordenadas
│   │   │   ├── calculator/           # Calculadora simbólica + Comparador de Métodos
│   │   │   ├── tutor/                # Chat com IA ancorado no SymPy
│   │   │   ├── checker/              # Corretor "Onde Eu Errei?" (digitado ou foto)
│   │   │   ├── practice/             # Gerador de exercícios verificados
│   │   │   ├── exams/                # Modo Simulado (P1 / P2 / P3)
│   │   │   ├── counterexamples/      # Mural de Pegadinhas & Contraexemplos
│   │   │   ├── prerequisites/        # Árvore de Pré-Requisitos (Diagnóstico)
│   │   │   ├── formulas/             # Formulário Vivo + Cola de Prova (PDF via print)
│   │   │   ├── errors/               # Caderno de Erros & Flashcards (SM-2)
│   │   │   ├── applications/         # "Pra Que Serve Isso?" (Mundo Real)
│   │   │   └── api/                  # Proxy p/ FastAPI, chat Gemini, OCR, CRUD Prisma
│   │   ├── components/
│   │   │   ├── math/                 # MathInput (MathLive), MathText (KaTeX), StepTree
│   │   │   ├── visual-3d/            # Superfícies, planos tangentes, campos, sólidos
│   │   │   ├── visual-2d/            # Gráficos interativos e sliders
│   │   │   └── ui/                   # Componentes shadcn/ui
│   │   └── lib/
│   │       ├── ai.ts                 # Prompts, tools (SymPy) e cliente Gemini
│   │       ├── math-api.ts           # Fetch tipado para o backend FastAPI
│   │       ├── sm2.ts                # Revisão espaçada dos flashcards
│   │       └── prisma.ts             # Cliente Prisma singleton
│   ├── .env.local
│   └── package.json
│
├── backend/                          # Python + FastAPI + SymPy
│   ├── app/
│   │   ├── main.py                   # Rotas FastAPI, CORS e healthcheck
│   │   ├── safe_parser.py            # Conversão segura LaTeX -> SymPy (com limites)
│   │   ├── solvers/
│   │   │   ├── limits.py             # Limites 1D, laterais e caminhos 2D
│   │   │   ├── derivatives.py        # Simples, implícita, parcial, grad, Hessiana, Jacobiana
│   │   │   ├── integrals.py          # Integrais + Comparador de Métodos
│   │   │   ├── series.py             # Taylor/Maclaurin e testes de convergência
│   │   │   ├── odes.py               # EDOs básicas e Transformada de Laplace
│   │   │   └── vector_calc.py        # Divergente, rotacional e campos conservativos
│   │   ├── geometry/
│   │   │   ├── surface_sampler.py    # Pontos da malha 3D e curvas de nível
│   │   │   └── region_converter.py   # Cartesianas <-> Cilíndricas <-> Esféricas + Fubini
│   │   ├── verification/
│   │   │   ├── equivalence.py        # Testa se duas expressões são equivalentes
│   │   │   └── step_checker.py       # Detecta a primeira linha errada da resolução
│   │   └── schemas.py                # Modelos Pydantic
│   ├── .env
│   └── requirements.txt
│
├── .gitignore
├── ARCHITECTURE.md
└── README.md
```

---

## 5. Modelagem de Dados (PostgreSQL + Prisma)

Enxuta e direta ao ponto:

- **`User`** — `id`, `name`, `email`, `passwordHash` (ou provider OAuth), `syllabusPreset` (ex.: `UFAL_ENG`, `VETORIAL_NO_4`, `CUSTOM`), `moduleOrderJson` (reorganiza blocos entre C1–C4), `createdAt`
- **`Topic`** — `id`, `block` (`LIMITES`, `DERIVADAS`, `INTEGRAIS`, `SERIES`, `PARCIAIS`, `MULTIPLAS`, `VETORIAL`, `EDOS`, `LAPLACE_FOURIER`), `slug`, `title`, `contentMdx`, `labPreset`, `prerequisiteSlugs[]`, `orderIndex`
- **`UserTopicProgress`** — `userId`, `topicId`, `status` (`NOT_STARTED` | `IN_PROGRESS` | `MASTERED`), `updatedAt`
- **`Formula`** — `id`, `block`, `category`, `label`, `latex`, `conditions`, `exampleLatex` (favoritos ficam em `UserFormulaBookmark`)
- **`Counterexample`** — `id`, `block`, `slug`, `title`, `trapStatement`, `whyItFails`, `latexExample`, `plotConfigJson`
- **`SavedGraph`** — `id`, `userId`, `shareSlug`, `mode` (`2D` | `3D` | `VECTOR` | `REGION_3D`), `title`, `sceneJson`, `isPublic`, `createdAt`
- **`Exercise`** — `id`, `topicId`, `difficulty`, `statementMd`, `expectedLatex`, `stepSolutionJson`, `source` (`CURATED` | `AI_VERIFIED`)
- **`ExerciseAttempt`** — `id`, `userId`, `exerciseId`, `submittedLatex`, `isCorrect`, `errorCategory`, `createdAt`
- **`ErrorCard`** — `id`, `userId`, `topicId`, `errorCategory` (`SINAL` | `REGRA` | `CONCEITO` | `LIMITES` | `JACOBIANO` | `ALGEBRA`), `promptLatex`, `hintMd`, `solutionMd`, `easeFactor`, `intervalDays`, `nextReviewAt`
- **`MockExam`** — `id`, `userId`, `title`, `durationMin`, `questionsJson`, `answersJson`, `score`, `status`, `createdAt`

---

## 6. Fluxos Principais

1. **Calculadora & Comparador de Métodos:** o front envia o LaTeX para `/api/calc` → Next.js repassa ao FastAPI → `safe_parser.py` valida a expressão → `SymPy` resolve (testando estratégias como *Substituição*, *Por Partes* e *Frações Parciais* em integrais) → devolve passos estruturados em JSON para renderizar com KaTeX.
2. **Tutor IA ancorado no SymPy:** o aluno pergunta algo sobre o tópico ou gráfico aberto → o Gemini usa *tool calling* chamando os endpoints do `SymPy` sempre que precisa calcular algo → recebe o resultado exato e devolve a explicação em linguagem simples.
3. **Corretor "Onde Eu Errei?":**
   - Se digitado: linhas vão direto pro `step_checker.py`.
   - Se foto: imagem vai no `FormData` pro `/api/checker`, o Gemini Vision só **transcreve** as linhas para LaTeX (o aluno pode corrigir se a letra saiu errada), o `SymPy` checa linha a linha onde a igualdade quebrou e o Gemini devolve primeiro uma **dica** antes de liberar a solução completa.
4. **Gerador de Exercícios Verificados:** Gemini cria enunciado + gabarito sugerido → FastAPI resolve independentemente no `SymPy` → se bater, exibe e salva em `Exercise` para reaproveitar; se divergir, tenta mais uma vez ou cai num exercício curado do banco.
5. **Cola de Prova & Simulado em PDF:** página formatada com `@media print` (duas colunas compactas em A4, fundo branco, KaTeX nítido) e botão *Exportar PDF* chamando `window.print()`.

---

## 7. Endpoints Principais

### Next.js (`frontend/src/app/api/*`)
| Rota | O que faz |
| :--- | :--- |
| `POST /api/calc/[op]` | Repassa `limit`, `diff`, `integrate`, `series`, `ode`, `vector` ao FastAPI. |
| `POST /api/geometry/[op]` | Malhas 3D (`surface`) e troca de coordenadas (`region-convert`). |
| `POST /api/tutor` | Chat streaming com Gemini + *tool calling* no `SymPy`. |
| `POST /api/checker` | Recebe passos ou foto (`FormData`), transcreve e verifica linha a linha. |
| `POST /api/practice/generate` | Gera exercícios verificados pelo `SymPy`. |
| `POST /api/practice/attempt` | Avalia resposta, atualiza progresso/diagnóstico e cria `ErrorCard` se errar. |
| `GET / POST /api/graphs` | Lista e salva cenas 2D/3D compartilháveis. |
| `GET / POST /api/exams` | Cria simulados e calcula nota parcial. |
| `GET / POST /api/errors` | Fila e revisão dos flashcards (SM-2). |

### FastAPI (`backend/app/main.py`)
- `POST /calc/limit`, `/calc/diff`, `/calc/integrate`, `/calc/series`, `/calc/ode`, `/calc/vector`
- `POST /geometry/surface`, `/geometry/region-convert`
- `POST /verify/equivalence`, `/verify/steps`
- `GET /health`

---

## 8. Cuidados Práticos (Sem Complicação)

- **Não usar `eval()` ou `sympify()` aberto:** o `safe_parser.py` aceita só funções matemáticas permitidas (`sin`, `cos`, `exp`, `log`, `sqrt` etc.) e barra strings/expoentes absurdos.
- **Timeout simples:** evitar que uma integral sem solução trava o servidor (se passar de ~3s, retorna aviso ou aproximação numérica com `SciPy`).
- **CORS + chave simples:** FastAPI aceita requisições da URL da Vercel e checa um header simples `X-API-Key` configurado nas variáveis de ambiente.

---

## 9. Variáveis de Ambiente

**`frontend/.env.local`**
```env
DATABASE_URL=postgresql://user:pass@host/delhess?sslmode=require
AUTH_SECRET=
GEMINI_API_KEY=
MATH_ENGINE_URL=http://localhost:8000
MATH_ENGINE_API_KEY=
```

**`backend/.env`**
```env
FRONTEND_URL=http://localhost:3000
MATH_ENGINE_API_KEY=
```

---

## 10. Roadmap em Ordem de Prioridade (Pra Ter Resultado Rápido)

1. **Fase 1 — MVP Funcional:** `backend/` com FastAPI + SymPy (limites, derivadas, parciais, Hessiana, integrais) + `frontend/` com Calculadora (MathLive + KaTeX) e primeiras aulas de Cálculo 1.
2. **Fase 2 — Parte Visual (o que mais chama atenção no portfólio):** Estúdio 2D/3D com Three.js/R3F e Laboratório de Intuição Visual ($\varepsilon\text{-}\delta$, Riemann, Taylor, Gradiente 3D, Fluxo/Rotacional e Campo de Direções).
3. **Fase 3 — IA Verificada:** Tutor contextual com Gemini + *tool calling*, Comparador de Métodos, Gerador de Exercícios Verificados e Corretor *"Onde Eu Errei?"* (digitado e depois foto em memória).
4. **Fase 4 — Completo de C1 a C4:** Regiões 3D & Troca de Coordenadas, Ementa Flexível, Mural de Pegadinhas, Árvore de Pré-Requisitos, Formulário com PDF via `@media print`, Caderno de Erros SM-2, Modo Simulado e demos *"Pra Que Serve Isso?"*.