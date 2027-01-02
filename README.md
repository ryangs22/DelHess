<div align="center">

<br/>

# ∇ DelHess ∇
### *Do limite ao campo vetorial — entenda Cálculo sem alucinações*

<br/>

> **DelHess** é uma plataforma de estudo de Cálculo 1 a 4 em desenvolvimento, com **motor simbólico (SymPy)**, calculadora integrada e **Estúdio 2D interativo**. O Estúdio 3D, os laboratórios e a IA tutora (Gemini) fazem parte do MVP planejado.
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
- **📐 Visualização numérica:** curvas, derivadas aproximadas, tangentes e regiões são amostradas no navegador. A representação gráfica não comprova continuidade, domínio ou convergência; a derivada simbólica e a integral definida são consultadas separadamente no SymPy.
- **💬 Explicação da IA (planejada):** linguagem didática; não substitui prova matemática.

---

<div align="center">

## 🛠️ Stack Tecnológica

Stack atual e planejada para o MVP. O motor 2D está em uso; Three.js e React Three Fiber estão instalados para o futuro 3D. Auth, IA, persistência e deploy de produção ainda são planejados.

| Camada | Tecnologia |
| :--- | :--- |
| **Web & API (`web/`)** | Next.js 16 (App Router) + React + TypeScript + Tailwind CSS + shadcn/ui |
| **Matemática na UI** | KaTeX + MathLive |
| **Visualização 2D** | Canvas 2D HiDPI + avaliador AST TypeScript próprio, reutilizando o parser LaTeX |
| **Visualização 3D (preparação)** | Three.js + React Three Fiber 9; renderização 3D ainda planejada |
| **Motor Matemático (`math-engine/`)** | FastAPI + SymPy |
| **Auth** | Auth.js v5 (`next-auth@beta`) — Google/GitHub + e-mail/senha |
| **Banco de Dados & ORM** | PostgreSQL (Neon) + Prisma ORM 7 (`@prisma/adapter-neon@7`) |
| **IA** | Gemini API + Vercel AI SDK |
| **Deploy** | Vercel (`web/`) + Render (`math-engine/`) |

</div>

## ✨ Funcionalidades (MVP)

**Estado atual:** Fases 0–3 concluídas em seu escopo funcional básico; Fase 4 em andamento, com 4.1, 4.2 e 4.3a–4.3c implementadas e validadas funcionalmente. A próxima etapa é a **4.3d — Análise de funções**. A validação final de produção (build, desempenho e deploy) não foi registrada nesta atualização. As funcionalidades futuras continuam identificadas como planejadas.

**1. 🧮 Calculadora Simbólica (`/calculator`) — escopo funcional básico concluído:**

| Operação | Cobertura atual |
| :--- | :--- |
| Derivadas | Comuns e parciais em relação a uma variável, ordem 1–8 |
| Limites | Bilaterais, laterais e no infinito |
| Integrais | Indefinidas, definidas, duplas e triplas iteradas |
| Séries | Taylor e Maclaurin regulares, grau 0–12 |
| Vetorial | Gradiente, Hessiana e divergente em 2D/3D; rotacional em 3D |

Entrada visual via MathLive; os parâmetros estruturados e a notação explícita suportada são convertidos em payloads validados pelo Next.js e enviados ao FastAPI. A interface renderiza resultados LaTeX com KaTeX, matrizes, vetores em linha e coluna (gradiente e rotacional), aproximações fornecidas pelo motor e estados matemáticos distintos.

Os atalhos de integral iniciam modelos vazios e permitem a progressão definida → dupla → tripla, sincronizando variáveis e limites sem reutilizar os valores do cálculo anterior. A validação distingue expressões incompletas, campos vazios e divisão por zero literal. Não há geração de passos didáticos nem fallback numérico implementados.

**Pendências do escopo original:** histórico local/persistente, permalink do cálculo (expressão e parâmetros), cópia LaTeX/código SymPy, derivação implícita de equações e geração/apresentação de passos verificáveis. Esses itens permanecem planejados, não foram declarados concluídos. Veja [ROADMAP.md](./ROADMAP.md).

**2. 📐 Estúdio de Gráficos 2D & 3D (`/grapher`) — 2D funcional até a Fase 4.3c:**

| Recurso | Cobertura atual |
| :--- | :--- |
| Cartesiana | Expressão em x, `y = ...` ou `f(x) = ...` |
| Paramétrica | `x(t)`, `y(t)` e intervalo de t |
| Polar | `r(θ)` e intervalo angular em radianos |
| Curvas de nível | `F(x,y) = c`, até 16 níveis por camada (por exemplo, `1; 4; 9`) |
| Implícita | Equações em x e y, convertidas em diferença igual a zero |
| Camadas e parâmetros | Até 8 camadas e 6 sliders dinâmicos compartilhados; cor, espessura, estilo, visibilidade, duplicação e remoção |
| Análise cartesiana | Primeira derivada aproximada, reta tangente com ponto ajustável e preenchimento assinado por regiões da integral definida |
| Resultados simbólicos | Derivada de primeira ordem e integral definida calculadas sob demanda pelo SymPy |

O motor 2D usa Canvas nativo com grade adaptativa, proporção 1:1, pan, zoom, gestos de toque, inspetor de coordenadas, temas claro/escuro e painel responsivo. Em telas menores, os parâmetros ficam em um painel de acesso separado; a expansão da área gráfica é reservada ao desktop. Os limites e níveis aceitam constantes reais, como `2π` e `π/2`.

A análise gráfica não ocupa o limite de camadas e acompanha os valores dos sliders. O cálculo simbólico é acionado pelos botões; movimentar o gráfico e sliders não dispara requisições automaticamente. O preenchimento da região de integração é ilustrativo, não uma quadratura nem prova de convergência. A busca global, a serialização da cena na interface, as análises de raízes/extremos/continuidade/interseções, superfícies 3D, campos vetoriais e laboratórios ainda exigem as próximas subetapas.

**Entrada matemática compartilhada:** o MathLive aceita colagem de notações comuns ASCII, Unicode e LaTeX (ex.: `x^2`, `x²`, `a·sin(x)`, `1/x`, `|x|`). O circunflexo físico ABNT2 aciona a navegação nativa para o expoente, evitando dupla inserção; o teclado virtual continua disponível. A entrada matemática ainda é limitada ao subconjunto suportado pelo parser.

**3. 🔬 Laboratório de Intuição Visual (planejado):**
Três simulações interativas cobrindo Cálculo 1 a 4: Polinômio de Taylor termo a termo, Gradiente + Plano Tangente 3D, e Divergente/Rotacional com fluxo de partículas.

**4. 🤖 Tutor IA com Guardrail Simbólico (planejado):**
Chat que consulta o SymPy via *tool calling* para toda conta e traduz o resultado em linguagem simples, sempre separando o que foi verificado do que é explicação.

**5. 🔍 Corretor "Onde Eu Errei?" (planejado):**
Cole os passos da sua resolução (MathLive/LaTeX) e o sistema verifica linha a linha, aponta a primeira passagem incorreta e dá uma dica antes de revelar a solução. *(Leitura por foto do caderno: ver Roadmap.)*

**6. 🧠 Caderno de Erros com Flashcards (SM-2) (planejado):**
Cada erro do corretor vira um flashcard de revisão espaçada categorizado pelo tipo de falha (`SINAL`, `REGRA`, `CONCEITO`, `LIMITES`, `JACOBIANO`, `ALGEBRA`).

**7. 🪤 Mural de Pegadinhas & Contraexemplos (planejado):**
Clássicos de prova com gráfico interativo: função contínua não derivável, parciais existentes sem continuidade, série harmônica divergente e limite dependente de caminho.

**8. 📝 Formulário & Cola de Prova (planejado):**
Catálogo pesquisável de derivadas, integrais, identidades e teoremas. Os favoritos geram uma folha A4 pronta para imprimir ou salvar em PDF (`@media print`).

**9. 📊 Dashboard de Progresso (planejado):**
Aulas concluídas, erros agrupados por categoria e revisões pendentes.

> **+ 📚 Aulas curtas em MDX (planejadas):** 5 a 8 guias objetivos de Cálculo, cada um ligado ao laboratório ou ao gráfico correspondente.
>
> **🔓 Acesso atual:** a calculadora e o Estúdio 2D funcionam sem login e não dependem de Gemini ou banco de dados. O desenho do gráfico funciona somente com o frontend; os cálculos simbólicos precisam do motor ativo. Cota diária por IP, contas e persistência fazem parte da arquitetura planejada.

---

## 🚀 Execução local

Pré-requisitos: Node.js 22.12+ compatível com os pacotes do projeto, npm e Python 3.13. Execute os dois serviços em terminais separados, a partir da raiz do repositório.

### Configuração da chave do motor

A variável `MATH_ENGINE_API_KEY` é uma chave compartilhada exclusivamente entre o servidor Next.js e o FastAPI. Você define a sua própria chave local; não é necessário solicitar uma API key a um fornecedor externo, criar conta Neon ou configurar Gemini para utilizar a calculadora.

Os dois serviços devem usar **exatamente o mesmo valor**. Os exemplos a seguir utilizam `chave-local-de-desenvolvimento`, um valor fictício para uso local. Em produção, utilize uma chave aleatória forte nos ambientes privados de ambos os serviços.

**Terminal 1 — Motor matemático (PowerShell)**

```powershell
cd math-engine
py -3.13 -m venv .venv313
.\.venv313\Scripts\python.exe -m pip install -r requirements.txt
$env:MATH_ENGINE_API_KEY = "chave-local-de-desenvolvimento"
.\.venv313\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Se o ambiente virtual já existir, não é necessário recriá-lo ou reinstalar dependências a cada inicialização. A variável `$env:MATH_ENGINE_API_KEY` pertence ao terminal atual: defina-a novamente ao abrir outro terminal e inicie o Uvicorn nesse mesmo processo. O procedimento não depende de carregamento automático de `math-engine/.env`. Para Linux/macOS e detalhes do contrato, consulte [math-engine/README.md](./math-engine/README.md).

**Terminal 2 — Interface web (PowerShell)**

```powershell
cd web
npm ci
```

Execute `npm ci` na instalação inicial ou quando for necessário sincronizar dependências. Crie ou ajuste `web/.env.local` (não sobrescreva variáveis existentes):

```env
MATH_ENGINE_URL=http://127.0.0.1:8000
MATH_ENGINE_API_KEY=chave-local-de-desenvolvimento
```

Salve o arquivo e inicie a aplicação:

```powershell
npm run dev
```

Abra `http://localhost:3000/calculator` (calculadora) ou `http://localhost:3000/grapher` (Estúdio 2D). O Estúdio pode traçar curvas e análises numéricas sem FastAPI; para consultar resultados simbólicos, mantenha os dois serviços ativos. A saúde do motor pode ser verificada em `http://127.0.0.1:8000/health`. Se o Next.js informar que a porta 3000 está ocupada pelo mesmo projeto, utilize o servidor existente. Reinicie-o após alterações no arquivo de ambiente.

**Segurança:** nunca versione `web/.env.local`, outros arquivos de ambiente reais ou credenciais. Não use o prefixo `NEXT_PUBLIC_` na chave do motor. Os templates [web/.env.example](./web/.env.example) e [math-engine/.env.example](./math-engine/.env.example) documentam as variáveis sem armazenar segredos.

### Diagnóstico rápido

| Sintoma | Verificação |
| :--- | :--- |
| Motor indisponível | Verifique se o Uvicorn está ativo e se `http://127.0.0.1:8000/health` responde. |
| Chave inválida / credencial rejeitada | Verifique se os valores de `MATH_ENGINE_API_KEY` no Python e no Next.js são idênticos; reinicie os serviços após alterações. |
| Configuração ausente | Confirme a existência de `web/.env.local`, as duas variáveis e a exportação da chave no terminal do motor. |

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

O comando `npm test` agrega `test:unit`, `test:math-eval`, `test:visual-2d`, `test:api` e `test:search`. O motor teve 48 testes Python aprovados na Fase 2; não houve mudança no backend durante as subetapas 4.1–4.3c. Na última execução completa documentada da 4.3b, passaram 80 testes unitários, 9 do avaliador, 16 do motor visual, 11 da API e 25 regressões de pesquisa (141 casos). A suíte visual foi ampliada para 29 casos, incluindo análise cartesiana, constantes simbólicas, singularidades e colagem/teclado; os 29 passaram em execução adaptada no ambiente de revisão. O desenvolvedor confirmou a validação manual da 4.3c, incluindo o teclado físico. O resultado da suíte agregada após a última correção, lint, typecheck e build de produção deve ser registrado a partir do ambiente local.

---

## 📄 Documentação

**Sequência de desenvolvimento:** Fases 0–3 concluídas no escopo funcional básico; Fase 4 — Visual (4.1–4.3c concluídas funcionalmente; 4.3d próxima); Fase 5 — IA verificada; Fase 6 — Corretor + Caderno de Erros; Fase 7 — Acabamento do MVP.

A pesquisa global local, sem IA, oferece autocomplete, correspondência aproximada e atalhos para as operações da calculadora. Os resultados disponíveis abrem a categoria e, quando aplicável, a modalidade correspondente, como Hessiana, integral dupla ou Taylor. A atualização do catálogo de pesquisa para o Estúdio e os demais módulos visuais está prevista na 4.7; os estados cadastrados ainda não refletem todas as capacidades gráficas atuais. Esses atalhos não são permalinks de cálculos preenchidos.

- **[ARCHITECTURE.md](./ARCHITECTURE.md):** arquitetura `web/` + `math-engine/`, fluxos, segurança, deploy e pontos de extensão.
- **[ROADMAP.md](./ROADMAP.md):** próximos passos e funcionalidades (Corretor por foto, EDOs/Laplace/Fourier, Regiões 3D, Comparador de Métodos, Gerador de Exercícios e Modo Simulado).
- **[web/prisma/schema.prisma](./web/prisma/schema.prisma)** & **[web/prisma.config.ts](./web/prisma.config.ts):** modelagem do banco e configuração do Prisma 7.

---

<div align="center">

<br/>

*© 2027 DelHess — Do limite ao campo vetorial, entenda Cálculo sem alucinações* ∇

</div>
