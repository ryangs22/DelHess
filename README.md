<div align="center">

<br/>

# ∇ DelHess ∇
### *Do limite ao campo vetorial — entenda Cálculo sem alucinações*

<br/>

> **DelHess** é uma plataforma de estudo de Cálculo 1 a 4 em desenvolvimento, com **motor simbólico (SymPy)** e calculadora integrada. **Visualização 2D/3D interativa** e **IA tutora (Gemini)** fazem parte do MVP planejado.
>
> **Regra de ouro:** *a IA explica — o motor simbólico calcula, valida e prova.*

<br/>

![Stack](https://img.shields.io/badge/Web-Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Stack](https://img.shields.io/badge/Linguagem-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=3178C6)
![Stack](https://img.shields.io/badge/Estilo-Tailwind_CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Stack](https://img.shields.io/badge/3D-Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Stack](https://img.shields.io/badge/Math_Engine-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=009688)
![Stack](https://img.shields.io/badge/CAS-SymPy-2E9E5B?style=for-the-badge&logo=sympy&logoColor=2E9E5B)
![Stack](https://img.shields.io/badge/Banco-Neon_(PostgreSQL)-00E599?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDBFNTk5IiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI%2BPGVsbGlwc2UgY3g9IjEyIiBjeT0iNSIgcng9IjkiIHJ5PSIzIi8%2BPHBhdGggZD0iTTIxIDEyYzAgMS42Ni00IDMtOSAzcy05LTEuMzQtOS0zIi8%2BPHBhdGggZD0iTTMgNXYxNGMwIDEuNjYgNCAzIDkgM3M5LTEuMzQgOS0zVjUiLz48L3N2Zz4=)
![Stack](https://img.shields.io/badge/ORM-Prisma_7-5A67D8?style=for-the-badge&logo=prisma&logoColor=5A67D8)
![Stack](https://img.shields.io/badge/IA-Gemini-4285F4?style=for-the-badge&logo=googlegemini&logoColor=4285F4)

<br/>

📐 [Arquitetura](./ARCHITECTURE.md) · 🗺️ [Roadmap](./ROADMAP.md) · 🗄️ [Schema](./web/prisma/schema.prisma)

<!-- Adicionar GIFs: calculadora, gráfico 3D, corretor -->

</div>

---

## 💡 Por que o DelHess existe

IAs generativas erram conta. Em Cálculo, um sinal trocado invalida a questão inteira — e o aluno muitas vezes nem percebe. No **DelHess**, os cálculos da calculadora passam pelo **SymPy**. O projeto distingue resultados exatos, estados inconclusivos e, futuramente, explicações didáticas da IA:

- **✅ Resultado exato:** resultado determinado simbolicamente pelo motor, sem afirmar que há uma demonstração passo a passo.
- **💬 Explicação da IA (planejada):** linguagem didática; não substitui prova matemática.

---

<div align="center">

## 🛠️ Stack Tecnológica

Stack atual e planejada para o MVP. Os módulos 2D/3D, Auth, IA e deploy ainda não estão validados como entregues.

| Camada | Tecnologia |
| :--- | :--- |
| **Web & API (`web/`)** | Next.js 16 (App Router) + React + TypeScript + Tailwind CSS + shadcn/ui |
| **Matemática na UI** | KaTeX + MathLive |
| **Visualização 2D / 3D** | Mafs / Canvas 2D + Three.js (React Three Fiber) |
| **Motor Matemático (`math-engine/`)** | FastAPI + SymPy |
| **Auth** | Auth.js v5 (`next-auth@beta`) — Google/GitHub + e-mail/senha |
| **Banco de Dados & ORM** | PostgreSQL (Neon) + Prisma ORM 7 (`@prisma/adapter-neon@7`) |
| **IA** | Gemini API + Vercel AI SDK |
| **Deploy** | Vercel (`web/`) + Render (`math-engine/`) |

</div>

## ✨ Funcionalidades (MVP)

O motor independente (Fase 2) e a integração da calculadora (Fase 3.1–3.4) estão implementados. A Fase 3.5 atualiza documentação e busca; a validação final (3.6) ainda está pendente. Os demais módulos abaixo descrevem o escopo planejado do MVP, não funcionalidades já conectadas.

**1. 🧮 Calculadora Simbólica (`/calculator`) — integração implementada:**

| Operação | Cobertura atual |
| :--- | :--- |
| Derivadas | Comuns e parciais em relação a uma variável, ordem 1–8 |
| Limites | Bilaterais, laterais e no infinito |
| Integrais | Indefinidas, definidas, duplas e triplas iteradas |
| Séries | Taylor e Maclaurin regulares, grau 0–12 |
| Vetorial | Gradiente, Hessiana e divergente em 2D/3D; rotacional em 3D |

Entrada visual via MathLive; os parâmetros estruturados são convertidos em payloads validados pelo Next.js e enviados ao FastAPI. A interface renderiza resultados LaTeX com KaTeX, matrizes, vetores, aproximações fornecidas pelo motor e estados matemáticos distintos. Não há geração de passos didáticos nem fallback numérico implementados.

**Pendências do escopo original:** histórico local/persistente, permalink do cálculo (expressão e parâmetros), cópia LaTeX/código SymPy, derivação implícita de equações e geração/apresentação de passos verificáveis. Veja [ROADMAP.md](./ROADMAP.md).

**2. 📐 Estúdio de Gráficos 2D & 3D:**
Funções, curvas paramétricas e polares, superfícies `z = f(x, y)`, curvas de nível, plano tangente e campos vetoriais, com sliders fluidos avaliados direto no navegador e link compartilhável.

**3. 🔬 Laboratório de Intuição Visual:**
Três simulações interativas cobrindo Cálculo 1 a 4: Polinômio de Taylor termo a termo, Gradiente + Plano Tangente 3D, e Divergente/Rotacional com fluxo de partículas.

**4. 🤖 Tutor IA com Guardrail Simbólico:**
Chat que consulta o SymPy via *tool calling* para toda conta e traduz o resultado em linguagem simples, sempre separando o que foi verificado do que é explicação.

**5. 🔍 Corretor "Onde Eu Errei?":**
Cole os passos da sua resolução (MathLive/LaTeX) e o sistema verifica linha a linha, aponta a primeira passagem incorreta e dá uma dica antes de revelar a solução. *(Leitura por foto do caderno: ver Roadmap.)*

**6. 🧠 Caderno de Erros com Flashcards (SM-2):**
Cada erro do corretor vira um flashcard de revisão espaçada categorizado pelo tipo de falha (`SINAL`, `REGRA`, `CONCEITO`, `LIMITES`, `JACOBIANO`, `ALGEBRA`).

**7. 🪤 Mural de Pegadinhas & Contraexemplos:**
Clássicos de prova com gráfico interativo: função contínua não derivável, parciais existentes sem continuidade, série harmônica divergente e limite dependente de caminho.

**8. 📝 Formulário & Cola de Prova:**
Catálogo pesquisável de derivadas, integrais, identidades e teoremas. Os favoritos geram uma folha A4 pronta para imprimir ou salvar em PDF (`@media print`).

**9. 📊 Dashboard de Progresso:**
Aulas concluídas, erros agrupados por categoria e revisões pendentes.

> **+ 📚 Aulas curtas em MDX:** 5 a 8 guias objetivos de Cálculo, cada um ligado ao laboratório ou ao gráfico correspondente.
>
> **🔓 Acesso atual:** a calculadora funciona sem login e não depende de Gemini ou banco de dados. Cota diária por IP, contas e persistência fazem parte da arquitetura planejada.

---

## 🚀 Execução local

Pré-requisitos: Node.js 22.12+ compatível com os pacotes do projeto, npm e Python 3.13. Use os dois serviços em terminais separados, a partir da raiz do repositório.

**Terminal 1 — Motor matemático (PowerShell)**

```powershell
cd math-engine
py -3.13 -m venv .venv313
.\.venv313\Scripts\python.exe -m pip install -r requirements.txt
$env:MATH_ENGINE_API_KEY = "chave-local-de-desenvolvimento"
.\.venv313\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Se o ambiente virtual já existir, não é necessário recriá-lo. Para Linux/macOS e detalhes do contrato, consulte [math-engine/README.md](./math-engine/README.md).

**Terminal 2 — Interface web (PowerShell)**

```powershell
cd web
npm ci
```

Crie ou ajuste `web/.env.local` (não sobrescreva variáveis existentes):

```env
MATH_ENGINE_URL=http://127.0.0.1:8000
MATH_ENGINE_API_KEY=chave-local-de-desenvolvimento
```

Use a mesma chave do motor. A chave acima serve somente para desenvolvimento local; em produção use uma chave aleatória forte, mantida exclusivamente no servidor. Os templates [web/.env.example](./web/.env.example) e [math-engine/.env.example](./math-engine/.env.example) listam as variáveis, incluindo integrações futuras.

```powershell
npm run dev
```

Abra `http://localhost:3000/calculator`. A saúde do motor pode ser verificada em `http://127.0.0.1:8000/health`. Se o Next.js informar que a porta 3000 está ocupada pelo mesmo projeto, utilize o servidor já aberto.

### Testes

Na pasta `web/`:

```powershell
npm test
npm run lint
npm run typecheck
npm run build
```

Na pasta `math-engine/`:

```powershell
.\.venv313\Scripts\python.exe -m pytest -q
.\.venv313\Scripts\python.exe -m compileall -q app tests
```

Testes unitários e mocks HTTP não substituem a validação real no navegador com os dois serviços ativos.

---

## 📄 Documentação

**Sequência de desenvolvimento:** Fases 0–2 concluídas; Fase 3 com a calculadora integrada e documentação revisada, ainda sujeita à validação final e às pendências do escopo; Fase 4 — Visual; Fase 5 — IA verificada; Fase 6 — Corretor + Caderno de Erros; Fase 7 — Acabamento do MVP.

A pesquisa global local, sem IA, oferece autocomplete, correspondência aproximada e atalhos para as operações da calculadora. Os resultados disponíveis abrem a categoria e, quando aplicável, a modalidade correspondente, como Hessiana, integral dupla ou Taylor. Os demais módulos permanecem identificados como preview ou planejados. Esses atalhos não são permalinks de cálculos preenchidos.

- **[ARCHITECTURE.md](./ARCHITECTURE.md):** arquitetura `web/` + `math-engine/`, fluxos, segurança, deploy e pontos de extensão.
- **[ROADMAP.md](./ROADMAP.md):** próximas funcionalidades (Corretor por foto, EDOs/Laplace/Fourier, Regiões 3D, Comparador de Métodos, Gerador de Exercícios e Modo Simulado).
- **[web/prisma/schema.prisma](./web/prisma/schema.prisma)** & **[web/prisma.config.ts](./web/prisma.config.ts):** modelagem do banco e configuração do Prisma 7.

---

<div align="center">

<br/>

*© 2027 DelHess — Do limite ao campo vetorial, entenda Cálculo sem alucinações* ∇

</div>
