# MergeCost — Spec 007 — MVP Pilot Readiness

## 1. Objetivo da atividade

Preparar o MergeCost para validação real com usuários.

Nas Specs anteriores:

- Spec 001 criou a CLI local com análise por repo/branch.
- Spec 002 adicionou contexto Git local.
- Spec 003 adicionou custo por Pull Request no GitHub.
- Spec 004 adicionou importadores de logs de agentes.
- Spec 005 adicionou dashboard local/web.
- Spec 006 preparou packaging, distribuição e developer experience.

Nesta Spec 007, o objetivo é transformar o MVP técnico em um experimento de mercado com 3–5 usuários ou times reais.

A pergunta central do piloto é:

> Times que usam IA para desenvolver software sentem dor suficiente para medir custo de IA por PR?

E a pergunta secundária é:

> Eles confiam em instalar uma CLI local privacy-first para medir isso?

---

## 2. Resultado esperado

Ao final desta spec, o projeto deve ter:

- landing page simples;
- mensagem de posicionamento clara;
- fluxo de onboarding para piloto;
- demo report;
- demo script;
- checklist de privacidade;
- guia de instalação para piloto;
- formulário de feedback;
- roteiro de entrevista;
- métricas de validação;
- critérios de decisão: continuar, ajustar, pivotar ou matar.

O objetivo não é escalar vendas ainda. O objetivo é descobrir se existe uma dor real e urgente.

---

## 3. Hipótese principal

A hipótese principal do MergeCost é:

> Times que usam Claude Code, Codex, Cursor, Copilot ou outros coding agents estão começando a gastar mais com IA e precisam entender quanto desse custo vira entrega real de software.

A frase prática:

> Quanto custou em IA cada PR do seu time?

---

## 4. Hipóteses que o piloto deve validar

### Hipótese 1 — Dor

Usuários têm dificuldade real para saber quanto gastam com IA por entrega de engenharia.

Sinais positivos:

- usuário já reclamou de custo de IA;
- usuário não sabe explicar custo por PR/repo/time;
- usuário quer comparar Claude Code vs Codex vs Cursor;
- usuário quer saber gasto em branches que não viraram merge;
- usuário já teve susto com conta/limite/token usage.

---

### Hipótese 2 — Valor

Usuários consideram útil ver custo por PR, não apenas tokens totais.

Sinais positivos:

- usuário entende rapidamente a proposta;
- usuário diz que mostraria isso para CTO/lead;
- usuário pede relatório semanal;
- usuário pergunta sobre time/repo/projeto;
- usuário compara com custo humano, consultoria ou projeto.

---

### Hipótese 3 — Confiança

Usuários aceitariam rodar uma CLI local metadata-only.

Sinais positivos:

- usuário aceita instalar via `npx mergecost`;
- usuário aceita usar token GitHub read-only;
- usuário valoriza não enviar código/prompt;
- usuário pergunta sobre self-host/local-first;
- usuário não bloqueia por segurança quando explicado.

---

### Hipótese 4 — Wedge

O wedge “AI cost per pull request” é mais forte do que “token tracker”.

Sinais positivos:

- usuário repete a frase;
- usuário lembra do produto pela frase;
- usuário prefere isso a um dashboard genérico de tokens;
- usuário pede integração com GitHub/Jira/Linear.

---

## 5. Público para piloto

### Perfil ideal 1 — Dev heavy user de IA

- Usa Claude Code, Codex, Cursor, Copilot ou Gemini CLI diariamente.
- Trabalha em repositórios GitHub.
- Faz PRs com frequência.
- Pode instalar CLI local.
- Quer entender gasto pessoal ou do projeto.

### Perfil ideal 2 — Tech Lead / Engineering Manager

- Time pequeno ou médio usando IA.
- Preocupado com produtividade, custo e entrega.
- Quer relatório por repo, PR ou dev.
- Pode influenciar adoção do time.

### Perfil ideal 3 — CTO de startup

- Incentivou uso de IA no time.
- Vê custo de IA crescendo.
- Quer saber se está gerando ROI.
- Pode pagar por versão Team no futuro.

### Perfil ideal 4 — Consultoria de software

- Usa IA para acelerar entregas.
- Precisa entender margem por projeto.
- Pode querer custo por cliente/repo.
- Dor de custo é mais diretamente ligada a lucro.

---

## 6. Quem evitar no piloto inicial

Evitar inicialmente:

- empresas muito grandes com processo de segurança demorado;
- times que não usam GitHub;
- usuários que só usam ChatGPT manualmente, sem coding agent;
- usuários que não fazem PR;
- ambientes extremamente regulados;
- pessoas que querem dashboard SaaS completo antes de testar;
- usuários que querem medir produtividade individual de forma punitiva.

---

## 7. Posicionamento para landing page

### Headline principal

```text
AI cost per pull request.
```

### Subheadline

```text
MergeCost shows how much Claude Code, Codex, Cursor and other AI coding tools cost per PR, repo and branch — without uploading your code or prompts.
```

### Versão em português

```text
Custo de IA por pull request.
```

```text
O MergeCost mostra quanto Claude Code, Codex, Cursor e outras ferramentas de IA custam por PR, repositório e branch — sem enviar seu código ou prompts.
```

---

## 8. Propostas de valor

### Para dev

```text
See where your AI tokens went.
```

```text
Descubra quais branches e PRs consumiram mais IA.
```

### Para tech lead

```text
Understand AI spend by repo and pull request.
```

```text
Entenda o custo de IA por repositório e pull request.
```

### Para CTO

```text
Stop measuring token volume. Measure shipped value.
```

```text
Pare de medir volume de tokens. Meça entrega.
```

### Para consultoria

```text
Know how AI cost affects project margin.
```

```text
Entenda como o custo de IA impacta a margem de cada projeto.
```

---

## 9. Landing page MVP

A landing page pode ser simples, estática e direta.

### Estrutura recomendada

1. Hero
2. Problema
3. Como funciona
4. Exemplo de relatório
5. Privacidade
6. Quem deve usar
7. CTA para piloto
8. FAQ

---

## 10. Hero

```text
AI cost per pull request.

MergeCost helps engineering teams understand how much AI coding tools cost per PR, repo and branch — locally, without uploading code or prompts.

[Join private pilot] [View demo report]
```

---

## 11. Problema

```text
Your AI coding bill is growing.
But do you know which pull requests caused it?
```

Pontos:

- Times estão usando mais agentes de código.
- Tokens e custos crescem rápido.
- Dashboards de providers mostram uso geral.
- Mas eles não respondem qual PR, branch ou entrega consumiu esse custo.

---

## 12. Como funciona

```text
1. Import local AI usage metadata
2. Connect GitHub pull request metadata
3. Generate cost per PR report
4. Open local dashboard
```

Comandos exemplo:

```bash
npx mergecost import --source claude-code --output ./.mergecost/sessions.json
npx mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo --format json --output ./.mergecost/pr-cost-report.json
npx mergecost dashboard
```

---

## 13. Exemplo de relatório

Mostrar exemplo visual ou tabela:

| PR | Status | AI spend | Tokens | Sessions | Confidence |
|---:|---|---:|---:|---:|---|
| #187 Refatoração OCR | closed without merge | US$ 31.88 | 8.9M | 1 | high |
| #184 Parser Banco Inter | merged | US$ 6.42 | 1.8M | 2 | high |
| #190 Ajuste validação OFX | open | US$ 12.10 | 3.2M | 5 | medium |

Texto:

```text
Find expensive PRs, unmerged AI spend and branches that burned tokens without shipping.
```

---

## 14. Privacidade

Bloco obrigatório:

```text
Privacy-first by default

- Runs locally
- No code upload
- No prompt upload
- No model response upload
- No telemetry by default
- GitHub access is read-only metadata
- Dashboard processes reports in your browser
```

Versão PT:

```text
Privacidade por padrão

- Roda localmente
- Não envia código
- Não envia prompts
- Não envia respostas dos modelos
- Não envia telemetria por padrão
- Acesso ao GitHub usa apenas metadados de PR
- Dashboard processa relatórios no navegador
```

---

## 15. Quem deve usar

```text
Built for:
- Developers using Claude Code, Codex, Cursor or Copilot
- Tech leads managing AI-assisted teams
- CTOs trying to understand AI coding ROI
- Software consultancies tracking project margins
```

---

## 16. CTA do piloto

CTA principal:

```text
Join private pilot
```

Campos do formulário:

- Nome
- Email
- Cargo
- Empresa/time
- Ferramentas de IA usadas
- GitHub/GitLab/Outro
- Tamanho do time
- Principal dor com custo de IA
- Aceitaria instalar CLI local? Sim/Não

---

## 17. FAQ inicial

### Does MergeCost upload my code?

```text
No. The MVP is local-first and metadata-only. It does not upload source code, prompts, model responses, diffs or file contents.
```

### Which tools are supported?

```text
The MVP starts with generic JSONL, Claude Code-style logs and experimental Codex-style logs. More importers can be added based on pilot feedback.
```

### Does it support GitHub?

```text
Yes. The MVP uses GitHub pull request metadata to attribute AI cost to PRs. It does not read source code.
```

### Is this for tracking developers?

```text
No. MergeCost is designed for AI cost visibility, repo-level budgeting and delivery analytics. It should not be used as a punitive individual productivity tracker.
```

### Is it SaaS?

```text
The MVP runs locally. A team dashboard or self-hosted version may come later based on pilot feedback.
```

---

## 18. Onboarding do piloto

Criar arquivo:

```text
docs/PILOT_ONBOARDING.md
```

### Fluxo do piloto

```text
1. Install MergeCost
2. Run doctor
3. Import AI sessions
4. Generate branch report
5. Generate PR cost report
6. Open dashboard
7. Share feedback
```

### Comandos

```bash
npx mergecost init
npx mergecost doctor
npx mergecost import --source claude-code --output ./.mergecost/sessions.json
npx mergecost scan --input ./.mergecost/sessions.json --since 14d
export GITHUB_TOKEN=ghp_xxx
npx mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo --since 14d --format json --output ./.mergecost/pr-cost-report.json
npx mergecost dashboard
```

---

## 19. Demo flow

Criar um fluxo de demonstração que funcione sem dados reais.

### Arquivos demo

```text
samples/demo-sessions.json
samples/demo-pr-cost-report.json
dashboard/public/demo/pr-cost-report-demo.json
```

### Comandos demo

```bash
npx mergecost scan --input ./samples/demo-sessions.json --since 30d
npx mergecost dashboard
```

No dashboard, usar botão:

```text
Load demo report
```

---

## 20. Checklist de privacidade para piloto

Criar arquivo:

```text
docs/PRIVACY_CHECKLIST.md
```

Conteúdo:

```text
Before running MergeCost in a real repository:

[ ] Add `.mergecost/` to `.gitignore`
[ ] Use a GitHub token with read-only permissions
[ ] Do not use `--include-raw` unless debugging locally
[ ] Inspect generated sessions file before sharing
[ ] Confirm sessions file does not contain prompts or code
[ ] Use local dashboard for review
[ ] Do not commit generated reports unless intended
```

---

## 21. Formulário de feedback

Criar arquivo:

```text
docs/PILOT_FEEDBACK_FORM.md
```

Perguntas:

### Sobre a dor

```text
1. Antes do MergeCost, você sabia quanto gastava de IA por PR?
2. Essa informação é útil para você ou seu time?
3. O que você faz hoje para acompanhar custos de IA?
4. Você já teve problema com gasto excessivo de tokens/IA?
```

### Sobre o produto

```text
5. O setup foi fácil?
6. O comando `doctor` ajudou?
7. O importador funcionou com seus logs reais?
8. A atribuição PR/branch fez sentido?
9. O dashboard foi claro?
10. O que faltou para você usar semanalmente?
```

### Sobre valor

```text
11. Você pagaria por isso individualmente?
12. Seu time/empresa pagaria por isso?
13. Qual preço mensal pareceria razoável?
14. Você preferiria CLI local, dashboard SaaS ou self-hosted?
15. Qual integração seria obrigatória para adoção?
```

### Sobre confiança

```text
16. Você ficou confortável com privacidade?
17. O que precisaria estar documentado para seu time aceitar?
18. Alguma política de segurança bloquearia uso?
```

### NPS qualitativo

```text
19. De 0 a 10, quão decepcionado você ficaria se o MergeCost deixasse de existir?
20. Quer participar de um segundo piloto?
```

---

## 22. Roteiro de entrevista

Criar arquivo:

```text
docs/PILOT_INTERVIEW_SCRIPT.md
```

### Abertura

```text
Obrigado por testar o MergeCost. A ideia desta conversa não é vender, é entender se a dor existe e onde o produto falha.
```

### Perguntas

```text
1. Quais ferramentas de IA você usa hoje para desenvolver?
2. Você sabe quanto elas custam por semana/mês?
3. Alguém no seu time acompanha esse custo?
4. Você já quis saber quanto uma feature/PR custou em IA?
5. O relatório por PR foi surpreendente ou óbvio?
6. Qual métrica chamou mais atenção?
7. Qual métrica parece inútil?
8. Você usaria isso sozinho ou só em time?
9. Quem seria o comprador dentro da empresa?
10. O que impediria adoção?
```

### Fechamento

```text
Se o MergeCost gerasse um relatório semanal automático com custo por PR, repo e unmerged spend, você usaria?
```

---

## 23. Métricas do piloto

### Métricas de aquisição

- visitantes da landing page;
- taxa de conversão para waitlist;
- número de pessoas que aceitam instalar;
- número de pessoas que completam setup.

### Métricas de ativação

- `doctor` executado com sucesso;
- import concluído;
- scan concluído;
- pr-cost concluído;
- dashboard aberto;
- demo carregada.

### Métricas de valor

- usuário encontrou pelo menos 1 PR caro;
- usuário encontrou unmerged AI spend;
- usuário compartilhou relatório com alguém;
- usuário pediu integração adicional;
- usuário pediu relatório recorrente;
- usuário perguntou preço.

### Métricas de confiança

- usuário aceitou rodar localmente;
- usuário aceitou token GitHub read-only;
- usuário não bloqueou por privacidade;
- usuário solicitou self-hosted;
- usuário pediu documentação de segurança.

---

## 24. Critérios de sucesso do piloto

### Sinal forte

```text
5 pilotos convidados
3 rodam a CLI
2 geram relatório real
1 diz que pagaria ou quer usar semanalmente
```

### Sinal muito forte

```text
5 pilotos convidados
4 rodam a CLI
3 geram relatório real
2 compartilham com time/gestor
1 pede versão team ou self-hosted
```

### Sinal fraco

```text
Pessoas acham interessante, mas ninguém instala.
```

### Sinal negativo

```text
Pessoas instalam, mas o relatório não muda nenhuma decisão e ninguém quer repetir o uso.
```

---

## 25. Critérios de decisão

### Continuar

Continuar se:

- pelo menos 3 pessoas rodam a CLI;
- pelo menos 2 relatórios reais são gerados;
- pelo menos 1 pessoa diz que usaria de novo;
- privacidade não bloqueia;
- o insight de custo por PR gera reação clara.

### Ajustar

Ajustar se:

- usuários querem a ideia, mas importadores falham;
- setup é difícil;
- dashboard confunde;
- attribution é pouco confiável;
- usuários querem GitLab/Jira/Linear antes.

### Pivotar

Pivotar se:

- usuários não ligam para PR;
- usuários ligam mais para budget por dev/repo;
- consultorias ligam mais para custo por cliente/projeto;
- o valor está mais em relatórios para CTO do que em CLI de dev.

### Matar ou pausar

Pausar se:

- ninguém instala;
- ninguém entende a dor;
- token cost não é problema real para o público;
- ferramenta é vista como vigilância negativa;
- dados necessários são difíceis demais de obter com segurança.

---

## 26. Riscos do piloto

### Risco 1 — Importadores falham

Mitigação:

- ter generic JSONL;
- ter demo report;
- pedir logs sintéticos;
- permitir import manual.

### Risco 2 — Privacidade bloqueia

Mitigação:

- local-first;
- metadata-only;
- PRIVACY.md;
- SECURITY.md;
- checklist;
- não exigir upload.

### Risco 3 — Produto parecer vigilância

Mitigação:

- linguagem focada em custo, orçamento e entrega;
- evitar ranking punitivo de dev;
- enfatizar repo/PR/processo;
- FAQ específico.

### Risco 4 — Attribution imperfeita

Mitigação:

- confidence score;
- mostrar unassigned;
- aceitar ajuste futuro;
- coletar feedback sobre falsos positivos.

### Risco 5 — Usuário quer SaaS pronto

Mitigação:

- explicar que piloto é local-first;
- oferecer roadmap team/self-hosted;
- validar se pagaria por isso.

---

## 27. Backlog pós-piloto

Dependendo do feedback, priorizar:

### Se importadores forem o gargalo

- melhorar Claude Code importer;
- adicionar Cursor importer;
- adicionar Copilot usage importer;
- adicionar OpenRouter importer;
- adicionar configuração manual de paths.

### Se attribution for o gargalo

- permitir ajuste manual de PR;
- usar commits para reforçar match;
- usar GitHub branch history;
- usar local git reflog;
- mostrar confidence mais detalhada.

### Se visualização for o gargalo

- melhorar dashboard;
- adicionar gráficos;
- adicionar relatório semanal;
- export PDF/Markdown;
- filtros avançados.

### Se valor B2B aparecer

- versão Team;
- GitHub App;
- self-hosted;
- dashboard multi-repo;
- Slack report;
- SSO;
- retention de histórico.

### Se consultorias reagirem melhor

- custo por cliente;
- custo por projeto;
- margem estimada;
- tags por repo;
- export para relatório de projeto.

---

## 28. Artefatos a criar nesta spec

Criar arquivos:

```text
docs/PILOT_ONBOARDING.md
docs/PRIVACY_CHECKLIST.md
docs/PILOT_FEEDBACK_FORM.md
docs/PILOT_INTERVIEW_SCRIPT.md
docs/PILOT_SUCCESS_CRITERIA.md
docs/DEMO_SCRIPT.md
landing/README.md
landing/copy.md
samples/demo-sessions.json
samples/demo-pr-cost-report.json
```

Opcionalmente criar landing page estática simples:

```text
landing/index.html
landing/styles.css
```

Ou, se o projeto já tiver frontend, criar rota/página:

```text
dashboard/src/landing/LandingPage.tsx
```

---

## 29. Landing copy completa

Criar arquivo:

```text
landing/copy.md
```

Com conteúdo:

```markdown
# AI cost per pull request

MergeCost helps engineering teams understand how much AI coding tools cost per PR, repo and branch — locally, without uploading code or prompts.

## Your AI coding bill is growing

Claude Code, Codex, Cursor and Copilot are changing how software gets built. But most teams still cannot answer a simple question:

> Which pull requests caused our AI spend?

Provider dashboards show tokens and usage. MergeCost connects usage to engineering delivery.

## What MergeCost shows

- AI spend by pull request
- Cost per merged PR
- Unmerged AI spend
- Expensive branches
- Sessions not attributed to PRs
- Attribution confidence
- Local dashboard

## How it works

```bash
npx mergecost import --source claude-code --output ./.mergecost/sessions.json
npx mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo --format json --output ./.mergecost/pr-cost-report.json
npx mergecost dashboard
```

## Privacy-first

- Runs locally
- No code upload
- No prompt upload
- No model response upload
- No telemetry by default
- GitHub access uses pull request metadata only
- Dashboard runs locally in your browser

## Join the private pilot

We are looking for developers, tech leads and CTOs using AI coding tools heavily.

[Join private pilot]
```

---

## 30. Demo script

Criar arquivo:

```text
docs/DEMO_SCRIPT.md
```

Conteúdo sugerido:

```markdown
# MergeCost Demo Script

## Goal

Show how MergeCost answers: how much did each PR cost in AI?

## Steps

1. Show landing headline:
   AI cost per pull request.

2. Explain the problem:
   Teams know token usage, but not cost per shipped PR.

3. Run demo scan:

```bash
npx mergecost scan --input ./samples/demo-sessions.json --since 30d
```

4. Show PR cost report:

```bash
npx mergecost pr-cost --input ./samples/demo-sessions.json --repo demo/mergecost --format json --output ./.mergecost/pr-cost-report.json
```

5. Open dashboard:

```bash
npx mergecost dashboard
```

6. Load demo report.

7. Point out:
   - Total AI spend
   - Cost per merged PR
   - Unmerged AI spend
   - Most expensive PR
   - Closed without merge PR
   - Attribution confidence

8. Ask:
   Would this be useful with your real repos?
```

---

## 31. Pilot onboarding doc

Criar arquivo:

```text
docs/PILOT_ONBOARDING.md
```

Conteúdo mínimo:

```markdown
# MergeCost Private Pilot Onboarding

## Before you start

You need:

- Node.js 20+
- Git
- A GitHub repository
- Local AI coding usage logs or demo data
- Optional: GitHub token with read-only repo metadata access

## 1. Initialize

```bash
npx mergecost init
```

## 2. Check setup

```bash
npx mergecost doctor
```

## 3. Import sessions

```bash
npx mergecost import --source claude-code --output ./.mergecost/sessions.json
```

If import fails, use demo data:

```bash
cp ./samples/demo-sessions.json ./.mergecost/sessions.json
```

## 4. Analyze by branch

```bash
npx mergecost scan --input ./.mergecost/sessions.json --since 14d
```

## 5. Analyze by PR

```bash
export GITHUB_TOKEN=your_token
npx mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo --since 14d --format json --output ./.mergecost/pr-cost-report.json
```

## 6. Open dashboard

```bash
npx mergecost dashboard
```

## 7. Share feedback

Please answer the questions in PILOT_FEEDBACK_FORM.md.
```

---

## 32. Critérios de aceite

Esta spec será considerada concluída quando:

- `docs/PILOT_ONBOARDING.md` existir.
- `docs/PRIVACY_CHECKLIST.md` existir.
- `docs/PILOT_FEEDBACK_FORM.md` existir.
- `docs/PILOT_INTERVIEW_SCRIPT.md` existir.
- `docs/PILOT_SUCCESS_CRITERIA.md` existir.
- `docs/DEMO_SCRIPT.md` existir.
- `landing/copy.md` existir.
- `samples/demo-sessions.json` existir.
- `samples/demo-pr-cost-report.json` existir.
- O README apontar para o piloto privado.
- O dashboard conseguir carregar o demo report.
- O demo flow funcionar sem dados reais.
- A mensagem de privacidade estar clara.
- Os critérios de decisão do piloto estarem documentados.

---

## 33. Prompt direto para o Codex

Use o prompt abaixo para pedir a implementação:

```text
Você é um product engineer sênior com experiência em MVPs, developer tools e validação de produto. Implemente a Spec 007 do projeto MergeCost.

Objetivo: preparar o MergeCost para um piloto privado com 3–5 usuários ou times reais.

Requisitos principais:
- Criar documentação de piloto em `docs/`
- Criar `PILOT_ONBOARDING.md`
- Criar `PRIVACY_CHECKLIST.md`
- Criar `PILOT_FEEDBACK_FORM.md`
- Criar `PILOT_INTERVIEW_SCRIPT.md`
- Criar `PILOT_SUCCESS_CRITERIA.md`
- Criar `DEMO_SCRIPT.md`
- Criar `landing/copy.md`
- Criar ou atualizar demo data em `samples/demo-sessions.json` e `samples/demo-pr-cost-report.json`
- Garantir que o dashboard consiga carregar o demo report
- Atualizar README apontando para piloto privado, demo flow e privacidade
- A landing copy deve posicionar o produto como “AI cost per pull request”
- A documentação deve explicar que o MVP é local-first, metadata-only e sem upload de código/prompts/respostas
- Incluir critérios claros de sucesso, ajuste, pivot e pausa

Restrições:
- Não implementar SaaS/login/billing
- Não adicionar telemetria
- Não coletar dados remotos
- Não criar tracking de usuários
- Não transformar isso em campanha paga ainda

Critérios de aceite:
- Todos os arquivos de docs especificados devem existir
- Demo data deve ser válida e carregável no dashboard
- README deve conter seção de private pilot
- Privacy checklist deve ser claro
- Feedback form deve cobrir dor, produto, valor e confiança
- Success criteria deve deixar claro quando continuar, ajustar, pivotar ou pausar
```

---

## 34. Próximo passo após o MVP

Com as Specs 001–007 concluídas, o MergeCost estará pronto para o primeiro ciclo real de validação.

Próximas decisões possíveis:

### Se o piloto validar a dor

Criar:

```text
Spec 008 — Team/SaaS Architecture
Spec 009 — GitHub App Integration
Spec 010 — Weekly Reports and Slack Alerts
Spec 011 — Self-hosted Team Dashboard
```

### Se o gargalo for importação

Criar:

```text
Spec 008 — Claude Code Importer Hardening
Spec 009 — Cursor Importer
Spec 010 — Copilot/Codex Usage Importers
```

### Se consultorias mostrarem mais interesse

Criar:

```text
Spec 008 — Project/Client Cost Attribution
Spec 009 — Margin Report for Software Consultancies
```

### Se o produto parecer vigilância individual

Revisar posicionamento para:

```text
AI spend by repo and delivery flow
```

em vez de métricas por dev.

---

## 35. Resumo final

A Spec 007 fecha o MVP como experimento de produto.

O MergeCost não deve ser validado apenas porque a CLI funciona. Ele deve ser validado porque alguém real viu o relatório e disse:

> Eu precisava saber disso.

O sucesso do piloto não é gerar gráficos bonitos. É descobrir se a pergunta abaixo é valiosa o suficiente:

> Quanto custou em IA cada PR do seu time?

