<div align="center">

<br/>

# ∇ DelHess ∇
### *Do limite ao campo vetorial — entenda Cálculo sem alucinações*

<br/>

> **DelHess** é uma plataforma de estudo de Cálculo 1 a 4 que une um **motor simbólico exato (SymPy)**, **visualização 2D/3D interativa** e uma **IA tutora (Gemini)**.
>
> **Regra de ouro:** *a IA explica — o motor simbólico calcula, valida e prova.*

<br/>

![Status](https://img.shields.io/badge/Status-Em_Planejamento-F59E0B?style=for-the-badge)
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

🔗 **Demo ao vivo** *(em breve)* · 📐 [Arquitetura](./ARCHITECTURE.md) · 🗺️ [Roadmap](./ROADMAP.md) · 🗄️ [Schema](./web/prisma/schema.prisma)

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
| **Motor Matemático (`math-engine/`)** | FastAPI + SymPy + NumPy + SciPy |
| **Auth** | Auth.js v5 (`next-auth@beta`) — Google/GitHub + e-mail/senha |
| **Banco de Dados & ORM** | PostgreSQL (Neon) + Prisma ORM 7 (`@prisma/adapter-neon@7`) |
| **IA** | Gemini API + Vercel AI SDK |
| **Deploy** | Vercel (`web/`) + Render (`math-engine/`) |

</div>

## ✨ Funcionalidades (MVP)

**1. 🧮 Calculadora Simbólica com Passos:**
Limites, derivadas (simples, implícitas e parciais), gradiente, Hessiana, integrais (indefinidas, definidas e múltiplas) e séries de Taylor/Maclaurin. Entrada via teclado matemático visual (MathLive), saída em LaTeX com passos, selo de verificação, permalink e botão de copiar como LaTeX ou código SymPy.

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

- **[ARCHITECTURE.md](./ARCHITECTURE.md):** arquitetura `web/` + `math-engine/`, fluxos, segurança, deploy e pontos de extensão.
- **[ROADMAP.md](./ROADMAP.md):** próximas funcionalidades (Corretor por foto, EDOs/Laplace/Fourier, Regiões 3D, Comparador de Métodos, Gerador de Exercícios e Modo Simulado).
- **[web/prisma/schema.prisma](./web/prisma/schema.prisma)** & **[web/prisma.config.ts](./web/prisma.config.ts):** modelagem do banco e configuração do Prisma 7.

---

## 🚀 Como Executar o Projeto

### Pré-requisitos

- [Node.js](https://nodejs.org/) **v22.12+** (exigido pelo Prisma 7 com `@prisma/adapter-neon`)
- [Python](https://www.python.org/) v3.12 ou v3.13 estável
- Banco PostgreSQL no [Neon](https://neon.tech/) (strings `DATABASE_URL` pooled e `DATABASE_URL_UNPOOLED` direta)
- Chave da API do [Google Gemini](https://aistudio.google.com/) (`GEMINI_API_KEY`)

---

### 📦 Instalação e Configuração

**1. Clone o repositório**
```bash
git clone [https://github.com/ryangs22/DelHess.git](https://github.com/ryangs22/DelHess.git)
cd DelHess
```

**2. Motor matemático (`math-engine/` — FastAPI + SymPy)**
```bash
cd math-engine

# Criar ambiente virtual
py -3.13 -m venv .venv   # Linux/macOS: python3 -m venv .venv

# Ativar o ambiente virtual:
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
cd ..
```
> 💡 *Nota para Windows:* se o PowerShell bloquear a execução do script ao ativar a `.venv`, rode uma vez: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`.

**3. Aplicação Web (`web/` — Next.js + Prisma 7)**
```bash
cd web
npm install
cp .env.example .env.local   # preencha DATABASE_URL, DATABASE_URL_UNPOOLED, AUTH_SECRET, GEMINI_API_KEY...
npx prisma migrate dev
cd ..
```

---

### ▶️ Executando os Servidores

> ⚠️ Rode os dois servidores simultaneamente em terminais separados.

**Terminal 1 — Motor Matemático (`math-engine/`)**
```bash
cd math-engine
.\.venv\Scripts\Activate.ps1   # Linux/macOS: source .venv/bin/activate
python -m uvicorn app.main:app --reload --port 8000
```
> Disponível em `http://localhost:8000/docs`

**Terminal 2 — Aplicação Web (`web/`)**
```bash
cd web
npm run dev
```
> Disponível em `http://localhost:3000`

---

<div align="center">

<br/>

*© 2027 DelHess — Do limite ao campo vetorial, entenda Cálculo sem alucinações* ∇

</div>