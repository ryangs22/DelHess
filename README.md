<div align="center">

<br/>

# ∇ DelHess ∇
### *Do limite ao campo vetorial — entenda Cálculo sem alucinações*

<br/>

> **DelHess** é uma plataforma de estudo de Cálculo 1 a 4 que une um **motor simbólico exato (SymPy)**, **visualização 2D/3D interativa** e uma **IA tutora (Gemini)**.
>
> **Regra de ouro:** *a IA explica — o motor simbólico calcula, valida e prova.*

<br/>

![Stack](https://img.shields.io/badge/Web-Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Stack](https://img.shields.io/badge/Linguagem-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Stack](https://img.shields.io/badge/Estilo-Tailwind_CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Stack](https://img.shields.io/badge/3D-Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Stack](https://img.shields.io/badge/Math_Engine-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Stack](https://img.shields.io/badge/CAS-SymPy-3B5526?style=for-the-badge&logo=sympy&logoColor=white)
![Stack](https://img.shields.io/badge/Banco-Neon_(PostgreSQL)-00E599?style=for-the-badge&logo=postgresql&logoColor=white)
![Stack](https://img.shields.io/badge/ORM-Prisma_7-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Stack](https://img.shields.io/badge/IA-Gemini-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)

<br/>

📐 [Arquitetura](./ARCHITECTURE.md) · 🗺️ [Roadmap](./ROADMAP.md) · 🗄️ [Schema](./web/prisma/schema.prisma)

<!-- Adicionar GIFs: calculadora, gráfico 3D, corretor -->

</div>

---

## 💡 Por que o DelHess existe

IAs generativas erram conta. Em Cálculo, um sinal trocado invalida a questão inteira — e o aluno muitas vezes nem percebe. No **DelHess**, toda conta passa pelo **SymPy** antes de chegar ao aluno, e a interface mostra claramente o que foi provado e o que é apenas explicação didática:

- **✅ Verificado pelo SymPy:** resultado exato, validado pelo motor simbólico.
- **💬 Explicação da IA:** linguagem didática; não substitui prova matemática.

---

<div align="center">

## 🛠️ Stack Tecnológica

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

Os itens abaixo descrevem o escopo planejado do MVP. A interface atual contém previews e estruturas demonstrativas; isso não implica que as funcionalidades estejam conectadas ou implementadas. O estado e a sequência de entrega estão em [ARCHITECTURE.md](./ARCHITECTURE.md).

**1. 🧮 Calculadora Simbólica com Passos (interface demonstrativa da Fase 1):**
O escopo planejado inclui limites, derivadas (simples, implícitas e parciais), gradiente, Hessiana, integrais (indefinidas, definidas e múltiplas) e séries de Taylor/Maclaurin. A integração da interface com o motor ocorre na Fase 3; a existência do preview não indica cálculo real conectado.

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
> **🔓 Acesso aberto:** tudo funciona sem login (com cota diária por IP). A conta serve para salvar gráficos, histórico, progresso, favoritos e o Caderno de Erros.

---

## 📄 Documentação

**Sequência de desenvolvimento:** Fase 0 — Fundação (concluída); Fase 1 — Interface e previews (concluída); Fase 2 — Motor matemático independente (concluída); Fase 3 — Integração da calculadora (ainda não iniciada); Fase 4 — Visual; Fase 5 — IA verificada; Fase 6 — Corretor + Caderno de Erros; Fase 7 — Acabamento do MVP. Consulte a arquitetura para escopo e dependências de cada fase.

A interface também oferece pesquisa global local, sem IA, com autocomplete e correspondência aproximada. Os resultados mostram se cada destino está disponível, é preview ou ainda está planejado.

- **[ARCHITECTURE.md](./ARCHITECTURE.md):** arquitetura `web/` + `math-engine/`, fluxos, segurança, deploy e pontos de extensão.
- **[ROADMAP.md](./ROADMAP.md):** próximas funcionalidades (Corretor por foto, EDOs/Laplace/Fourier, Regiões 3D, Comparador de Métodos, Gerador de Exercícios e Modo Simulado).
- **[web/prisma/schema.prisma](./web/prisma/schema.prisma)** & **[web/prisma.config.ts](./web/prisma.config.ts):** modelagem do banco e configuração do Prisma 7.

---

<div align="center">

<br/>

*© 2027 DelHess — Do limite ao campo vetorial, entenda Cálculo sem alucinações* ∇

</div>
