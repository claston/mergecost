# MergeCost — Spec 005 — Dashboard Local/Web MVP

## 1. Objetivo da atividade

Criar o primeiro dashboard visual do MergeCost para analisar relatórios gerados pela CLI.

Nas Specs anteriores:

- Spec 001 criou a CLI local para calcular custo por repo/branch.
- Spec 002 adicionou contexto Git local.
- Spec 003 adicionou custo por Pull Request no GitHub.
- Spec 004 adicionou importadores de logs reais/sintéticos de agentes.

Nesta Spec 005, o objetivo é criar uma interface visual simples para o usuário carregar um relatório JSON gerado pela CLI e enxergar rapidamente:

- custo total de IA;
- custo por PR mergeado;
- gasto em PRs não mergeados;
- PRs mais caros;
- sessões não atribuídas;
- distribuição por status;
- confiança da atribuição;
- filtros básicos.

A primeira versão deve ser **local-first/frontend-only**. Não deve exigir backend, banco de dados, login ou upload para servidor.

---

## 2. Resultado esperado

Ao final da implementação, o usuário deve conseguir gerar um relatório pela CLI:

```bash
mergecost pr-cost --input ./sessions.json --repo owner/repo --since 14d --format json --output ./pr-cost-report.json
```

Depois abrir o dashboard local e importar esse arquivo:

```bash
mergecost dashboard
```

A CLI deve iniciar uma aplicação local em algo como:

```text
http://localhost:4317
```

No dashboard, o usuário deve conseguir:

1. Selecionar ou arrastar o arquivo `pr-cost-report.json`.
2. Ver cards de resumo.
3. Ver uma tabela de PRs com custo.
4. Filtrar por status, branch, autor e confiança.
5. Ordenar por custo.
6. Ver detalhes de um PR.
7. Confirmar que nenhum dado foi enviado para nuvem.

---

## 3. Escopo incluído

Esta spec inclui:

- Criar comando `mergecost dashboard`.
- Criar app web local com React/Next.js ou Vite React.
- Servir o dashboard localmente.
- Permitir upload/drag-and-drop de arquivo JSON.
- Validar se o JSON é `PRCostReport` ou `ScanReport`.
- Priorizar visualização de `PRCostReport`.
- Criar cards principais.
- Criar tabela de PRs.
- Criar filtros e ordenação.
- Criar painel de detalhes do PR.
- Criar tela para sessões não atribuídas.
- Criar estado local no browser.
- Persistir último relatório em `localStorage`, se possível.
- Criar dados demo.
- Criar testes básicos de parsing/validação e componentes críticos.
- Atualizar README.

---

## 4. Fora de escopo nesta spec

Não implementar ainda:

- Login.
- Backend SaaS.
- Multiusuário.
- Banco de dados remoto.
- Upload de dados para servidor.
- GitHub OAuth no dashboard.
- Sincronização automática com CLI.
- Agendamento de relatórios.
- Slack/email reports.
- Billing.
- SSO.
- Permissões por time.
- Dashboard multi-organização.
- Gráficos avançados.
- Edição manual de attribution.

---

## 5. Princípios da implementação

### 5.1 Local-first

O dashboard deve rodar localmente e processar arquivos no navegador.

Nenhum relatório deve ser enviado para servidor externo.

### 5.2 Visualização antes de automação

O dashboard é apenas visualizador nesta spec. Ele não precisa executar importações, chamadas GitHub ou scans.

### 5.3 Simplicidade visual

A UI deve ser limpa, rápida e fácil de entender.

Inspiração visual:

- Linear;
- Stripe;
- Notion;
- Mercury Bank;
- dashboards developer-first.

### 5.4 Foco no insight

O objetivo não é mostrar todas as métricas possíveis. É responder rapidamente:

```text
Quanto gastamos?
O que foi mergeado?
O que queimou IA sem virar merge?
Quais PRs custaram mais?
Quão confiável é a atribuição?
```

---

## 6. Stack recomendada

### Opção recomendada

```text
Frontend: Vite + React + TypeScript
Styling: Tailwind CSS
Charts: Recharts
Table: TanStack Table ou implementação simples
Icons: Lucide React
Build: Vite
Testes: Vitest + React Testing Library
```

### Por que Vite em vez de Next.js neste MVP

- Mais simples para dashboard local/static.
- Fácil empacotar junto da CLI.
- Não exige server-side rendering.
- Pode rodar como app estático.
- Bom para frontend-only.

---

## 7. Integração com CLI

Criar comando:

```bash
mergecost dashboard [--port <port>] [--open]
```

### Opções

| Opção | Obrigatória | Default | Descrição |
|---|---:|---|---|
| `--port` | Não | `4317` | Porta local para servir o dashboard |
| `--open` | Não | `true` | Abrir navegador automaticamente |

### Exemplos

```bash
mergecost dashboard
mergecost dashboard --port 4320
mergecost dashboard --open false
```

### Comportamento esperado

- Servir arquivos estáticos do dashboard buildado.
- Exibir URL no terminal.
- Não exigir internet.
- Não exigir autenticação.

Saída:

```text
MergeCost Dashboard running locally

URL: http://localhost:4317
Privacy: reports are processed in your browser and are not uploaded.
```

---

## 8. Tipos de relatório aceitos

O dashboard deve aceitar inicialmente dois tipos de JSON:

1. `PRCostReport`, gerado por `mergecost pr-cost --format json`.
2. `ScanReport`, gerado por `mergecost scan --format json`.

### 8.1 Prioridade

A visualização principal deve ser otimizada para `PRCostReport`.

Se o arquivo for `ScanReport`, mostrar uma versão simplificada por repo/branch.

---

## 9. Detecção do tipo de relatório

Criar função:

```ts
export type ReportKind = "pr-cost" | "scan" | "unknown";

export function detectReportKind(data: unknown): ReportKind;
```

### Regras

É `PRCostReport` se possuir:

```text
repository
pullRequests
mergedPrs
unmergedAiSpend
```

É `ScanReport` se possuir:

```text
groups
totalEstimatedCostUsd
totalSessions
```

Caso contrário:

```text
unknown
```

---

## 10. Tela inicial / Upload

Quando nenhum relatório estiver carregado, mostrar uma tela simples:

```text
MergeCost Dashboard

Drop your MergeCost JSON report here
or choose a file

Supported files:
- PR cost report JSON
- Scan report JSON

Privacy: your report is processed locally in your browser. Nothing is uploaded.
```

Botões:

- Choose file
- Load demo report

---

## 11. Dashboard para PRCostReport

## 11.1 Cards principais

Mostrar cards no topo:

1. Total AI spend
2. Cost per merged PR
3. Unmerged AI spend
4. Assigned vs unassigned spend
5. Total sessions
6. Pull requests analyzed

Exemplo:

```text
Total AI spend
US$ 438.20

Cost per merged PR
US$ 8.42

Unmerged AI spend
US$ 91.30

Assigned spend
US$ 402.10 / 91.8%

Sessions
128

Pull Requests
42
```

### Cálculos derivados no frontend

Se algum campo vier ausente, calcular quando possível.

---

## 11.2 Alertas/insights no topo

Mostrar até 3 insights simples:

### Insight 1 — alto unmerged spend

Condição:

```text
unmergedAiSpend / totalEstimatedCostUsd >= 0.25
```

Texto:

```text
High unmerged AI spend: 25%+ of AI cost is tied to open or closed-unmerged PRs.
```

### Insight 2 — sessões não atribuídas

Condição:

```text
unassignedSessions > 0
```

Texto:

```text
Some AI sessions could not be attributed to a PR. Branch metadata may be missing.
```

### Insight 3 — PR muito caro

Condição:

```text
most expensive PR cost >= 2x average merged PR cost
```

Texto:

```text
One PR is significantly above the average AI cost. Consider reviewing task size or context usage.
```

---

## 11.3 Tabela de PRs

Tabela principal:

| PR | Title | Status | Author | Branch | AI spend | Tokens | Sessions | Changed files | Confidence |
|---:|---|---|---|---|---:|---:|---:|---:|---|

### Colunas

- PR number
- title
- status
- author
- branch
- estimatedCostUsd
- totalTokens
- sessionsCount
- changedFiles
- attributionConfidence

### Ordenação

Default:

```text
estimatedCostUsd desc
```

Permitir ordenar por:

- AI spend;
- tokens;
- sessions;
- changed files;
- status;
- confidence.

---

## 11.4 Filtros

Adicionar filtros simples:

### Status

- All
- Merged
- Open
- Closed without merge

### Confidence

- All
- High
- Medium
- Low
- None

### Author

Dropdown com autores encontrados no relatório.

### Search

Campo de busca por:

- título;
- branch;
- número do PR;
- autor.

---

## 11.5 Painel de detalhes do PR

Ao clicar em um PR, abrir painel lateral ou seção expandida.

Mostrar:

```text
PR #187 — Refatoração OCR
Status: closed_unmerged
Author: Clayton Gomes
Branch: refactor/ocr-pipeline
URL: https://github.com/owner/repo/pull/187

AI Cost
- Spend: US$ 31.88
- Tokens: 8,900,000
- Sessions: 1
- Input tokens: 0
- Output tokens: 0
- Cache tokens: 0
- Reasoning tokens: 0

Delivery Stats
- Changed files: 4
- Additions: 300
- Deletions: 180
- Cost per changed file: US$ 7.97
- Cost per 100 lines changed: US$ 6.64

Attribution
- Confidence: high
- Reasons:
  - high AI spend on PR closed without merge
```

Botão:

- Open PR in GitHub, se URL existir.

---

## 11.6 Sessões não atribuídas

Se houver `unassignedSessions > 0`, mostrar seção:

```text
Unassigned AI spend

Sessions: 3
Estimated cost: US$ 12.40
Tokens: 1,200,000

Possible reasons:
- missing branch metadata
- no PR matched the session time window
- multiple PR candidates
```

---

## 12. Dashboard para ScanReport

Se o arquivo importado for `ScanReport`, mostrar versão simplificada.

### Cards

- Total AI spend
- Total tokens
- Total sessions
- Repos/branches analyzed

### Tabela

| Repo | Branch | AI spend | Tokens | Sessions | Providers |
|---|---|---:|---:|---:|---|

### Filtros

- Repo
- Branch search
- Provider search

Mensagem:

```text
This is a branch-level report. Generate a PR cost report with `mergecost pr-cost --format json` to see AI cost per pull request.
```

---

## 13. Dados demo

Criar um arquivo demo:

```text
dashboard/public/demo/pr-cost-report-demo.json
```

Deve conter:

- pelo menos 8 PRs;
- status variados: merged, open, closed_unmerged;
- custos variados;
- pelo menos 1 PR caro fechado sem merge;
- pelo menos 1 PR caro aberto;
- pelo menos 1 PR eficiente;
- algumas sessões não atribuídas.

Botão “Load demo report” deve carregar esse arquivo.

---

## 14. Componentes sugeridos

```text
dashboard/
  src/
    App.tsx
    components/
      FileDropzone.tsx
      SummaryCards.tsx
      InsightBanner.tsx
      PRCostTable.tsx
      PRDetailsPanel.tsx
      FiltersBar.tsx
      UnassignedSummary.tsx
      ScanReportView.tsx
      EmptyState.tsx
      PrivacyNotice.tsx
    domain/
      PRCostReport.ts
      ScanReport.ts
      ReportKind.ts
    services/
      detectReportKind.ts
      parseReportFile.ts
      buildDashboardInsights.ts
      formatters.ts
    fixtures/
      prCostReportDemo.ts
    tests/
      detectReportKind.test.ts
      buildDashboardInsights.test.ts
      PRCostTable.test.tsx
```

CLI:

```text
src/
  commands/
    dashboardCommand.ts
  dashboard/
    serveDashboard.ts
```

---

## 15. Estado local

O dashboard deve manter estado em memória:

```ts
interface DashboardState {
  reportKind: ReportKind;
  report: PRCostReport | ScanReport | null;
  filters: DashboardFilters;
  selectedPullRequestNumber?: number;
}
```

Filtros:

```ts
interface DashboardFilters {
  status: "all" | "merged" | "open" | "closed_unmerged";
  confidence: "all" | "high" | "medium" | "low" | "none";
  author: string | "all";
  search: string;
}
```

### Persistência opcional

Pode salvar o último relatório em `localStorage`.

Chave:

```text
mergecost:last-report
```

Se implementar, adicionar botão:

```text
Clear local data
```

---

## 16. Formatação

Criar helpers:

```ts
formatCurrency(value?: number): string
formatNumber(value?: number): string
formatPercent(value?: number): string
formatTokens(value?: number): string
```

### Exemplos

```text
US$ 31.88
8,900,000
91.8%
```

---

## 17. Cores e visual

Não depender de cores fortes.

Sugestão visual:

- fundo claro neutro;
- cards com borda sutil;
- status com badges discretos;
- vermelho/laranja apenas para alertas de custo alto, se configurado no design system;
- tipografia limpa;
- espaçamento confortável.

### Badges de status

- merged
- open
- closed_unmerged

### Badges de confidence

- high
- medium
- low
- none

---

## 18. Acessibilidade e UX

- Drag-and-drop deve ter alternativa por botão.
- Tabelas devem ser legíveis sem gráficos.
- Não depender só de cor para status.
- Mostrar mensagem clara quando arquivo for inválido.
- Mostrar mensagem clara quando o relatório não tiver PRs.
- Mostrar aviso de privacidade no upload.

---

## 19. Tratamento de erros

### 19.1 Arquivo inválido

```text
Invalid report file. Please select a JSON report generated by MergeCost.
```

### 19.2 JSON inválido

```text
Could not parse JSON file.
```

### 19.3 Tipo desconhecido

```text
Unsupported report type. Use a PR cost report or scan report generated by MergeCost.
```

### 19.4 Arquivo muito grande

Definir limite inicial: 10 MB.

```text
File is too large. Maximum supported size is 10 MB.
```

### 19.5 Sem PRs

```text
No pull requests found in this report.
```

---

## 20. Testes obrigatórios

### detectReportKind

- Detecta PRCostReport.
- Detecta ScanReport.
- Retorna unknown para objeto inválido.
- Retorna unknown para null.

### parseReportFile

- Parseia JSON válido.
- Rejeita JSON inválido.
- Rejeita arquivo acima do limite.
- Rejeita report unknown.

### buildDashboardInsights

- Gera insight de high unmerged spend.
- Gera insight de sessões não atribuídas.
- Gera insight de PR acima da média.
- Limita a 3 insights.

### PRCostTable

- Renderiza linhas de PR.
- Ordena por custo decrescente.
- Filtra por status.
- Filtra por confidence.
- Filtra por author.
- Filtra por search.

### SummaryCards

- Mostra total AI spend.
- Mostra cost per merged PR.
- Mostra unmerged spend.
- Mostra sessions.

### PRDetailsPanel

- Mostra dados do PR selecionado.
- Mostra link para GitHub quando URL existir.
- Mostra reasons.

### dashboardCommand

- Inicia servidor local na porta padrão.
- Aceita `--port`.
- Mostra URL no terminal.
- Não faz chamadas externas.

---

## 21. Build e empacotamento local

O dashboard deve gerar um build estático:

```bash
pnpm dashboard:build
```

O build deve ficar em algo como:

```text
dashboard/dist
```

O comando `mergecost dashboard` deve servir esse diretório.

### Scripts sugeridos

No `package.json` principal:

```json
{
  "scripts": {
    "dashboard:dev": "vite --config dashboard/vite.config.ts",
    "dashboard:build": "vite build --config dashboard/vite.config.ts",
    "dashboard:test": "vitest --config dashboard/vitest.config.ts"
  }
}
```

---

## 22. README — atualizar documentação

Adicionar seção:

## Local dashboard

Exemplo:

```bash
mergecost pr-cost --input ./sessions.json --repo owner/repo --format json --output ./pr-cost-report.json
mergecost dashboard
```

Explicar:

- O dashboard roda localmente.
- O usuário carrega o arquivo JSON manualmente.
- O arquivo é processado no navegador.
- Nada é enviado para nuvem.
- PRCostReport é o formato recomendado.
- ScanReport também é suportado de forma simplificada.

Texto de privacidade sugerido:

```text
The MergeCost dashboard runs locally. Report files are processed in your browser and are not uploaded to any server. The MVP does not require login, cloud storage or a backend.
```

---

## 23. Critérios de aceite

A implementação será considerada concluída quando:

- `pnpm install` funcionar.
- `pnpm build` funcionar.
- `pnpm test` funcionar.
- `pnpm dashboard:build` funcionar.
- `mergecost dashboard` iniciar servidor local.
- O dashboard abrir em `http://localhost:4317` por padrão.
- O dashboard permitir carregar um `PRCostReport` JSON.
- O dashboard mostrar cards principais.
- O dashboard mostrar tabela de PRs.
- O dashboard permitir filtros por status, confidence, author e search.
- Clicar em um PR mostrar detalhes.
- O dashboard mostrar sessões não atribuídas quando existirem.
- O dashboard permitir carregar demo report.
- O dashboard rejeitar JSON inválido com mensagem amigável.
- O dashboard aceitar `ScanReport` e mostrar view simplificada.
- Nenhum dado for enviado para servidor externo.
- README documentar o dashboard local.

---

## 24. Prompt direto para o Codex

Use o prompt abaixo para pedir a implementação:

```text
Você é um engenheiro sênior TypeScript/React/Node.js. Implemente a Spec 005 do projeto MergeCost, evoluindo a CLI criada nas Specs 001 a 004.

Objetivo: criar um dashboard local/frontend-only para visualizar relatórios JSON gerados pela CLI.

Requisitos principais:
- Criar comando `mergecost dashboard`
- Servir dashboard local na porta padrão 4317
- Criar dashboard com Vite + React + TypeScript + Tailwind
- Permitir upload/drag-and-drop de relatório JSON
- Detectar `PRCostReport` e `ScanReport`
- Priorizar visualização de `PRCostReport`
- Mostrar cards: total AI spend, cost per merged PR, unmerged AI spend, assigned/unassigned spend, sessions e PRs
- Mostrar tabela de PRs ordenada por custo decrescente
- Criar filtros por status, confidence, author e busca
- Criar painel de detalhes do PR
- Mostrar seção de unassigned sessions
- Criar view simplificada para ScanReport
- Criar demo report e botão Load demo report
- Garantir que o dashboard processe arquivos localmente no browser, sem upload para servidor externo
- Criar testes para detecção de report, insights, tabela, cards e comando dashboard
- Atualizar README

Restrições:
- Não implementar login
- Não implementar backend SaaS
- Não implementar banco de dados
- Não implementar GitHub OAuth
- Não enviar relatórios para nuvem
- Não executar scans/imports a partir do dashboard nesta spec

Critérios de aceite:
- `pnpm install`, `pnpm build`, `pnpm test` e `pnpm dashboard:build` devem funcionar
- `mergecost dashboard` deve iniciar servidor local
- Dashboard deve carregar PRCostReport JSON
- Dashboard deve exibir cards, tabela, filtros e detalhes de PR
- Dashboard deve carregar demo report
- Dashboard deve rejeitar JSON inválido com mensagem amigável
- Dashboard deve aceitar ScanReport com view simplificada
```

---

## 25. Próxima spec após esta

Depois da Spec 005, a próxima documentação deve ser:

**Spec 006 — Packaging, Distribution and Developer Experience**

Objetivo:

- Preparar a CLI para instalação e uso real.
- Publicar via npm.
- Suportar `npx mergecost`.
- Criar `.mergecostrc`.
- Melhorar logs, erros e quickstart.
- Criar versão e changelog.
- Preparar release inicial.

Depois:

**Spec 007 — MVP Pilot Readiness**

Objetivo:

- Preparar o produto para pilotos reais com 3–5 usuários/times.
- Criar landing page, demo data, onboarding, checklist de privacidade e roteiro de feedback.

---

## Atualização de implementação (maio/2026)

O comando `mergecost dashboard` foi implementado para servir o dashboard localmente e o fluxo recomendado passou a usar arquivos no workspace `.mergecost/` do projeto.
