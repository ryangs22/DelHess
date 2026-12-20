# ROADMAP.md — DelHess: Próximos Passos e Expansões

> O MVP (ver [ARCHITECTURE.md](./ARCHITECTURE.md)) é propositalmente enxuto. Este documento reúne **tudo o que foi adiado**.
>
> **Critério de ordem:** do mais simples e objetivo (ferramentas com resultado visível e verificável: cálculo, gráficos, curvas, regiões) para o mais complexo (features que dependem de um banco de questões e de muita lógica de correção). Cada etapa reaproveita o que a anterior construiu.
>
> **Esforço:** 🟢 pequeno (1–3 dias) · 🟡 médio (1–2 semanas) · 🔴 grande (2+ semanas)

---

## Visão Geral

| Ordem | Feature | Esforço | Depende de |
| :-: | :--- | :-: | :--- |
| 1 | Corretor por foto do caderno | 🟢 | Corretor digitado |
| 2 | "Pra Que Serve Isso?" | 🟢 | Labs |
| 3 | EDOs, Laplace e Fourier | 🟡 | Backend + Calculadora |
| 4 | Comparador de Métodos de Resolução | 🟡 | Calculadora com passos |
| 5 | Regiões 3D & Troca de Coordenadas | 🔴 | Estúdio 3D |
| 6 | Árvore de Pré-Requisitos | 🟡 | Aulas + progresso |
| 7 | Ementa Flexível (C1–C4 por universidade) | 🟡 | Aulas + progresso |
| 8 | Plano de estudos até a prova | 🟢 | Aulas + SM-2 (Ementa opcional) |
| 9 | Gerador de Exercícios Verificados | 🔴 | Parser, `equivalence`, Gemini |
| 10 | ⭐ **Modo Simulado (P1 / P2 / P3)** | 🔴 | Banco de exercícios (item 9) |

---

## 1. Corretor por Foto do Caderno

**O que é:** o aluno fotografa a resolução, o **Gemini Vision só transcreve para LaTeX**, o aluno confere e corrige a transcrição se necessário, e a partir daí o fluxo é o do Corretor digitado.

**Pontos de atenção**
- A foto **não é armazenada**: vai na requisição em memória (`FormData`) e é descartada. O banco guarda só o LaTeX.
- Comprimir a imagem no cliente antes de enviar.
- A etapa de confirmação é obrigatória, porque o OCR erra com letra ruim.
- Conta na cota diária (`AiFeature.CHECKER`).

**Schema:** nenhuma mudança.

---

## 2. "Pra Que Serve Isso?" (Mundo Real)

Micro-demos interativas ligando Cálculo à Engenharia, Física e Computação: otimização de embalagens, centro de massa, decomposição de áudio (Fourier), circuitos RLC (EDOs/Laplace) e **gradiente descendente em redes neurais**. Cada demo reaproveita um componente do Laboratório.

**Schema:** nenhuma mudança (conteúdo em `content/`).

---

## 3. EDOs, Transformada de Laplace e Fourier

- `backend/app/solvers/odes.py`: EDOs de 1ª e 2ª ordem (`dsolve`), PVI, Laplace e inversa.
- **Campo de direções** (`lab/slope-fields`), 100% no frontend.
- **Séries de Fourier** com animação das somas parciais.
- Passos por rota: exemplos clássicos (separável, linear, coeficientes constantes).

**Schema:** nenhuma mudança.

---

## 4. Comparador de Métodos de Resolução

**O que é:** a mesma expressão resolvida por estratégias diferentes (Substituição Trigonométrica × Por Partes × Frações Parciais; L'Hôpital × Taylor), em uma árvore clicável que destaca a regra de cada passo.

**Risco:** depende de o SymPy suportar cada estratégia (`manualintegrate`, `apart`, `integrate(..., meijerg=True)`). Começar com um **conjunto curado de 10 a 15 exemplos** e só depois abrir para expressões livres.

**Schema:** nenhuma mudança.

---

## 5. Regiões 3D & Troca de Coordenadas

**O que é:** o aluno digita inequações e o app desenha o sólido de integração; converte limites entre Cartesianas, Cilíndricas e Esféricas (destacando o Jacobiano `r` e `ρ² sin φ`) e permite inverter a ordem de integração (Fubini).

**Por que é grande:** exige renderizar regiões implícitas em 3D (marching cubes ou amostragem) e uma conversão simbólica de limites com muitos casos de borda.

**Implementação:** novo `backend/app/geometry/region_converter.py` + componente `visual-3d/Region.tsx` + página `app/regions-3d/`. Começar por **sólidos clássicos** (esfera, cone, paraboloide, cilindro) antes de aceitar inequações livres.

**Schema:** adicionar `REGION_3D` ao enum `GraphMode` para salvar e compartilhar cenas.

---

## 6. Árvore de Pré-Requisitos (Diagnóstico de Base)

Mapa em grafo ligando Matemática Básica até Cálculo 4. Dois erros seguidos num tópico associados a uma lacuna anterior disparam um card de revisão direcionada.

**Schema:** definir o grafo em `content/prerequisites.ts` e usar só `TopicProgress` + `ErrorCard.topicSlug` (sem tabela nova). Se um dia precisar de consultas no banco: `TopicPrerequisite` (`topicSlug`, `prerequisiteSlug`).

---

## 7. Ementa Flexível

Presets por universidade (ex.: UFAL – Engenharia) e ementa personalizada, permitindo reordenar blocos entre C1–C4 (por exemplo, Vetorial no C3 ou no C4).

**Schema:** `Syllabus` (`name`, `isPreset`, `ownerId?`) + `SyllabusItem` (`syllabusId`, `topicSlug`, `course`, `orderIndex`) + `User.syllabusId?`.

---

## 8. Plano de Estudos até a Prova

O aluno informa a data da prova e os tópicos cobrados. O sistema distribui por dia: aulas, revisões do SM-2 e, quando existirem, exercícios e simulados. Se o aluno atrasar, o plano é redistribuído.

**Schema:** `StudyPlan` (`userId`, `examDate`, `topicSlugs[]`) + `StudyTask` (`planId`, `date`, `type`, `refSlug`, `done`).

---

## 9. Gerador de Exercícios Verificados

**O que é:** o Gemini cria enunciado + gabarito sugerido; o SymPy **resolve de forma independente**; só se os dois baterem a questão é exibida e salva no banco (`Exercise.verified = true`).

**Fluxo:** Gemini gera (JSON validado por Zod) → FastAPI resolve → `equivalence` compara → bateu: salva · divergiu: tenta uma vez mais · falhou de novo: cai num exercício curado.

**Calibração:** por tópico, dificuldade e lacunas do aluno (categorias mais frequentes no Caderno de Erros).

**Por que vem tarde:** exige que o parser, a equivalência e o `step_checker` estejam bem sólidos, e cada tipo de exercício precisa de um resolvedor independente. Como cada questão aprovada é reaproveitada, o banco **cresce sozinho** e o custo de IA cai com o tempo.

**Atalho possível:** começar com ~40 questões curadas à mão (`source = CURATED`) e deixar a geração por IA para depois.

**Schema:** `Exercise` e `ExerciseAttempt` (ver o bloco do item 10 para o `Exercise`). `ExerciseAttempt`: `userId`, `exerciseId`, `submittedLatex`, `isCorrect`, `errorCategory`, `firstWrongStep`.

---

## 10. ⭐ Modo Simulado (P1 / P2 / P3)

**O que é:** provas cronometradas por unidade (P1, P2, P3), com questões de dificuldade calibrada, correção que dá **nota parcial pelo desenvolvimento** e exportação em PDF. Continua sendo uma funcionalidade essencial do projeto; fica por último porque reúne tudo o que vem antes.

**Como funciona**

1. O aluno escolhe a prova (ex.: P2 = integrais + séries), duração e dificuldade.
2. O sistema monta a prova sorteando questões do banco, com pesos por questão.
3. Cronômetro na tela; o aluno responde digitando os passos (MathLive).
4. Ao enviar, o `step_checker` avalia cada resposta:
   - resposta final correta → nota cheia;
   - resposta errada → nota **parcial** proporcional aos passos corretos antes do primeiro erro.
5. Resultado com nota, erro por questão e botão **"mandar erros para o Caderno de Erros"**, que fecha o ciclo com o SM-2.
6. Versão para imprimir (`@media print`, A4) com gabarito separado.

**Pré-requisito:** banco de exercícios com gabarito verificado (item 9, ou as questões curadas à mão).

**O que muda no schema** (adicionar ao `schema.prisma`):

```prisma
enum ExerciseSource { CURATED  AI_VERIFIED }
enum ExamStatus     { IN_PROGRESS  SUBMITTED  GRADED }

model Exercise {
  id            String         @id @default(cuid())
  topicSlug     String
  difficulty    Int // 1..5
  statementMd   String
  expectedLatex String
  stepSolution  Json
  source        ExerciseSource
  verified      Boolean        @default(false)
  createdAt     DateTime       @default(now())
  questions     MockExamQuestion[]

  @@index([topicSlug, difficulty])
}

model MockExam {
  id          String     @id @default(cuid())
  userId      String
  title       String // "P2 — Integrais e Séries"
  durationMin Int
  status      ExamStatus @default(IN_PROGRESS)
  score       Float?
  maxScore    Float?
  startedAt   DateTime   @default(now())
  submittedAt DateTime?
  user        User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  questions   MockExamQuestion[]

  @@index([userId, startedAt])
}

model MockExamQuestion {# ROADMAP.md — DelHess: Próximos Passos e Expansões

O MVP (ver [ARCHITECTURE.md](./ARCHITECTURE.md)) é propositalmente enxuto. Este documento reúne tudo o que foi adiado.

**Critério de ordem:** do mais simples e objetivo (ferramentas com resultado visível e verificável: cálculo, gráficos, curvas, regiões) para o mais complexo (features que dependem de um banco de questões e de muita lógica de correção). Cada etapa reaproveita o que a anterior construiu.

**Esforço:** 🟢 pequeno (1–3 dias) · 🟡 médio (1–2 semanas) · 🔴 grande (2+ semanas)

---

## Visão Geral

| Ordem | Feature | Esforço | Depende de |
| :- | :--- | :-: | :--- |
| **1** | Corretor por foto do caderno | 🟢 | Corretor digitado |
| **2** | "Pra Que Serve Isso?" (Mundo Real) | 🟢 | Labs |
| **3** | EDOs, Laplace e Fourier | 🟡 | `math-engine/` + Calculadora |
| **4** | Comparador de Métodos de Resolução | 🟡 | Calculadora com passos |
| **5** | Regiões 3D & Troca de Coordenadas | 🔴 | Estúdio 3D |
| **6** | Árvore de Pré-Requisitos | 🟡 | Aulas + progresso |
| **7** | Ementa Flexível (C1–C4 por universidade) | 🟡 | Aulas + progresso |
| **8** | Plano de estudos até a prova | 🟢 | Aulas + SM-2 (Ementa opcional) |
| **9** | Gerador de Exercícios Verificados | 🔴 | Parser, `equivalence`, Gemini |
| **10** | ⭐ Modo Simulado (P1 / P2 / P3) | 🔴 | Banco de exercícios (item 9) |

---

## 1. Corretor por Foto do Caderno 🟢

O aluno fotografa a resolução, o Gemini Vision apenas transcreve para LaTeX, o aluno confere e corrige a transcrição se necessário — e a partir daí segue o mesmo fluxo do Corretor digitado.

**Pontos de atenção:**
- A foto não é armazenada: vai na requisição em memória (`FormData`) e é descartada. O banco guarda apenas o LaTeX.
- Comprimir a imagem no cliente antes de enviar.
- A etapa de confirmação é obrigatória, porque o OCR erra com letra ruim.
- Conta na cota diária (`AiFeature.CHECKER`).

**Schema:** nenhuma mudança.

---

## 2. "Pra Que Serve Isso?" (Mundo Real) 🟢

Micro-demos interativas ligando Cálculo à Engenharia, Física e Computação: otimização de embalagens, centro de massa, decomposição de áudio (Fourier), circuitos RLC (EDOs/Laplace) e gradiente descendente em redes neurais. Cada demo reaproveita um componente do Laboratório.

**Schema:** nenhuma mudança (conteúdo em `web/content/`).

---

## 3. EDOs, Transformada de Laplace e Fourier 🟡

- `math-engine/app/solvers/odes.py`: EDOs de 1ª e 2ª ordem (`dsolve`), PVI, Laplace e inversa.
- Campo de direções (`web/src/app/lab/slope-fields/`), 100% no navegador.
- Séries de Fourier com animação das somas parciais.
- Passos por rota: exemplos clássicos (separável, linear, coeficientes constantes).

**Schema:** nenhuma mudança.

---

## 4. Comparador de Métodos de Resolução 🟡

A mesma expressão resolvida por estratégias diferentes (Substituição Trigonométrica × Por Partes × Frações Parciais; L'Hôpital × Taylor), em uma árvore clicável que destaca a regra de cada passo.

- **Risco:** depende de o SymPy suportar cada estratégia (`manualintegrate`, `apart`, `integrate(..., meijerg=True)`). Começar com um conjunto curado de 10 a 15 exemplos e só depois abrir para expressões livres.

**Schema:** nenhuma mudança.

---

## 5. Regiões 3D & Troca de Coordenadas 🔴

O aluno digita inequações e o app desenha o sólido de integração; converte limites entre Cartesianas, Cilíndricas e Esféricas (destacando o Jacobiano `r` e `ρ² sin φ`) e permite inverter a ordem de integração (Fubini).

- **Por que é grande:** exige renderizar regiões implícitas em 3D (*marching cubes* ou amostragem) e conversão simbólica de limites com muitos casos de borda.
- **Implementação:** novo `math-engine/app/geometry/region_converter.py` + componente `web/src/components/visual-3d/Region.tsx` + página `web/src/app/regions-3d/`. Começar por sólidos clássicos (esfera, cone, paraboloide, cilindro) antes de aceitar inequações livres.

**Schema:** adicionar `REGION_3D` ao enum `GraphMode` para salvar e compartilhar cenas.

---

## 6. Árvore de Pré-Requisitos (Diagnóstico de Base) 🟡

Mapa em grafo ligando Matemática Básica até Cálculo 4. Dois erros seguidos num tópico associados a uma lacuna anterior disparam um card de revisão direcionada.

**Schema:** definir o grafo em `web/content/prerequisites.ts` e usar só `TopicProgress` + `ErrorCard.topicSlug` (sem tabela nova). Se um dia precisar de consultas no banco: `TopicPrerequisite (topicSlug, prerequisiteSlug)`.

---

## 7. Ementa Flexível 🟡

Presets por universidade (ex.: UFAL – Engenharia) e ementa personalizada, permitindo reordenar blocos entre C1–C4 (por exemplo, Vetorial no C3 ou no C4).

**Schema:** `Syllabus (name, isPreset, ownerId?)` + `SyllabusItem (syllabusId, topicSlug, course, orderIndex)` + `User.syllabusId?`.

---

## 8. Plano de Estudos até a Prova 🟢

O aluno informa a data da prova e os tópicos cobrados. O sistema distribui por dia: aulas, revisões do SM-2 e, quando existirem, exercícios e simulados. Se o aluno atrasar, o plano é redistribuído.

**Schema:** `StudyPlan (userId, examDate, topicSlugs[])` + `StudyTask (planId, date, type, refSlug, done)`.

---

## 9. Gerador de Exercícios Verificados 🔴

O Gemini cria enunciado + gabarito sugerido; o SymPy resolve de forma independente; somente se os dois baterem a questão é exibida e salva no banco (`Exercise.verified = true`).

- **Fluxo:** Gemini gera (JSON validado por Zod) → FastAPI resolve → `equivalence` compara → bateu: salva · divergiu: tenta uma vez mais · falhou de novo: cai num exercício curado.
- **Calibração:** por tópico, dificuldade e lacunas do aluno (categorias mais frequentes no Caderno de Erros).
- **Por que vem tarde:** exige que o parser, a equivalência e o `step_checker` estejam bem sólidos, e cada tipo de exercício precisa de um resolvedor independente. Como cada questão aprovada é reaproveitada, o banco cresce sozinho e o custo de IA cai com o tempo.
- **Atalho possível:** começar com ~40 questões curadas à mão (`source = CURATED`) e deixar a geração por IA para depois.

**Schema:** `Exercise` (ver bloco do item 10) e `ExerciseAttempt (userId, exerciseId, submittedLatex, isCorrect, errorCategory, firstWrongStep)`.

---

## 10. ⭐ Modo Simulado (P1 / P2 / P3) 🔴

Provas cronometradas por unidade (P1, P2, P3), com questões de dificuldade calibrada, correção que dá nota parcial pelo desenvolvimento e exportação em PDF. Continua sendo uma funcionalidade essencial do projeto; fica por último porque reúne tudo o que vem antes.

**Como funciona:**
1. O aluno escolhe a prova (ex.: P2 = integrais + séries), duração e dificuldade.
2. O sistema monta a prova sorteando questões do banco, com pesos por questão.
3. Cronômetro na tela; o aluno responde digitando os passos (MathLive).
4. Ao enviar, o `step_checker` avalia cada resposta:
   - resposta final correta → nota cheia;
   - resposta errada → nota parcial proporcional aos passos corretos antes do primeiro erro.
5. Resultado com nota, erro por questão e botão *"mandar erros para o Caderno de Erros"*, fechando o ciclo com o SM-2.
6. Versão para imprimir (`@media print`, A4) com gabarito separado.

**Pré-requisito:** banco de exercícios com gabarito verificado (item 9, ou as questões curadas à mão).

**O que muda no `web/prisma/schema.prisma`:**

```prisma
enum ExerciseSource {
  CURATED
  AI_VERIFIED
}

enum ExamStatus {
  IN_PROGRESS
  SUBMITTED
  GRADED
}

model Exercise {
  id            String             @id @default(cuid())
  topicSlug     String
  difficulty    Int                // 1..5
  statementMd   String
  expectedLatex String
  stepSolution  Json
  source        ExerciseSource
  verified      Boolean            @default(false)
  createdAt     DateTime           @default(now())
  questions     MockExamQuestion[]

  @@index([topicSlug, difficulty])
}

model MockExam {
  id          String             @id @default(cuid())
  userId      String
  title       String             // "P2 — Integrais e Séries"
  durationMin Int
  status      ExamStatus         @default(IN_PROGRESS)
  score       Float?
  maxScore    Float?
  startedAt   DateTime           @default(now())
  submittedAt DateTime?
  user        User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  questions   MockExamQuestion[]

  @@index([userId, startedAt])
}

model MockExamQuestion {
  id             String   @id @default(cuid())
  examId         String
  exerciseId     String
  position       Int
  points         Float
  submittedLatex String?
  earnedPoints   Float?
  firstWrongStep Int?
  exam           MockExam @relation(fields: [examId], references: [id], onDelete: Cascade)
  exercise       Exercise @relation(fields: [exerciseId], references: [id])

  @@unique([examId, position])
}
```

Adicionar `mockExams MockExam[]` em `User`. Novas rotas: `GET/POST /api/exams` e `POST /api/exams/[id]/submit`.

---

## Regra para Qualquer Nova Feature

Ela se encaixa em um dos pontos de extensão do `ARCHITECTURE.md` (novo solver, novo lab, novo conteúdo, nova tabela ou nova tool da IA)? Se sim, entra sem refatoração.
  id             String   @id @default(cuid())
  examId         String
  exerciseId     String
  position       Int
  points         Float
  submittedLatex String?
  earnedPoints   Float?
  firstWrongStep Int?
  exam           MockExam @relation(fields: [examId], references: [id], onDelete: Cascade)
  exercise       Exercise @relation(fields: [exerciseId], references: [id])

  @@unique([examId, position])
}
```

Adicionar `mockExams MockExam[]` em `User`. Novas rotas: `GET/POST /api/exams`, `POST /api/exams/[id]/submit`.

---

## Regra para Qualquer Nova Feature

Ela se encaixa em um dos [pontos de extensão](./ARCHITECTURE.md#15-como-o-projeto-cresce-pontos-de-extensão) (novo solver, novo lab, novo conteúdo, nova tabela ou nova *tool* da IA)? Se sim, entra sem refatoração.