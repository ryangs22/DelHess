<div align="center">

<br/>

# ∇ DelHess ∇
### *Do limite ao campo vetorial — entenda Cálculo sem alucinações*

<br/>

> **DelHess** é uma plataforma Full Stack para Cálculo 1 ao 4 que une um **motor simbólico exato (SymPy)**, **visualização 2D/3D interativa** e **IA pedagógica (Gemini)** para oferecer explicações passo a passo confiáveis, gráficos e regiões espaciais, laboratório visual de teoremas, corretor de rascunhos, simulados e geração de exercícios verificados.
>
> **Regra de ouro:** *a IA explica, adapta e gera enunciados — o motor simbólico (`SymPy`) calcula, valida e prova.*

<br/>

![Status](https://img.shields.io/badge/Status-Em_Planejamento-F59E0B?style=for-the-badge)
![Stack](https://img.shields.io/badge/Frontend-Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Stack](https://img.shields.io/badge/UI-React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Stack](https://img.shields.io/badge/Linguagem-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Stack](https://img.shields.io/badge/Estilo-Tailwind_CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Stack](https://img.shields.io/badge/3D-Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Stack](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Stack](https://img.shields.io/badge/CAS-SymPy-3B5526?style=for-the-badge&logo=sympy&logoColor=white)
![Stack](https://img.shields.io/badge/Banco-Neon_(PostgreSQL)-00E599?style=for-the-badge&logo=postgresql&logoColor=white)
![Stack](https://img.shields.io/badge/ORM-Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Stack](https://img.shields.io/badge/IA-Gemini-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)

</div>

<div align="center">

## 🛠️ Stack Tecnológica

| Camada | Tecnologia |
| :--- | :--- |
| **Linguagens** | TypeScript, Python |
| **Frontend** | Next.js (App Router) + React + Tailwind CSS + shadcn/ui |
| **Matemática na UI** | KaTeX + MathLive |
| **Visualização 2D / 3D** | Mafs / Canvas 2D + Three.js (React Three Fiber) |
| **Backend (CAS)** | FastAPI + SymPy + NumPy + SciPy |
| **Banco de Dados** | Neon (PostgreSQL) + Prisma ORM |
| **IA (Texto + Visão)** | Gemini API + Vercel AI SDK |
| **Exportação PDF** | CSS `@media print` nativo do navegador |
| **Deploy** | Vercel (Frontend) + Render (Backend) |

</div>

## ✨ Funcionalidades

**1. 📚 Trilhas Fixas (Cálculo 1 ao 4) com Ementa Flexível:**
Conteúdo estruturado por aula com teoria, exemplos resolvidos e blocos reorganizáveis conforme a grade de cada universidade (permitindo inverter Cálculo Vetorial, EDOs e Fourier entre C3 e C4).

**2. 📐 Estúdio de Gráficos 2D & Figuras 3D:**
Construção livre de funções, curvas paramétricas e polares, superfícies `z = f(x, y)`, curvas de nível, planos tangentes e campos vetoriais, com links compartilháveis.

**3. 🤖 Tutor IA Contextual (com Guardrail Simbólico):**
Chat conectado ao tópico ou gráfico aberto na tela que consulta o `SymPy` via *tool calling* para garantir contas exatas enquanto traduz o raciocínio em linguagem didática.

**4. 🧮 Calculadora Simbólica Completa:**
Limites, derivadas simples, implícitas e parciais, gradiente, Hessiana, Jacobiana, integrais indefinidas, definidas e múltiplas, séries de Taylor/Maclaurin, EDOs e transformadas de Laplace/Fourier.

**5. 🔀 Comparador de Métodos de Resolução:**
Alterna estratégias para a mesma expressão (ex.: Substituição Trigonométrica vs. Por Partes vs. Frações Parciais; L'Hôpital vs. Taylor) em uma árvore clicável destacando a regra aplicada em cada passagem.

**6. 🔬 Laboratório de Intuição Visual:**
Mini-simulações interativas com sliders para limite `ε-δ`, Somas de Riemann, Polinômio de Taylor termo a termo, Gradiente + Plano Tangente 3D, Divergente/Rotacional com fluxo de partículas (Green, Stokes e Gauss) e Campo de Direções para EDOs.

**7. 🧊 Visualizador de Regiões 3D & Troca de Coordenadas:**
Recebe inequações, desenha o sólido de integração exato em 3D, converte automaticamente os limites entre Cartesianas, Cilíndricas e Esféricas (destacando o Jacobiano `r` e `ρ²sinφ`) e permite inverter a ordem de integração (Fubini).

**8. 🔍 Corretor "Onde Eu Errei?" (Foto ou Digitação):**
Aceita foto do rascunho no caderno (lida em memória pelo Gemini Vision para LaTeX) ou linhas digitadas, verifica equivalência passo a passo no `SymPy`, aponta a primeira linha incorreta e dá uma dica antes de revelar a solução completa.

**9. 🎯 Gerador de Exercícios Verificados:**
A IA gera enunciados calibrados por módulo, dificuldade e lacunas do aluno, mas cada questão só é exibida após o `SymPy` resolver e confirmar o gabarito de forma independente.

**10. 🪤 Mural de Pegadinhas & Contraexemplos Clássicos:**
Coleção interativa de clássicos de prova: função contínua não derivável, parciais existentes sem continuidade, série harmônica divergindo com termo geral indo a zero e limite dependente de caminho.

**11. 🌳 Árvore de Pré-Requisitos (Diagnóstico de Base):**
Mapa em grafo ligando Matemática Básica até Cálculo 4. Dois erros seguidos associados a uma lacuna anterior disparam um card rápido de revisão direcionada.

**12. 📝 Formulário Vivo & Gerador de Cola de Prova (PDF A4):**
Catálogo pesquisável de derivadas, integrais, identidades trigonométricas, Laplace e teoremas vetoriais. Os itens favoritados geram uma folha resumo A4 pronta para impressão/PDF.

**13. 🧠 Caderno de Erros com Flashcards (SM-2):**
Questões erradas vão automaticamente para uma fila de revisão espaçada categorizada pelo tipo de falha (`SINAL`, `REGRA`, `CONCEITO`, `LIMITES`, `JACOBIANO` ou `ALGEBRA`).

**14. ⏱️ Modo Simulado (P1 / P2 / P3):**
Gera provas cronometradas seguindo a ementa configurada, com impressão em PDF e correção que atribui nota parcial pelo desenvolvimento correto.

**15. 🌍 "Pra Que Serve Isso?" (Ponte com o Mundo Real):**
Micro-exemplos interativos conectando Cálculo a Engenharia, Física e Computação: otimização de embalagens, centro de massa, decomposição de áudio (Fourier), circuitos RLC (EDOs/Laplace) e redes neurais (gradiente).

---

## 📄 Documentação Do Projeto

A arquitetura completa — estrutura `frontend/` + `backend/`, modelagem no Prisma/Neon, fluxos do motor simbólico com IA e roadmap por fases — está em:

#### [ARCHITECTURE.md](./ARCHITECTURE.md)

---

*© 2027 DelHess — Do limite ao campo vetorial, entenda Cálculo sem alucinações* ∇

</div>