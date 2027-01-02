# ROADMAP.md — DelHess: Próximos Passos e Expansões

O MVP (ver [ARCHITECTURE.md](./ARCHITECTURE.md)) é propositalmente enxuto. Este documento reúne tudo o que foi adiado.

**Critério de ordem:** do mais simples e objetivo (ferramentas com resultado visível e verificável: cálculo, gráficos, curvas, regiões) para o mais complexo (features que dependem de um banco de questões e de muita lógica de correção). Cada etapa reaproveita o que a anterior construiu.

**Esforço:** 🟢 pequeno (1–3 dias) · 🟡 médio (1–2 semanas) · 🔴 grande (2+ semanas)

## Sequência de desenvolvimento do MVP

Esta sequência sincroniza o roadmap com a execução atual. As fases 0, 1 e 2 estão concluídas; a Fase 3 teve seu escopo funcional básico validado e encerra a entrega da calculadora conectada. A Fase 4 — Visual está em andamento: 4.1, 4.2 e 4.3a–4.3c foram implementadas e validadas funcionalmente. A próxima etapa é a 4.3d. O build final de produção e o resultado técnico agregado após o último ajuste ainda precisam ser registrados; as pendências do escopo original continuam abaixo.

| Fase | Escopo | Estado |
| :--- | :--- | :--- |
| **0 — Fundação** | Configuração e infraestrutura inicial do projeto | Concluída |
| **1 — Interface** | Identidade visual, responsividade, navegação, componentes matemáticos e interfaces demonstrativas | Concluída; previews não são funcionalidades conectadas |
| **2 — Motor matemático** | Serviço independente FastAPI + SymPy, parser, solvers, segurança e testes | Concluída |
| **3 — Calculadora integrada** | Integração do frontend com o motor e apresentação de resultados; passos e histórico adiados | Escopo funcional básico concluído; build final a confirmar |
| **4 — Visual** | Estúdio 2D/3D, permalinks e laboratórios | Em andamento; 4.1–4.3c validadas funcionalmente, 4.3d próxima |
| **5 — IA verificada** | Tutor Gemini com ferramentas simbólicas e cota diária | Planejada |
| **6 — Corretor + Caderno de Erros** | Verificação de passos, dicas e SM-2 | Planejada |
| **7 — Acabamento** | Pegadinhas, formulário, dashboard, aulas e demo | Planejada |

### Subetapas da Fase 3

| Subetapa | Escopo | Estado |
| :--- | :--- | :--- |
| **3.1 — Parser matemático** | Conversão LaTeX, cobertura matemática e testes | Implementada |
| **3.2 — Camada de comunicação** | Contratos, cliente HTTP, Route Handler, segurança e testes de API | Implementada |
| **3.3 — Operações matemáticas** | Derivadas, limites, integrais múltiplas, séries e cálculo vetorial | Implementada |
| **3.4 — Interface e experiência** | Campos, labels, foco, estados, MathLive e apresentação dos resultados | Implementada; revisão visual local aprovada pelo desenvolvedor |
| **3.5 — Documentação** | README, arquitetura, roadmap, configuração e busca global | Implementada; documentação consolidada e presets validados |
| **3.6 — Validação final** | Regressões, navegador, integração real, build e registro Git | Validação funcional aprovada; build de produção não registrado |

A validação funcional da calculadora foi aprovada pelo desenvolvedor, inclusive integrais múltiplas, atalhos vazios, formas de vetor e erros de entrada. O ambiente de revisão executou 75 testes de lógica com sucesso após os últimos ajustes. A busca marca como disponíveis as operações efetivamente conectadas; isso não equivale à existência de uma demonstração didática, nem à conclusão de todo o MVP.

### Pendências do escopo original da calculadora

As seguintes capacidades não constam como implementadas na versão atual. Foram mantidas como pendências explícitas do escopo original, sem bloquear a transição para a Fase 4 após a validação funcional da calculadora básica. A etapa exata de entrega desses itens ainda deve ser planejada; este registro não amplia o escopo da Fase 4.

- [ ] Permalink que reproduza expressão e parâmetros (os links de busca abrem somente presets).
- [ ] Histórico recente local e futura sincronização/persistência.
- [ ] Cópia da saída LaTeX e expressão/código SymPy.
- [ ] Passos de resolução verificáveis e apresentação progressiva, sem inventar passos quando o motor retornar somente o resultado.
- [ ] Derivação implícita de equações; derivada parcial em relação a uma variável já está implementada.

### Checklist da validação 3.6

- [ ] Preservar o registro histórico da validação 3.6; os testes de lógica executados isoladamente passaram (75/75). O desenvolvedor confirmou a validação funcional da Fase 3; o build final e o registro agregado da versão atual ficam na validação da Fase 4.
- [x] Testar o motor independente com pytest e compileall no ambiente Python 3.13 (48 testes aprovados na Fase 2; backend preservado nos ajustes finais da Fase 3).
- [x] Validar os cinco grupos de operações com Next.js e FastAPI ativos; incluir Hessiana, divergente, rotacional, integral múltipla, limite inexistente, integral divergente e expressão inválida.
- [x] Conferir a pesquisa e os presets de navegação, destinos desconhecidos e estados dos módulos futuros.
- [x] Conferir responsividade, temas, teclado matemático, controles, erros e sequência de interações no navegador, conforme testes manuais do desenvolvedor.
- [x] Documentar resultados, limitações e pendências do escopo original da calculadora básica.
- [x] Documentar a configuração local de `MATH_ENGINE_URL` e `MATH_ENGINE_API_KEY`, sem versionar credenciais.
- [x] Fase 3 registrada no Git conforme confirmação do desenvolvedor; manter revisão de diff e segredos antes de novos commits.

### Subetapas da Fase 4 — Visual

| Subetapa | Escopo | Estado |
| :--- | :--- | :--- |
| **4.1 — Base matemática e visual** | AST numérico seguro, contratos de cena, budgets de renderização, instalação Three.js/R3F | Concluída |
| **4.2 — Motor 2D** | Canvas HiDPI, grade, eixos, proporção 1:1, pan, zoom, gestos, temas e layout responsivo | Concluída |
| **4.3a — Camadas e parâmetros** | Até 8 camadas, 6 parâmetros dinâmicos, estilos, inspetor de pontos | Concluída |
| **4.3b — Tipos de curvas** | Cartesianas, paramétricas, polares, curvas de nível e implícitas; constantes, Marching Squares e tratamento de lacunas | Concluída |
| **4.3c — Análise diferencial e integral** | Derivada, tangente, integral assinada, resultados simbólicos, colagem e circunflexo físico | Validada funcionalmente pelo desenvolvedor |
| **4.3d — Análise de funções** | Raízes, interseções, pontos críticos, extremos, monotonicidade, inflexões, concavidade, domínio, continuidade e assíntotas | **Próxima; não iniciada** |
| **4.4 — Motor 3D** | Superfícies, curvas e interação de câmera; plano tangente 3D | Planejada |
| **4.5 — Campos vetoriais** | Visualização 2D/3D de campos e grandezas vetoriais | Planejada |
| **4.6 — Laboratórios** | Taylor, Gradiente + Plano Tangente 3D, Divergente/Rotacional | Planejada |
| **4.7 — Integração** | Permalinks, estado de cena, busca global e navegação | Planejada |
| **4.8 — Performance e acessibilidade** | Orçamentos, dispositivos móveis, teclado, contraste e regressões | Planejada |
| **4.9 — Validação final** | Integração, regressões, build, navegador e documentação | Planejada |

A subdivisão 4.3a–4.3d detalha a entrega do Estúdio 2D, sem modificar a ordem das demais subfases.

#### Entrega validada até 4.3c

- [x] Traçado coexistente dos cinco tipos 2D, com configuração de cores e estilos, intervalos, níveis e sliders.
- [x] Pan, zoom, inspeção de coordenadas e layout responsivo; expansão restrita ao desktop.
- [x] Campos de constantes com validação de valores reais e finitos; seletor de tipo personalizado.
- [x] Derivada aproximada, reta tangente de inclinação finita e preenchimento de integral assinada (acima/abaixo do eixo), exclusivamente para camadas cartesianas.
- [x] Consultas simbólicas de derivada e integral pelos endpoints existentes, com invalidação de resultado após alterações.
- [x] Colagem normalizada de potências, funções, multiplicação, divisão e módulo; teclado físico ABNT2 com navegação nativa de expoente e supressão de dupla entrada.
- [x] Validação manual dos cálculos e interações reportada pelo desenvolvedor. Na 4.3b, a suíte agregada passou 141 casos (80 unitários, 9 avaliador, 16 visual, 11 API, 25 busca); a suíte visual foi ampliada para 29 casos e passou em execução adaptada de revisão.
- [ ] Registrar a execução final de `npm test`, `npm run lint` e `npm run typecheck` após o último patch e o commit/push da 4.3c. Build de produção permanece na validação final.

#### Próxima entrega: 4.3d — Análise de funções

- [ ] Analisar raízes e interseções com os eixos e entre funções cartesianas.
- [ ] Identificar pontos críticos, máximos/mínimos locais, monotonicidade, pontos de inflexão e concavidade, distinguindo candidatos de classificações comprovadas.
- [ ] Analisar domínio, continuidade, singularidades e assíntotas (verticais, horizontais e oblíquas) quando demonstráveis.
- [ ] Definir contratos de análise, ampliar o FastAPI/SymPy somente quando necessário; manter validação, timeout, isolamento e tratamento de estados inconclusivos.
- [ ] Distinguir resultados simbólicos de aproximações restritas ao intervalo analisado; não usar amostragem como prova, nem prometer enumeração completa de zeros em domínio infinito.
- [ ] Integrar ferramentas em painel compacto de análise cartesiana, com marcadores e resultados, sem alterar desnecessariamente o layout ou os cinco tipos atuais.
- [ ] Validar polinômios, funções trigonométricas, racionais, módulos, raízes, descontinuidades e casos indecidíveis. Executar regressões dos dois serviços e verificar cancelamento e respostas obsoletas.

Não antecipar o 3D, campos vetoriais ou laboratórios nesta subetapa. O estado de análise por camada é local; a extensão do schema versionado e o permalink completo permanecem na 4.7.

Os itens numerados abaixo mantêm sua ordem e conteúdo. Suas dependências devem ser lidas considerando as novas fases acima; funcionalidades futuras e a expansão curricular continuam fora do escopo imediato do MVP.

A pesquisa global contextual é transversal à interface: usa catálogo local modular, não altera a ordem nem antecipa os módulos matemáticos deste roadmap. Cada resultado deve refletir a disponibilidade real da rota ou ferramenta correspondente.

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

Ela se encaixa em um dos [pontos de extensão](./ARCHITECTURE.md#15-como-o-projeto-cresce-pontos-de-extensão) (novo solver, novo lab, novo conteúdo, nova tabela ou nova *tool* da IA)? Se sim, entra sem refatoração.
---

## 11. Expansão Curricular (planejamento futuro)

Este inventário complementa a ordem e as funcionalidades já planejadas acima; não as substitui e não amplia o escopo imediato do MVP. A implementação deve permitir adaptação entre instituições, manter tópicos com identificadores estáveis para progresso e ferramentas e organizar o conteúdo em unidades versionadas.

- **Cálculo I:** limites laterais, infinitos e no infinito; continuidade; assíntotas; teoremas de limites e continuidade; derivada da inversa; máximos e mínimos; concavidade; inflexão; otimização.
- **Cálculo II:** técnicas de integração; integrais impróprias; sólidos de revolução; sequências; séries e testes de convergência.
- **Cálculo III:** cálculo multivariável; multiplicadores de Lagrange; integrais múltiplas; campos vetoriais; teoremas de Green, Gauss e Stokes.
- **Cálculo IV e conteúdos avançados:** EDOs; sistemas diferenciais; transformadas de Laplace e Fourier; séries de Fourier; introdução às EDPs.

Ferramentas especializadas futuras podem cobrir análise de convergência, sólidos e coordenadas, campos de direções, séries de Fourier e sistemas diferenciais. Planejá-las como módulos independentes associados a tópicos, com contratos tipados de entrada e saída, validação e limites explícitos. Cálculos devem usar capacidades verificáveis; visualizações podem operar no navegador quando apropriado. A integração ao tutor requer contratos validados e identificação da origem dos resultados. Esse planejamento não implementa ferramentas nem altera o escopo do MVP.
