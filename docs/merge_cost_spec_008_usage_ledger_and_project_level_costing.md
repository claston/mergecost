# MergeCost — Spec 008 — Usage Ledger and Project-Level Costing

## 1. Objetivo da atividade

Evoluir o MergeCost para ter uma ledger local de uso de IA desacoplada do cálculo de custo.

Nas Specs anteriores, o produto caminhou para custo por PR, GitHub attribution, importadores e dashboard. Depois da análise dos logs reais do Codex, ficou claro que existe um primeiro produto mais robusto e menos dependente de attribution perfeita por branch/commit/PR:

> Histórico de uso de IA por dev, projeto/repo, modelo e dia.

A ideia central desta spec é separar duas camadas:

```text
Uso de IA: factual, histórico, imutável
Custo de IA: calculado, parametrizável e recalculável
```

A ledger deve guardar tokens, modelo, fonte, sessão, dev local, repo/projeto e datas exatas. A camada de custo deve permitir diferentes interpretações sobre o mesmo uso:

- usage equivalent cost;
- plan allocation cost;
- additional billed cost;
- manual/company pricing;
- future official billing reconciliation.

Essa spec deve permitir relatórios como:

```text
Hoje, no repo mergecost, Clayton consumiu 3,2M tokens de Codex.
Nesta semana, o repo gettdone consumiu 84M tokens.
Em maio, o projeto mergecost representou 4,01% do uso Codex observado.
No plano de US$20, o rateio do repo mergecost foi US$0,80.
Pela rate card, o equivalente econômico foi US$13,14.
```

O objetivo de produto é chegar em relatórios úteis por tempo, dev, repo e projeto antes de depender de PR attribution.

---

## 2. Contexto e motivação

A análise dos logs locais do Codex mostrou que os arquivos `rollout-*.jsonl` são úteis para estimar uso por sessão.

Descobertas importantes:

- `turn_context.payload.model` pode conter o modelo usado.
- `event_msg` com `payload.type == "token_count"` pode conter `payload.info.total_token_usage`.
- `payload.info.last_token_usage` pode ser usado para coleta incremental quando disponível.
- O último `total_token_usage` por arquivo/sessão é uma boa base para agregação histórica.
- `cached_input_tokens` parece ser subconjunto de `input_tokens`.
- `reasoning_output_tokens` parece ser subconjunto de `output_tokens`.
- O total não deve somar cache e reasoning novamente.

Isso viabiliza uma primeira versão focada em:

```text
Codex local logs → usage ledger → relatórios por dia/dev/repo/projeto/modelo → custo recalculável
```

A attribution por PR continua importante, mas pode vir depois como uma camada adicional baseada na ledger.

---

## 3. Resultado esperado

Ao final da implementação, deve ser possível rodar:

```bash
mergecost ledger import-codex --source-path "C:\Users\erica\.codex\sessions" --developer clayton
```

E gerar uma ledger local:

```text
.mergecost/usage-ledger.jsonl
```

Depois, deve ser possível gerar relatórios:

```bash
mergecost ledger report --period today --group-by repo
mergecost ledger report --period 7d --group-by developer,repo,model
mergecost ledger report --period month --group-by project --cost-profile plus-20-usd
mergecost ledger report --from 2026-05-01 --to 2026-05-28 --group-by repo,day
```

Exemplo de saída:

```text
MergeCost Usage Ledger Report — today

Group by: repo
Cost profile: plus-20-usd

Repo        Developer  Model          Tokens      Cached input  Output   Usage equiv.  Plan allocation
mergecost   clayton    gpt-5.3-codex  3,240,000   3,010,000     42,000   US$ 0.82      US$ 0.11
gettdone    clayton    gpt-5.3-codex  8,910,000   8,200,000     76,000   US$ 2.31      US$ 0.31
```

---

## 4. Escopo incluído

Esta spec inclui:

- Criar domínio de usage ledger.
- Criar arquivo `.mergecost/usage-ledger.jsonl`.
- Criar comando `mergecost ledger import-codex`.
- Ler logs locais do Codex em `rollout-*.jsonl`.
- Extrair modelo de `turn_context.payload.model`.
- Extrair `cwd` de `session_meta` ou `turn_context`, quando disponível.
- Extrair tokens de `event_msg/payload.type == token_count`.
- Usar o último `total_token_usage` por arquivo para import histórico.
- Suportar import incremental usando checkpoint.
- Criar checkpoint por arquivo/evento.
- Criar tabela/configuração de cost profiles.
- Criar cálculo de usage equivalent cost.
- Criar cálculo de plan allocation cost.
- Criar campo para additional billed cost, quando conhecido.
- Criar comando `mergecost ledger report`.
- Gerar relatórios por período.
- Agrupar por developer, repo, project, model, day, provider/tool.
- Gerar saída text, json, csv e markdown.
- Atualizar dashboard para aceitar `UsageLedgerReport`, se viável no escopo.
- Criar testes unitários com fixtures de logs Codex.
- Atualizar README.

---

## 5. Fora de escopo nesta spec

Não implementar ainda:

- Attribution precisa por commit.
- Attribution precisa por PR.
- Git hooks.
- Agente/daemon rodando em background.
- API central multi-dev.
- Sync remoto automático.
- SaaS multiempresa.
- Billing oficial do provider.
- Integração com OpenAI billing oficial.
- Integração com GitHub Copilot billing.
- Dashboard enterprise.
- Controle de permissões por usuário.

Esses pontos serão tratados em specs futuras.

---

## 6. Princípios da implementação

### 6.1 Uso é imutável

A ledger deve armazenar o uso observado nos logs. Esse uso não deve ser sobrescrito para recalcular preço.

### 6.2 Custo é derivado

Custos devem ser calculados em relatórios a partir de cost profiles e configurações.

### 6.3 Reprocessável

A mesma ledger deve permitir recalcular custos com outra rate card, outro plano mensal ou outro critério de rateio.

### 6.4 Local-first

Tudo roda localmente. Nenhum log, prompt, resposta ou código deve ser enviado para rede externa.

### 6.5 Estimado, não billing oficial

Logs locais são telemetria estimada. O produto deve exibir `costBasis` e `costConfidence`.

---

## 7. Modelo conceitual

Separar:

```text
Raw log file
→ Usage event
→ Usage ledger
→ Cost profile
→ Report aggregation
```

### Camada 1 — Raw logs

Arquivos locais do Codex:

```text
C:\Users\erica\.codex\sessions\rollout-*.jsonl
```

### Camada 2 — Usage ledger

Eventos normalizados e imutáveis em JSONL.

### Camada 3 — Cost profile

Configuração de preços, plano, rateio e moeda.

### Camada 4 — Reports

Agregações por tempo/dev/repo/projeto/modelo.

---

## 8. UsageLedgerEvent

Criar tipo:

```ts
export interface UsageLedgerEvent {
  eventId: string;
  eventType: "ai_usage_session";
  source: "codex_local_log" | "manual" | "unknown";
  importedAt: string;
  usageStartedAt: string;
  usageEndedAt?: string;
  usageDate: string;

  developerId: string;
  developerName?: string;

  provider: "openai" | "anthropic" | "google" | "github" | "unknown";
  tool: "codex" | "claude_code" | "cursor" | "copilot" | "gemini" | "unknown";
  model?: string;
  modelSource: "provider_log" | "user_config" | "inferred" | "unknown";
  modelConfidence: "high" | "medium" | "low" | "unknown";

  sessionId: string;
  sourceFile?: string;
  sourceRecordOffset?: number;
  sourceRecordTimestamp?: string;

  repoPath?: string;
  repoName?: string;
  project?: string;
  costCenter?: string;
  client?: string;

  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningOutputTokens: number;
  totalTokens: number;

  usageConfidence: "high" | "medium" | "low";
  notes?: string[];
}
```

### Observações

- `totalTokens` deve ser `inputTokens + outputTokens` quando seguir o padrão observado.
- `cachedInputTokens` é subconjunto de `inputTokens`.
- `reasoningOutputTokens` é subconjunto de `outputTokens`.
- Não armazenar prompt, resposta, diff ou código.

---

## 9. Ledger Storage

Arquivo padrão:

```text
.mergecost/usage-ledger.jsonl
```

Cada linha é um `UsageLedgerEvent`.

### Regras

- JSONL append-only.
- Eventos devem ter `eventId` determinístico.
- Importação repetida não deve duplicar eventos.
- Deduplicar por `eventId`.
- Manter ledger legível e portável.

### Event ID

Gerar hash determinístico com:

```text
source + sessionId + sourceFile + usageStartedAt + model + totalTokens
```

Não usar conteúdo textual.

---

## 10. Checkpoint

Arquivo padrão:

```text
.mergecost/checkpoints/codex-ledger.json
```

Modelo:

```ts
export interface CodexImportCheckpoint {
  version: 1;
  updatedAt: string;
  files: Record<string, CodexFileCheckpoint>;
}

export interface CodexFileCheckpoint {
  sourceFile: string;
  lastModifiedAt?: string;
  fileSizeBytes?: number;
  lastEventOffset?: number;
  lastTotalTokens?: number;
  lastTotalInputTokens?: number;
  lastTotalCachedInputTokens?: number;
  lastTotalOutputTokens?: number;
  lastTotalReasoningOutputTokens?: number;
  lastSeenAt: string;
}
```

### Uso histórico

Para import histórico, usar o último `total_token_usage` por arquivo e gerar um evento por sessão.

### Uso incremental

Para import incremental, calcular delta entre último checkpoint e novo `total_token_usage`, ou usar `last_token_usage` quando confiável.

---

## 11. Codex Log Parser v2

Criar parser específico para logs `rollout-*.jsonl`.

### Eventos relevantes

#### session_meta

Extrair:

```text
payload.id
payload.timestamp
payload.cwd
payload.originator
payload.cli_version
payload.source
payload.model_provider
```

#### turn_context

Extrair:

```text
payload.model
payload.cwd
```

#### event_msg token_count

Evento com:

```text
payload.type == "token_count"
```

Extrair:

```text
payload.info.total_token_usage
payload.info.last_token_usage
payload.rate_limits.plan_type
payload.rate_limits.limit_id
```

### Campos de token esperados

Normalizar nomes possíveis:

```text
input_tokens
cached_input_tokens
output_tokens
reasoning_output_tokens
total_tokens
```

---

## 12. Regras de total e custo

### Total tokens

Regra principal:

```text
totalTokens = inputTokens + outputTokens
```

Não somar cache e reasoning novamente.

### Uncached input

```text
uncachedInputTokens = inputTokens - cachedInputTokens
```

Nunca permitir negativo. Se negativo, clamp para zero e gerar warning.

### Reasoning

`reasoningOutputTokens` deve ser preservado como metadado, mas não somado novamente ao custo se já estiver contido em `outputTokens`.

---

## 13. Project Mapping

Nem todo log terá projeto explícito. Criar mapeamento configurável.

### Config em `.mergecostrc`

```json
{
  "projects": [
    {
      "project": "MergeCost",
      "repoNames": ["mergecost"],
      "repoPaths": ["C:\\Users\\erica\\projects\\mergecost"],
      "costCenter": "engineering",
      "client": null
    },
    {
      "project": "OFX Simples",
      "repoNames": ["gettdone", "ofx-engine", "ofx-web"],
      "costCenter": "product",
      "client": null
    }
  ]
}
```

### Regras

1. Se `repoPath` bate com `repoPaths`, usar project configurado.
2. Se `repoName` bate com `repoNames`, usar project configurado.
3. Senão `project = repoName`.
4. Se não houver repo, usar `project = "unknown"`.

---

## 14. Developer Identity

Para MVP, developer pode ser informado por CLI:

```bash
mergecost ledger import-codex --developer clayton
```

Ou por config:

```json
{
  "developer": {
    "id": "clayton",
    "name": "Clayton Gomes"
  }
}
```

Precedência:

```text
CLI --developer > config developer.id > OS username > local-user
```

---

## 15. Cost Profiles

Criar cost profiles configuráveis.

### Exemplo `.mergecostrc`

```json
{
  "costProfiles": [
    {
      "id": "codex-rate-card-2026-05",
      "name": "Codex rate card 2026-05",
      "currency": "USD",
      "basis": "token_rate_card",
      "models": {
        "gpt-5.3-codex": {
          "inputPerMillion": 0.0,
          "cachedInputPerMillion": 0.0,
          "outputPerMillion": 0.0,
          "creditMultiplier": 1.0
        }
      }
    },
    {
      "id": "plus-20-usd",
      "name": "ChatGPT Plus US$20 allocation",
      "currency": "USD",
      "basis": "subscription_allocation",
      "monthlyCostUsd": 20,
      "allocationMetric": "credits"
    }
  ]
}
```

### Observação

Os valores da rate card podem ser preenchidos inicialmente por configuração manual. Futuramente, uma API do MergeCost pode fornecer perfis de preço atualizados.

---

## 16. Cost Basis

Criar tipos:

```ts
export type CostBasis =
  | "token_rate_card"
  | "subscription_allocation"
  | "actual_billing"
  | "manual"
  | "unknown";

export type CostConfidence =
  | "official"
  | "high"
  | "medium"
  | "low"
  | "unknown";
```

### Interpretações

#### token_rate_card

Uso calculado por tabela de preço/créditos.

#### subscription_allocation

Rateio de plano mensal por tokens ou créditos.

#### actual_billing

Custo real cobrado, quando vier de billing oficial ou informado manualmente.

#### manual

Custo informado manualmente pela empresa.

#### unknown

Sem base suficiente.

---

## 17. Cost Calculation Result

```ts
export interface LedgerCostResult {
  usageEquivalentUsd?: number;
  estimatedCredits?: number;
  planAllocationUsd?: number;
  additionalBilledUsd?: number;
  costBasis: CostBasis;
  costConfidence: CostConfidence;
  pricingProfileId?: string;
  warnings: string[];
}
```

---

## 18. Usage Equivalent Cost

Calcular com rate card:

```text
uncachedInput = inputTokens - cachedInputTokens
usageEquivalent =
  uncachedInput / 1_000_000 * inputPerMillion
  + cachedInputTokens / 1_000_000 * cachedInputPerMillion
  + outputTokens / 1_000_000 * outputPerMillion
```

Se a rate card for baseada em créditos:

```text
estimatedCredits = formula por token/modelo
usageEquivalentUsd = estimatedCredits * creditToUsdRate
```

Para MVP, permitir configuração manual de `creditToUsdRate`.

---

## 19. Plan Allocation Cost

Para ratear plano mensal:

```text
planAllocationForGroup = groupUsageMetric / totalUsageMetricInPeriod * monthlyCostUsd
```

`allocationMetric` pode ser:

```text
tokens
credits
sessions
```

Recomendação:

```text
credits > tokens > sessions
```

se disponível.

### Exemplo

```text
monthlyCostUsd = 20
repoCredits = 328.45
totalCreditsInMonth = 8190
planAllocation = 328.45 / 8190 * 20 = US$ 0.80
```

---

## 20. Additional Billed Cost

Para MVP:

- default `unknown` ou `0` quando usuário informar que está coberto pelo plano;
- permitir config:

```json
{
  "billing": {
    "includedInPlan": true,
    "additionalBilledUsd": 0
  }
}
```

Em relatórios, exibir como:

```text
Additional billed: US$ 0.00, if covered by plan
```

ou:

```text
Additional billed: unknown
```

---

## 21. Comando `ledger import-codex`

### Assinatura

```bash
mergecost ledger import-codex [--source-path <path>] [--developer <id>] [--output <path>] [--since <period>] [--mode <mode>] [--dry-run]
```

### Opções

| Opção | Obrigatória | Default | Descrição |
|---|---:|---|---|
| `--source-path` | Não | auto | Caminho para logs Codex |
| `--developer` | Não | config/OS | ID do dev local |
| `--output` | Não | `.mergecost/usage-ledger.jsonl` | Ledger de saída |
| `--since` | Não | `90d` | Período a importar |
| `--mode` | Não | `historical` | `historical` ou `incremental` |
| `--dry-run` | Não | false | Mostra resumo sem escrever |

### Exemplos

```bash
mergecost ledger import-codex --developer clayton
mergecost ledger import-codex --source-path "C:\Users\erica\.codex\sessions" --developer clayton
mergecost ledger import-codex --mode incremental
mergecost ledger import-codex --since 30d --dry-run
```

---

## 22. Import Report

Exemplo de saída:

```text
MergeCost Codex Ledger Import

Source path: C:\Users\erica\.codex\sessions
Developer: clayton
Mode: historical
Files scanned: 169
Sessions imported: 168
Sessions skipped: 1
Events token_count scanned: 21,723
Models found: gpt-5.3-codex, gpt-5.5, gpt-5.4-mini
Ledger: .mergecost/usage-ledger.jsonl

Warnings:
- 1 session without token_count was skipped.
- Local Codex logs are estimated telemetry, not official billing.
```

---

## 23. Comando `ledger report`

### Assinatura

```bash
mergecost ledger report [--input <path>] [--period <period>] [--from <date>] [--to <date>] [--group-by <fields>] [--cost-profile <id>] [--format <format>] [--output <path>]
```

### Opções

| Opção | Obrigatória | Default | Descrição |
|---|---:|---|---|
| `--input` | Não | `.mergecost/usage-ledger.jsonl` | Caminho da ledger |
| `--period` | Não | `today` | `today`, `yesterday`, `7d`, `30d`, `month` |
| `--from` | Não | - | Data inicial YYYY-MM-DD |
| `--to` | Não | - | Data final YYYY-MM-DD |
| `--group-by` | Não | `repo` | Campos separados por vírgula |
| `--cost-profile` | Não | default | Perfil de custo |
| `--format` | Não | `text` | `text`, `json`, `csv`, `markdown` |
| `--output` | Não | - | Arquivo de saída |

### Group by suportados

```text
developer
repo
project
model
day
provider
tool
costCenter
client
```

### Exemplos

```bash
mergecost ledger report --period today --group-by repo
mergecost ledger report --period 7d --group-by developer,repo,model
mergecost ledger report --period month --group-by project --cost-profile plus-20-usd
mergecost ledger report --from 2026-05-01 --to 2026-05-28 --group-by repo,day --format csv --output report.csv
```

---

## 24. UsageLedgerReport

```ts
export interface UsageLedgerReport {
  generatedAt: string;
  period: {
    from: string;
    to: string;
    label: string;
  };
  groupBy: string[];
  costProfileId?: string;
  totals: UsageLedgerTotals;
  groups: UsageLedgerGroup[];
  warnings: string[];
}

export interface UsageLedgerTotals {
  sessions: number;
  totalTokens: number;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningOutputTokens: number;
  estimatedCredits?: number;
  usageEquivalentUsd?: number;
  planAllocationUsd?: number;
  additionalBilledUsd?: number;
}

export interface UsageLedgerGroup {
  key: Record<string, string>;
  sessions: number;
  totalTokens: number;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningOutputTokens: number;
  estimatedCredits?: number;
  usageEquivalentUsd?: number;
  planAllocationUsd?: number;
  additionalBilledUsd?: number;
  costConfidence: CostConfidence;
}
```

---

## 25. Saída em texto

Exemplo:

```text
MergeCost Usage Ledger Report — 2026-05-28

Period: today
Group by: repo
Cost profile: plus-20-usd

Totals
Sessions: 12
Total tokens: 18,430,220
Input tokens: 18,100,000
Cached input tokens: 17,200,000
Output tokens: 330,220
Reasoning output tokens: 42,100
Usage equivalent: US$ 4.82
Plan allocation: US$ 0.63
Additional billed: US$ 0.00, if covered by plan

Repo         Sessions  Tokens      Usage equiv.  Plan allocation  Models
gettdone     8         12,300,120  US$ 3.14      US$ 0.42         gpt-5.3-codex
mergecost    4          6,130,100  US$ 1.68      US$ 0.21         gpt-5.3-codex, gpt-5.5
```

---

## 26. Saída JSON

Serializar `UsageLedgerReport` completo.

---

## 27. Saída CSV

Colunas dinâmicas conforme `group-by`, mais métricas:

```csv
developer,repo,model,sessions,totalTokens,inputTokens,cachedInputTokens,outputTokens,reasoningOutputTokens,estimatedCredits,usageEquivalentUsd,planAllocationUsd,additionalBilledUsd,costConfidence
```

---

## 28. Saída Markdown

Gerar tabela legível para colar em issue, PR ou relatório.

---

## 29. API futura de coleta multi-dev

Esta spec não implementa a API central, mas deve preparar o formato.

A visão futura:

```text
Dev local CLI → coleta ledger local → envia metadata-only para API da empresa → relatório por projeto/repo/dev
```

Endpoint futuro sugerido:

```http
POST /api/v1/usage-events/batch
```

Payload:

```json
{
  "organizationId": "org_123",
  "developerId": "clayton",
  "events": []
}
```

### Requisitos para futura API

- Não aceitar prompts.
- Não aceitar respostas do modelo.
- Não aceitar código/diff.
- Aceitar somente metadata de uso.
- Deduplicar por `eventId`.
- Validar schema.
- Permitir relatórios por projeto/repo/dev/dia.

---

## 30. Reconciliation com billing da empresa

A empresa pode comparar:

```text
billing oficial total do provider
vs
usage ledger de desenvolvimento de código
```

Isso permite separar:

```text
uso de IA em desenvolvimento de código
uso de IA em suporte
uso de IA em produto/aplicação
uso de IA administrativo ou não classificado
```

Relatório futuro:

```text
OpenAI billing oficial em maio: US$ 2.400
MergeCost dev coding ledger: US$ 780 equivalent
Outros usos / não classificados: US$ 1.620
```

Essa visão é um dos potenciais grandes diferenciais B2B.

---

## 31. Preparação para PR costing futuro

A ledger por dia/projeto/repo não substitui PR costing. Ela prepara a base.

Próxima camada:

```text
UsageLedgerEvent
+ GitEventLedger
+ PR metadata
= PRCostAttribution
```

Para PRs novas, a precisão pode ser maior com:

- git hooks;
- session start/stop;
- checkpoint incremental;
- branch/commit capture;
- PR open/merge metadata.

---

## 32. Estrutura de pastas sugerida

Adicionar:

```text
src/
  ledger/
    UsageLedgerEvent.ts
    UsageLedgerStore.ts
    appendLedgerEvents.ts
    readLedgerEvents.ts
    dedupeLedgerEvents.ts
    buildUsageLedgerReport.ts
  codex/
    CodexRolloutParser.ts
    CodexTokenUsageExtractor.ts
    CodexModelExtractor.ts
    CodexCheckpointStore.ts
    importCodexToLedger.ts
  costing/
    CostProfile.ts
    CostBasis.ts
    calculateUsageEquivalentCost.ts
    calculatePlanAllocationCost.ts
    resolveCostProfile.ts
  projects/
    ProjectMapping.ts
    resolveProjectForUsage.ts
  commands/
    ledgerImportCodexCommand.ts
    ledgerReportCommand.ts
  renderers/
    renderUsageLedgerTextReport.ts
    renderUsageLedgerJsonReport.ts
    renderUsageLedgerCsvReport.ts
    renderUsageLedgerMarkdownReport.ts
```

Testes:

```text
tests/
  codex/
    CodexRolloutParser.test.ts
    CodexTokenUsageExtractor.test.ts
    CodexModelExtractor.test.ts
    importCodexToLedger.test.ts
  ledger/
    UsageLedgerStore.test.ts
    buildUsageLedgerReport.test.ts
  costing/
    calculateUsageEquivalentCost.test.ts
    calculatePlanAllocationCost.test.ts
    resolveCostProfile.test.ts
  projects/
    resolveProjectForUsage.test.ts
  commands/
    ledgerImportCodexCommand.test.ts
    ledgerReportCommand.test.ts
```

Fixtures:

```text
fixtures/
  codex-rollout/
    rollout-with-model-and-token-count.jsonl
    rollout-without-token-count.jsonl
    rollout-incremental.jsonl
```

---

## 33. Testes obrigatórios

### CodexRolloutParser

- Lê arquivo JSONL válido.
- Ignora linhas inválidas com warning.
- Extrai session_meta.
- Extrai model de turn_context.
- Extrai cwd de session_meta/turn_context.
- Extrai último total_token_usage.
- Extrai last_token_usage quando existir.
- Conta eventos token_count.

### CodexTokenUsageExtractor

- Extrai input tokens.
- Extrai cached input tokens.
- Extrai output tokens.
- Extrai reasoning output tokens.
- Calcula totalTokens como input + output.
- Não soma cache/reasoning duas vezes.
- Gera warning se cached > input.

### importCodexToLedger

- Cria evento por sessão no modo histórico.
- Gera eventId determinístico.
- Deduplica eventos.
- Preenche developer.
- Preenche repoName a partir de repoPath/cwd.
- Resolve project por configuração.
- Escreve ledger JSONL.
- Atualiza checkpoint.
- `--dry-run` não escreve.

### Costing

- Calcula usage equivalent por rate card.
- Calcula uncached input corretamente.
- Calcula plan allocation por tokens.
- Calcula plan allocation por credits.
- Não altera ledger original.

### Report

- Filtra por today.
- Filtra por 7d.
- Filtra por from/to.
- Agrupa por repo.
- Agrupa por developer,repo,model.
- Agrupa por project,day.
- Ordena por totalTokens decrescente.
- Gera text/json/csv/markdown.

---

## 34. Tratamento de erros

### Source path não encontrado

```text
Codex source path not found: <path>
```

### Nenhum rollout encontrado

```text
No Codex rollout-*.jsonl files found in <path>.
```

### Nenhum token_count encontrado

```text
No Codex token_count events found. Nothing imported.
```

### Ledger vazia

```text
Usage ledger is empty. Run `mergecost ledger import-codex` first.
```

### Cost profile inválido

```text
Cost profile not found: plus-20-usd.
```

### Group by inválido

```text
Invalid group-by field: sprint. Use developer, repo, project, model, day, provider, tool, costCenter or client.
```

---

## 35. Warnings

- Local Codex logs are estimated telemetry, not official billing.
- Some sessions did not contain model information.
- Some sessions did not contain cwd/repo information.
- Cached input tokens exceeded input tokens and were clamped.
- Plan allocation requires a monthly total usage period; using selected period as denominator.
- Additional billed cost is unknown unless configured.

---

## 36. README updates

Adicionar seção:

## Usage ledger

Explicar:

- O MergeCost separa uso de IA e custo.
- A ledger guarda tokens por dev/repo/projeto/modelo/dia.
- O custo é calculado depois com perfis configuráveis.
- Isso permite relatórios por dia, semana, mês e projeto.
- Logs locais do Codex são estimativa, não billing oficial.

Exemplo:

```bash
mergecost ledger import-codex --developer clayton
mergecost ledger report --period today --group-by repo
mergecost ledger report --period month --group-by project --cost-profile plus-20-usd
```

---

## 37. Critérios de aceite

A implementação será considerada concluída quando:

- `pnpm install` funcionar.
- `pnpm build` funcionar.
- `pnpm test` funcionar.
- `mergecost ledger import-codex --source-path ./fixtures/codex-rollout --developer clayton` importar eventos para `.mergecost/usage-ledger.jsonl`.
- Importação repetida não duplicar eventos.
- O parser extrair modelo de `turn_context`.
- O parser extrair tokens de `event_msg/token_count`.
- O cálculo não somar cache/reasoning duas vezes.
- `mergecost ledger report --period today --group-by repo` funcionar.
- `mergecost ledger report --period 7d --group-by developer,repo,model` funcionar.
- `mergecost ledger report --period month --group-by project --cost-profile plus-20-usd` funcionar.
- Saídas text/json/csv/markdown funcionarem.
- README documentar usage ledger e cost profiles.
- Nenhum prompt, resposta, diff ou código for exportado.

---

## 38. Prompt direto para o Codex

Use o prompt abaixo para pedir a implementação:

```text
Você é um engenheiro sênior TypeScript/Node.js. Implemente a Spec 008 do projeto MergeCost, evoluindo a CLI criada nas Specs 001 a 007.

Objetivo: criar uma usage ledger local e relatórios por dev/projeto/repo/modelo/dia, desacoplando uso de IA do cálculo de custo.

Requisitos principais:
- Criar `.mergecost/usage-ledger.jsonl`
- Criar comando `mergecost ledger import-codex`
- Criar comando `mergecost ledger report`
- Ler logs Codex `rollout-*.jsonl`
- Extrair modelo de `turn_context.payload.model`
- Extrair cwd de `session_meta` ou `turn_context`
- Extrair tokens de eventos `event_msg` com `payload.type == "token_count"`
- Usar último `payload.info.total_token_usage` por arquivo no modo histórico
- Suportar checkpoint para modo incremental
- Não somar cache/reasoning duas vezes
- Criar `UsageLedgerEvent`
- Criar cost profiles configuráveis
- Calcular usage equivalent cost
- Calcular plan allocation cost
- Suportar `costBasis` e `costConfidence`
- Agrupar relatórios por developer, repo, project, model, day, provider, tool, costCenter e client
- Gerar saída text, json, csv e markdown
- Criar testes unitários e fixtures de rollout Codex
- Atualizar README

Restrições:
- Não implementar Git hooks ainda
- Não implementar PR attribution nesta spec
- Não implementar API central multi-dev ainda
- Não enviar dados para rede externa
- Não exportar prompts, respostas, diffs ou código

Critérios de aceite:
- `pnpm install`, `pnpm build` e `pnpm test` devem funcionar
- Importação Codex deve criar ledger JSONL
- Importação repetida não deve duplicar eventos
- Relatórios por repo/projeto/modelo/dia devem funcionar
- Custos devem ser recalculáveis sem alterar a ledger
```

---

## 39. Próximas specs sugeridas

Depois desta spec, a sequência recomendada é:

### Spec 009 — Git Hooks and PR Attribution for New Work

Objetivo:

- Instalar hooks locais.
- Capturar commits, pushes, branch changes.
- Correlacionar usage ledger com git event ledger.
- Melhorar custo por PR para trabalho novo.

### Spec 010 — Team Collection API

Objetivo:

- Criar API metadata-only para receber eventos de múltiplos devs.
- Deduplicar eventos.
- Gerar relatório por empresa/projeto/repo/dev.
- Preparar comparação com billing oficial.

### Spec 011 — Billing Reconciliation

Objetivo:

- Importar billing oficial/manual.
- Comparar total provider vs desenvolvimento de código.
- Separar dev coding spend de outros usos de IA.

---

## 40. Resumo final

A Spec 008 muda o MergeCost de uma ferramenta focada apenas em PR para uma base mais forte:

```text
ledger de uso de IA por dev/projeto/repo/modelo/dia
```

Essa base permite relatórios úteis imediatamente, mesmo sem attribution por commit/PR. Também prepara o caminho para custo por PR em trabalhos novos, usando hooks e checkpoints.

A visão maior passa a ser:

```text
Billing mostra quanto foi cobrado.
MergeCost mostra onde o uso de IA de engenharia foi parar.
```

