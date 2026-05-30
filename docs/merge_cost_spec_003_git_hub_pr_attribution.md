# MergeCost — Spec 003 — GitHub PR Attribution

## 1. Objetivo da atividade

Evoluir a CLI `mergecost` para associar custo de IA a Pull Requests do GitHub.

Na Spec 001, a CLI calcula custo por repositório e branch a partir de sessões de IA normalizadas.

Na Spec 002, a CLI passou a detectar contexto Git local, branch atual, commits recentes e diff stats.

Nesta Spec 003, a CLI deve conectar com o GitHub, buscar Pull Requests de um repositório e gerar o primeiro relatório real de custo por PR.

Essa spec implementa a promessa central do produto:

> Quanto custou em IA cada PR do seu time?

---

## 2. Resultado esperado

Ao final da implementação, o usuário deve conseguir rodar:

```bash
mergecost pr-cost --input ./sample-ai-sessions.json --repo clastonconta1/ofx-engine --since 14d
```

E receber uma saída como:

```text
MergeCost PR Cost Report — last 14 days

Repo: clastonconta1/ofx-engine
Total AI spend: US$ 38.30
Merged PRs: 1
Open PRs: 1
Closed without merge: 1
Cost per merged PR: US$ 6.42
Unmerged AI spend: US$ 31.88

#184 Ajuste parser Banco Inter
Status: merged
Author: Clayton Gomes
Branch: feature/parser-banco-inter
AI spend: US$ 6.42
Tokens: 1,820,000
Sessions: 2
Changed files: 9
Additions/Deletions: +420 / -110
Attribution confidence: high

#187 Refatoração OCR
Status: closed_unmerged
Author: Clayton Gomes
Branch: refactor/ocr-pipeline
AI spend: US$ 31.88
Tokens: 8,900,000
Sessions: 1
Changed files: 4
Additions/Deletions: +300 / -180
Attribution confidence: high
Reason: high AI spend on PR closed without merge
```

---

## 3. Escopo incluído

Esta spec inclui:

- Criar comando `pr-cost`.
- Ler token do GitHub via variável de ambiente ou opção CLI.
- Buscar Pull Requests de um repositório GitHub.
- Buscar PRs abertos, mergeados e fechados sem merge.
- Mapear sessões de IA para PRs usando branch e janela temporal.
- Calcular custo total por PR.
- Calcular tokens totais por PR.
- Calcular sessões por PR.
- Calcular custo médio por PR mergeado.
- Calcular custo de IA não mergeado.
- Calcular custo por arquivo alterado.
- Calcular custo por 100 linhas alteradas.
- Classificar confiança da atribuição: high, medium, low.
- Gerar relatório em texto.
- Gerar relatório em JSON.
- Gerar relatório em CSV.
- Gerar relatório em Markdown.
- Atualizar README.
- Criar testes unitários com mock do GitHub client.

---

## 4. Fora de escopo nesta spec

Não implementar ainda:

- GitHub App completo.
- OAuth web.
- Dashboard web.
- Banco de dados.
- Multiusuário.
- Times/organizações.
- Jira/Linear.
- GitLab/Bitbucket.
- Slack/email report.
- Leitura real de logs Claude Code/Codex.
- Análise de código-fonte.
- Upload automático para nuvem.
- Billing.

---

## 5. Princípios da implementação

### 5.1 Token local

O MVP deve usar um GitHub Personal Access Token local.

Prioridade de leitura:

1. Opção CLI `--github-token`.
2. Variável de ambiente `GITHUB_TOKEN`.
3. Erro amigável se não encontrado.

### 5.2 Metadata-only

A CLI deve buscar metadados de PRs, não conteúdo completo de arquivos.

Pode buscar:

- número do PR;
- título;
- autor;
- branch head;
- branch base;
- estado;
- created_at;
- updated_at;
- closed_at;
- merged_at;
- additions;
- deletions;
- changed_files;
- commits;
- comments/review_comments count, se disponível.

Não buscar nesta spec:

- diff completo;
- conteúdo de arquivos;
- patches;
- comentários completos;
- reviews completos.

### 5.3 Atribuição simples e transparente

A atribuição de sessões a PRs deve usar regras simples, com `attributionConfidence` explícito.

### 5.4 Sem persistência obrigatória

A CLI pode funcionar sem banco de dados. O relatório pode ser gerado em memória e exportado em arquivo.

---

## 6. Novo comando `pr-cost`

### 6.1 Assinatura

```bash
mergecost pr-cost --input <path> --repo <owner/repo> [--since <period>] [--github-token <token>] [--format <format>] [--output <path>]
```

### 6.2 Opções

| Opção | Obrigatória | Default | Descrição |
|---|---:|---|---|
| `--input` | Sim | - | Caminho para arquivo JSON ou CSV com sessões de IA |
| `--repo` | Sim | - | Repositório GitHub no formato `owner/repo` |
| `--since` | Não | `30d` | Período considerado. Exemplos: `7d`, `14d`, `30d`, `90d` |
| `--github-token` | Não | env `GITHUB_TOKEN` | Token GitHub local |
| `--format` | Não | `text` | `text`, `json`, `csv`, `markdown` |
| `--output` | Não | - | Caminho para salvar arquivo de saída |
| `--include-open` | Não | `true` | Incluir PRs abertos |
| `--include-closed` | Não | `true` | Incluir PRs fechados sem merge |

### 6.3 Exemplos

```bash
GITHUB_TOKEN=ghp_xxx mergecost pr-cost --input ./sessions.json --repo clastonconta1/ofx-engine --since 14d

mergecost pr-cost --input ./sessions.csv --repo clastonconta1/ofx-engine --format markdown --output pr-cost.md

mergecost pr-cost --input ./sessions.json --repo clastonconta1/ofx-engine --github-token ghp_xxx --format json
```

---

## 7. Permissões do token GitHub

Para repositórios públicos, token pode ter permissões mínimas de leitura.

Para repositórios privados, o token precisa conseguir ler metadados de repositório e pull requests.

README deve orientar:

```text
For private repositories, create a GitHub token with read-only access to repository metadata and pull requests. MergeCost does not request or read source code contents in this MVP.
```

---

## 8. GitHub Client

Criar uma abstração para GitHub.

```ts
export interface GitHubClient {
  listPullRequests(params: ListPullRequestsParams): Promise<GitHubPullRequest[]>;
}

export interface ListPullRequestsParams {
  owner: string;
  repo: string;
  since: Date;
  includeOpen: boolean;
  includeClosed: boolean;
}
```

Implementação sugerida:

```ts
export class GitHubRestClient implements GitHubClient {
  constructor(token: string);
  listPullRequests(params: ListPullRequestsParams): Promise<GitHubPullRequest[]>;
}
```

Pode usar:

- `@octokit/rest`; ou
- `fetch` nativo com GitHub REST API.

Recomendação: usar `@octokit/rest` pela clareza.

---

## 9. GitHub API — estratégia de busca

### 9.1 Endpoint recomendado

Usar Pulls API ou Search API.

Para MVP, recomendação:

1. Buscar PRs com estado `all`:

```text
GET /repos/{owner}/{repo}/pulls?state=all&sort=updated&direction=desc&per_page=100
```

2. Paginar até encontrar PRs com `updated_at` anterior ao período `since`, ou até limite seguro.

3. Para cada PR, usar dados disponíveis no payload:

- number;
- title;
- user.login;
- head.ref;
- base.ref;
- state;
- created_at;
- updated_at;
- closed_at;
- merged_at;
- additions;
- deletions;
- changed_files;
- commits;
- comments;
- review_comments;
- html_url.

Observação: dependendo do endpoint, alguns campos como `additions`, `deletions`, `changed_files` podem exigir buscar o PR individual:

```text
GET /repos/{owner}/{repo}/pulls/{pull_number}
```

Estratégia aceitável:

- Listar PRs.
- Para PRs candidatos dentro do período, buscar detalhes individuais para obter stats.

### 9.2 Limite de segurança

Para MVP, limitar a no máximo 300 PRs por execução.

Se atingir o limite, emitir warning:

```text
Warning: reached PR scan limit of 300. Report may be incomplete.
```

---

## 10. Modelo de dados de Pull Request

```ts
export type PullRequestStatus =
  | "open"
  | "merged"
  | "closed_unmerged";

export interface GitHubPullRequest {
  provider: "github";
  owner: string;
  repo: string;
  number: number;
  title: string;
  authorLogin: string;
  headBranch: string;
  baseBranch: string;
  status: PullRequestStatus;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  mergedAt?: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  commitsCount?: number;
  commentsCount?: number;
  reviewCommentsCount?: number;
  url: string;
}
```

### Status mapping

```text
if state == open:
  status = open
else if merged_at != null:
  status = merged
else:
  status = closed_unmerged
```

---

## 11. Atribuição de sessões de IA a PRs

Criar serviço:

```ts
export function attributeSessionsToPullRequests(
  sessions: AiSession[],
  pullRequests: GitHubPullRequest[]
): PullRequestCost[];
```

---

## 12. Regras de attribution

### 12.1 Match por branch — high confidence

Uma sessão pertence a um PR com alta confiança se:

```text
session.branch == pullRequest.headBranch
```

E:

```text
session.startedAt >= pullRequest.createdAt - attributionLookbackWindow
```

E:

```text
session.startedAt <= pullRequest.closedAt/mergedAt/now + attributionForwardWindow
```

Defaults:

```text
attributionLookbackWindow = 7 dias
attributionForwardWindow = 1 dia
```

Motivo: muitas sessões de IA podem acontecer antes da abertura formal do PR, mas na mesma branch.

---

### 12.2 Match por repo + janela temporal — medium confidence

Se a sessão não tiver branch, ou se a branch não bater, mas:

```text
session.repoName == pullRequest.repo
```

E a sessão aconteceu dentro da janela de vida do PR:

```text
createdAt - 1 dia <= session.startedAt <= closedAt/mergedAt/now + 1 dia
```

E houver apenas um PR candidato nessa janela, atribuir com confiança média.

---

### 12.3 Sem match — unassigned

Se não houver match confiável, a sessão deve ir para `unassignedSessions`.

Essas sessões entram no total de gasto, mas não entram em custo por PR.

---

## 13. PullRequestCost

```ts
export type AttributionConfidence = "high" | "medium" | "low" | "none";

export interface PullRequestCost {
  pullRequest: GitHubPullRequest;
  sessions: AiSession[];
  sessionsCount: number;
  inputTokens: number;
  outputTokens: number;
  cacheTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  costPerChangedFile?: number;
  costPer100LinesChanged?: number;
  attributionConfidence: AttributionConfidence;
  reasons: string[];
}
```

### 13.1 costPerChangedFile

```text
costPerChangedFile = estimatedCostUsd / changedFiles
```

Se `changedFiles` for zero, deixar undefined.

### 13.2 costPer100LinesChanged

```text
linesChanged = additions + deletions
costPer100LinesChanged = estimatedCostUsd / (linesChanged / 100)
```

Se `linesChanged` for zero, deixar undefined.

---

## 14. PRCostReport

```ts
export interface PRCostReport {
  generatedAt: string;
  since: string;
  repository: string;
  totalSessions: number;
  totalTokens: number;
  totalEstimatedCostUsd: number;
  assignedSessions: number;
  unassignedSessions: number;
  assignedEstimatedCostUsd: number;
  unassignedEstimatedCostUsd: number;
  mergedPrs: number;
  openPrs: number;
  closedUnmergedPrs: number;
  costPerMergedPr?: number;
  unmergedAiSpend: number;
  pullRequests: PullRequestCost[];
  unassigned?: UnassignedSessionSummary;
  warnings: string[];
}
```

### 14.1 UnassignedSessionSummary

```ts
export interface UnassignedSessionSummary {
  sessionsCount: number;
  totalTokens: number;
  estimatedCostUsd: number;
  reasons: string[];
}
```

---

## 15. Métricas do relatório

### 15.1 totalEstimatedCostUsd

Soma do custo de todas as sessões do input filtradas por `--since`.

### 15.2 assignedEstimatedCostUsd

Soma do custo das sessões atribuídas a algum PR.

### 15.3 unassignedEstimatedCostUsd

Soma do custo das sessões sem match.

### 15.4 mergedPrs

Número de PRs com status `merged` que tiveram sessões atribuídas ou aparecem no período.

Para MVP, contar PRs retornados no período, mesmo que custo zero.

### 15.5 costPerMergedPr

```text
costPerMergedPr = AI spend em PRs mergeados / quantidade de PRs mergeados
```

Se não houver PR mergeado, deixar undefined.

### 15.6 unmergedAiSpend

Soma do custo de IA em:

- PRs abertos;
- PRs fechados sem merge;
- sessões não atribuídas, opcionalmente.

Para MVP, definir como:

```text
unmergedAiSpend = custo em PRs open + custo em PRs closed_unmerged
```

Não incluir unassigned por padrão, para evitar inflar a métrica sem certeza.

---

## 16. Insights/reasons simples

Cada `PullRequestCost` pode ter `reasons`.

Exemplos:

### PR fechado sem merge com alto custo

```text
high AI spend on PR closed without merge
```

Condição inicial:

```text
status == closed_unmerged && estimatedCostUsd >= 10
```

### PR aberto com custo alto

```text
open PR with high AI spend
```

Condição inicial:

```text
status == open && estimatedCostUsd >= 10
```

### PR caro acima da média

```text
above average AI cost for merged PRs
```

Condição:

```text
status == merged && estimatedCostUsd > averageMergedPrCost * 2
```

### Baixa confiança

```text
medium confidence attribution; verify branch and time window
```

Condição:

```text
attributionConfidence == medium
```

---

## 17. Saída em texto

Formato esperado:

```text
MergeCost PR Cost Report — last 14 days

Repo: clastonconta1/ofx-engine
Total AI spend: US$ 38.30
Assigned AI spend: US$ 38.30
Unassigned AI spend: US$ 0.00
Merged PRs: 1
Open PRs: 1
Closed without merge: 1
Cost per merged PR: US$ 6.42
Unmerged AI spend: US$ 31.88

#187 Refatoração OCR
Status: closed_unmerged
Author: Clayton Gomes
Branch: refactor/ocr-pipeline
AI spend: US$ 31.88
Tokens: 8,900,000
Sessions: 1
Changed files: 4
Additions/Deletions: +300 / -180
Cost per changed file: US$ 7.97
Cost per 100 lines changed: US$ 6.64
Attribution confidence: high
Reasons:
- high AI spend on PR closed without merge

#184 Ajuste parser Banco Inter
Status: merged
Author: Clayton Gomes
Branch: feature/parser-banco-inter
AI spend: US$ 6.42
Tokens: 1,820,000
Sessions: 2
Changed files: 9
Additions/Deletions: +420 / -110
Cost per changed file: US$ 0.71
Cost per 100 lines changed: US$ 1.21
Attribution confidence: high
```

Ordenar PRs por `estimatedCostUsd` decrescente.

---

## 18. Saída JSON

Serializar `PRCostReport` completo.

Exemplo parcial:

```json
{
  "generatedAt": "2026-05-27T23:00:00.000Z",
  "since": "14d",
  "repository": "clastonconta1/ofx-engine",
  "totalSessions": 3,
  "totalTokens": 10720000,
  "totalEstimatedCostUsd": 38.3,
  "assignedSessions": 3,
  "unassignedSessions": 0,
  "assignedEstimatedCostUsd": 38.3,
  "unassignedEstimatedCostUsd": 0,
  "mergedPrs": 1,
  "openPrs": 1,
  "closedUnmergedPrs": 1,
  "costPerMergedPr": 6.42,
  "unmergedAiSpend": 31.88,
  "pullRequests": []
}
```

---

## 19. Saída CSV

Colunas esperadas:

```csv
prNumber,title,status,author,branch,sessionsCount,totalTokens,estimatedCostUsd,changedFiles,additions,deletions,costPerChangedFile,costPer100LinesChanged,attributionConfidence,url
```

Exemplo:

```csv
prNumber,title,status,author,branch,sessionsCount,totalTokens,estimatedCostUsd,changedFiles,additions,deletions,costPerChangedFile,costPer100LinesChanged,attributionConfidence,url
187,Refatoração OCR,closed_unmerged,Clayton Gomes,refactor/ocr-pipeline,1,8900000,31.88,4,300,180,7.97,6.64,high,https://github.com/clastonconta1/ofx-engine/pull/187
184,Ajuste parser Banco Inter,merged,Clayton Gomes,feature/parser-banco-inter,2,1820000,6.42,9,420,110,0.71,1.21,high,https://github.com/clastonconta1/ofx-engine/pull/184
```

---

## 20. Saída Markdown

Formato esperado:

```markdown
# MergeCost PR Cost Report — last 14 days

- Repo: clastonconta1/ofx-engine
- Total AI spend: US$ 38.30
- Assigned AI spend: US$ 38.30
- Unassigned AI spend: US$ 0.00
- Merged PRs: 1
- Open PRs: 1
- Closed without merge: 1
- Cost per merged PR: US$ 6.42
- Unmerged AI spend: US$ 31.88

| PR | Title | Status | Branch | AI spend | Tokens | Sessions | Changed files | Confidence |
|---:|---|---|---|---:|---:|---:|---:|---|
| #187 | Refatoração OCR | closed_unmerged | refactor/ocr-pipeline | US$ 31.88 | 8,900,000 | 1 | 4 | high |
| #184 | Ajuste parser Banco Inter | merged | feature/parser-banco-inter | US$ 6.42 | 1,820,000 | 2 | 9 | high |
```

---

## 21. Tratamento de erros

### 21.1 Repo não informado

```text
Missing required option: --repo <owner/repo>
```

### 21.2 Formato inválido de repo

```text
Invalid --repo value. Use owner/repo, for example clastonconta1/ofx-engine.
```

### 21.3 Token GitHub não encontrado

```text
GitHub token not found. Provide --github-token or set GITHUB_TOKEN.
```

### 21.4 Token inválido ou sem permissão

```text
GitHub API authentication failed. Check your token permissions.
```

### 21.5 Repo não encontrado

```text
GitHub repository not found or not accessible: owner/repo.
```

### 21.6 Rate limit

```text
GitHub API rate limit exceeded. Try again later or use a token with higher limits.
```

### 21.7 Nenhum PR encontrado

```text
No pull requests found for owner/repo in the selected period.
```

Não precisa ser erro fatal se ainda houver sessões. Pode gerar relatório com `unassigned`.

---

## 22. Warnings

### 22.1 Sessões sem branch

```text
Warning: some sessions do not have branch information and may not be attributed accurately.
```

### 22.2 Sessões sem match

```text
Warning: 3 sessions could not be attributed to a pull request.
```

### 22.3 Limite de PRs atingido

```text
Warning: reached PR scan limit of 300. Report may be incomplete.
```

---

## 23. Testes obrigatórios

Criar testes para:

### parseRepositorySlug

- Aceita `owner/repo`.
- Rejeita `owner`.
- Rejeita `https://github.com/owner/repo` nesta spec.
- Rejeita string vazia.

### GitHubRestClient

Com mock:

- Busca PRs com state all.
- Pagina resultados.
- Para no limite de 300 PRs.
- Mapeia status open.
- Mapeia status merged.
- Mapeia status closed_unmerged.
- Trata erro de autenticação.
- Trata repo não encontrado.
- Trata rate limit.

### attributeSessionsToPullRequests

- Atribui por branch com high confidence.
- Atribui sessão que ocorreu antes da abertura do PR dentro do lookback window.
- Não atribui sessão antes do lookback window.
- Não atribui sessão depois do forward window.
- Atribui por repo + janela temporal com medium confidence quando houver apenas um PR candidato.
- Deixa unassigned quando houver múltiplos candidatos.
- Deixa unassigned quando não houver PR candidato.

### calculatePullRequestCosts

- Soma tokens.
- Soma custo.
- Conta sessões.
- Calcula costPerChangedFile.
- Calcula costPer100LinesChanged.
- Deixa métricas undefined quando denominador for zero.

### buildPRCostReport

- Calcula totalEstimatedCostUsd.
- Calcula assigned/unassigned spend.
- Calcula mergedPrs, openPrs e closedUnmergedPrs.
- Calcula costPerMergedPr.
- Calcula unmergedAiSpend.
- Ordena PRs por custo decrescente.
- Adiciona reasons simples.

### renderers

- Render text contém total, repo e PRs.
- Render JSON é válido.
- Render CSV contém cabeçalho esperado.
- Render Markdown contém tabela esperada.

### prCostCommand

- Lê token de `--github-token`.
- Lê token de `GITHUB_TOKEN`.
- Erra amigavelmente sem token.
- Erra amigavelmente com repo inválido.
- Exporta arquivo com `--output`.

---

## 24. Estrutura de pastas nova/sugerida

Adicionar ou ajustar:

```text
src/
  commands/
    prCostCommand.ts
  github/
    GitHubClient.ts
    GitHubRestClient.ts
    parseRepositorySlug.ts
    mapGitHubPullRequest.ts
  attribution/
    attributeSessionsToPullRequests.ts
    calculatePullRequestCosts.ts
    buildPRCostReport.ts
  domain/
    GitHubPullRequest.ts
    PullRequestCost.ts
    PRCostReport.ts
  renderers/
    renderPRCostTextReport.ts
    renderPRCostJsonReport.ts
    renderPRCostCsvReport.ts
    renderPRCostMarkdownReport.ts
```

Testes:

```text
tests/
  github/
    parseRepositorySlug.test.ts
    mapGitHubPullRequest.test.ts
    GitHubRestClient.test.ts
  attribution/
    attributeSessionsToPullRequests.test.ts
    calculatePullRequestCosts.test.ts
    buildPRCostReport.test.ts
  renderers/
    renderPRCostReports.test.ts
  commands/
    prCostCommand.test.ts
```

---

## 25. README — atualizar documentação

Adicionar seção:

## GitHub PR cost report

Explicar:

- Como criar token GitHub read-only.
- Como exportar `GITHUB_TOKEN`.
- Como rodar `mergecost pr-cost`.
- Que o MergeCost não lê código-fonte nem diff completo nesta versão.
- Que a atribuição é heurística.
- Que sessões sem branch podem ter baixa confiança ou ficar unassigned.

Exemplo:

```bash
export GITHUB_TOKEN=ghp_xxx
mergecost pr-cost --input ./sessions.json --repo owner/repo --since 14d
```

Explicar métricas:

- Total AI spend.
- Assigned AI spend.
- Unassigned AI spend.
- Cost per merged PR.
- Unmerged AI spend.
- Attribution confidence.

---

## 26. Critérios de aceite

A implementação será considerada concluída quando:

- `pnpm install` funcionar.
- `pnpm build` funcionar.
- `pnpm test` funcionar.
- `mergecost pr-cost --input ./samples/sample-ai-sessions.json --repo owner/repo --github-token xxx` executar usando GitHub client real ou mockável.
- Token puder ser lido de `--github-token` ou `GITHUB_TOKEN`.
- Repo inválido retornar erro amigável.
- PRs forem buscados e mapeados para o modelo interno.
- Sessões forem atribuídas a PRs por branch com high confidence.
- Sessões sem match aparecerem como unassigned.
- Relatório texto mostrar custo por PR.
- Relatório JSON serializar `PRCostReport`.
- Relatório CSV funcionar.
- Relatório Markdown funcionar.
- `--output` salvar relatório.
- Nenhum código-fonte, prompt completo, resposta de modelo ou diff completo for buscado ou enviado.

---

## 27. Prompt direto para o Codex

Use o prompt abaixo para pedir a implementação:

```text
Você é um engenheiro sênior TypeScript/Node.js. Implemente a Spec 003 do projeto MergeCost, evoluindo a CLI criada nas Specs 001 e 002.

Objetivo: adicionar integração com GitHub e gerar relatório de custo de IA por Pull Request.

Requisitos principais:
- Criar comando `mergecost pr-cost`
- Aceitar `--input`, `--repo`, `--since`, `--github-token`, `--format`, `--output`
- Ler token GitHub por `--github-token` ou variável `GITHUB_TOKEN`
- Buscar Pull Requests do GitHub para `owner/repo`
- Mapear PRs para modelo interno com status `open`, `merged` ou `closed_unmerged`
- Atribuir sessões de IA a PRs usando branch e janela temporal
- Calcular custo por PR, tokens, sessões, cost per changed file e cost per 100 lines changed
- Calcular total AI spend, assigned spend, unassigned spend, cost per merged PR e unmerged AI spend
- Gerar saída em text, json, csv e markdown
- Implementar warnings e erros amigáveis
- Criar testes com mock do GitHub client
- Atualizar README

Restrições:
- Não implementar dashboard web
- Não implementar GitHub OAuth/GitHub App completo
- Não implementar GitLab/Bitbucket/Jira/Linear
- Não ler código-fonte, diff completo, patches ou prompts
- Não enviar nenhum dado para rede externa além das chamadas necessárias à GitHub API

Critérios de aceite:
- `pnpm install`, `pnpm build` e `pnpm test` devem funcionar
- Token deve funcionar via `--github-token` e `GITHUB_TOKEN`
- Repo inválido deve retornar erro amigável
- Relatório deve mostrar custo por PR
- Sessões sem match devem aparecer como unassigned
- `--format text|json|csv|markdown` deve funcionar
- `--output` deve salvar o arquivo
```

---

## 28. Próxima spec após esta

Depois da Spec 003, a próxima documentação deve ser:

**Spec 004 — Real Agent Log Importers**

Objetivo:

- Ler logs reais do Claude Code.
- Ler logs reais do Codex, se disponível.
- Criar arquitetura de importadores plugáveis.
- Normalizar logs reais para `AiSession`.
- Manter a promessa privacy-first.

Depois:

**Spec 005 — Dashboard Local/Web MVP**

Objetivo:

- Criar dashboard simples para visualizar custo por PR, repo e branch.
- Permitir upload/import de relatório JSON local.
- Criar visualização de unmerged AI spend.
- Preparar versão SaaS futura.

