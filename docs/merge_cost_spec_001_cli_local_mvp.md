# MergeCost — Spec 001 — CLI Local MVP

## 1. Objetivo da atividade

Criar a primeira versão funcional da CLI `mergecost`.

Essa versão deve permitir que um usuário rode um comando local apontando para um arquivo de sessões de IA em JSON ou CSV e receba um relatório de custo agrupado por repositório e branch.

A CLI ainda **não precisa ler logs reais do Claude Code, Codex, Cursor ou Copilot**. Nesta primeira spec, ela trabalha com um formato de entrada padronizado, simulando ou importando sessões já normalizadas.

Essa decisão reduz o escopo e permite validar rapidamente:

- parsing de entrada;
- cálculo de tokens;
- cálculo de custo;
- agrupamento por repo/branch;
- filtros por período;
- exportação em texto, JSON, CSV e Markdown;
- base arquitetural da CLI.

---

## 2. Resultado esperado

Ao final da implementação, deve ser possível rodar:

```bash
mergecost scan --input ./sample-ai-sessions.json --since 14d
```

E receber um relatório como:

```text
MergeCost Report — last 14 days

Repo: ofx-engine
Branch: feature/parser-banco-inter
AI spend: US$ 6.42
Tokens: 1,820,000
Sessions: 8

Repo: ofx-engine
Branch: refactor/ocr-pipeline
AI spend: US$ 31.88
Tokens: 8,900,000
Sessions: 22
```

Também deve ser possível exportar:

```bash
mergecost scan --input ./sample-ai-sessions.json --since 14d --format json --output report.json
mergecost scan --input ./sample-ai-sessions.json --since 14d --format csv --output report.csv
mergecost scan --input ./sample-ai-sessions.json --since 14d --format markdown --output report.md
```

---

## 3. Escopo incluído

Esta spec inclui:

- Criar projeto TypeScript para CLI Node.js.
- Criar comando `scan`.
- Aceitar arquivo de entrada JSON.
- Aceitar arquivo de entrada CSV.
- Validar schema básico das sessões.
- Filtrar sessões por período usando `--since`.
- Agrupar sessões por `repoName` + `branch`.
- Calcular tokens totais.
- Calcular custo total.
- Calcular número de sessões.
- Gerar saída em formato texto no terminal.
- Gerar saída JSON.
- Gerar saída CSV.
- Gerar saída Markdown.
- Escrever arquivo de saída quando `--output` for informado.
- Criar dados de exemplo.
- Criar testes unitários para parsing, filtros, agregação e renderização.
- Criar README com instruções de uso.

---

## 4. Fora de escopo nesta spec

Não implementar ainda:

- Leitura real de logs do Claude Code.
- Leitura real de logs do Codex.
- Leitura real de logs do Cursor.
- Leitura real de logs do Copilot.
- Integração com GitHub API.
- Associação com PR.
- Dashboard web.
- Login/autenticação.
- Banco de dados.
- Envio de dados para nuvem.
- Pricing dinâmico por modelo via API externa.
- Detecção automática sofisticada de projeto.
- Integração com Jira/Linear.

---

## 5. Princípios da implementação

### 5.1 Local-first

A CLI deve rodar localmente e não deve enviar nenhum dado para servidores externos.

### 5.2 Metadata-only

O formato de entrada não deve conter código, prompt completo nem resposta completa do modelo. A ferramenta trabalha apenas com metadados de uso.

### 5.3 Determinística

Dado o mesmo arquivo de entrada e os mesmos parâmetros, a CLI deve produzir o mesmo resultado.

### 5.4 Simples antes de inteligente

A primeira versão deve preferir regras simples e explícitas. O objetivo é criar uma base confiável para evoluções futuras.

---

## 6. Stack recomendada

- Runtime: Node.js >= 20
- Linguagem: TypeScript
- Package manager: pnpm
- CLI framework: Commander.js
- Validação de schema: Zod
- Testes: Vitest
- CSV parser/stringifier: csv-parse e csv-stringify ou biblioteca equivalente
- Datas: date-fns ou implementação simples nativa
- Lint/format: ESLint + Prettier, se não atrasar o MVP

---

## 7. Estrutura de pastas sugerida

```text
mergecost/
  package.json
  tsconfig.json
  README.md
  samples/
    sample-ai-sessions.json
    sample-ai-sessions.csv
  src/
    cli.ts
    commands/
      scanCommand.ts
    domain/
      AiSession.ts
      Report.ts
    parsers/
      parseJsonSessions.ts
      parseCsvSessions.ts
    services/
      filterSessions.ts
      aggregateSessions.ts
      calculateCosts.ts
    renderers/
      renderTextReport.ts
      renderJsonReport.ts
      renderCsvReport.ts
      renderMarkdownReport.ts
    utils/
      parseSince.ts
      formatCurrency.ts
      formatNumber.ts
      fileOutput.ts
    errors/
      AppError.ts
  tests/
    parseSince.test.ts
    parseJsonSessions.test.ts
    parseCsvSessions.test.ts
    aggregateSessions.test.ts
    renderers.test.ts
```

---

## 8. Modelo de dados de entrada

### 8.1 AiSession

Cada sessão representa um bloco de uso de IA associado a um repositório e uma branch.

```ts
export type AiProvider =
  | "claude_code"
  | "codex"
  | "cursor"
  | "copilot"
  | "gemini"
  | "unknown";

export interface AiSession {
  id: string;
  provider: AiProvider;
  model?: string;
  repoPath?: string;
  repoName: string;
  branch: string;
  startedAt: string;
  endedAt?: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  estimatedCostUsd?: number;
}
```

### 8.2 Campos obrigatórios

Obrigatórios:

- `id`
- `provider`
- `repoName`
- `branch`
- `startedAt`

### 8.3 Campos opcionais

Opcionais:

- `model`
- `repoPath`
- `endedAt`
- `inputTokens`
- `outputTokens`
- `cacheTokens`
- `reasoningTokens`
- `totalTokens`
- `estimatedCostUsd`

### 8.4 Regra para totalTokens

Se `totalTokens` vier preenchido, usar esse valor.

Se `totalTokens` não vier preenchido, calcular como:

```text
totalTokens = inputTokens + outputTokens + cacheTokens + reasoningTokens
```

Campos ausentes devem ser tratados como zero.

### 8.5 Regra para estimatedCostUsd

Se `estimatedCostUsd` vier preenchido, usar esse valor.

Se `estimatedCostUsd` não vier preenchido, usar cálculo estimado simplificado por provider/model, conforme tabela local.

Nesta primeira spec, pode ser implementada uma tabela simples e editável no código.

Exemplo:

```ts
const DEFAULT_PRICING = {
  claude_code: {
    default: {
      inputPerMillion: 3,
      outputPerMillion: 15,
      cachePerMillion: 0.3,
      reasoningPerMillion: 15
    }
  },
  codex: {
    default: {
      inputPerMillion: 1.25,
      outputPerMillion: 10,
      cachePerMillion: 0.125,
      reasoningPerMillion: 10
    }
  },
  cursor: {
    default: {
      inputPerMillion: 3,
      outputPerMillion: 15,
      cachePerMillion: 0.3,
      reasoningPerMillion: 15
    }
  },
  copilot: {
    default: {
      inputPerMillion: 0,
      outputPerMillion: 0,
      cachePerMillion: 0,
      reasoningPerMillion: 0
    }
  },
  gemini: {
    default: {
      inputPerMillion: 1.25,
      outputPerMillion: 5,
      cachePerMillion: 0.125,
      reasoningPerMillion: 5
    }
  },
  unknown: {
    default: {
      inputPerMillion: 0,
      outputPerMillion: 0,
      cachePerMillion: 0,
      reasoningPerMillion: 0
    }
  }
};
```

Observação: esses valores são placeholders para MVP. A implementação deve deixar claro no README que custos são estimativas, a menos que `estimatedCostUsd` venha informado no arquivo de entrada.

### 8.6 Fórmula de custo

```text
cost =
  inputTokens / 1_000_000 * inputPerMillion
+ outputTokens / 1_000_000 * outputPerMillion
+ cacheTokens / 1_000_000 * cachePerMillion
+ reasoningTokens / 1_000_000 * reasoningPerMillion
```

Se apenas `totalTokens` existir e não houver breakdown por tipo, usar uma regra simplificada:

```text
estimatedCostUsd = totalTokens / 1_000_000 * fallbackPerMillion
```

`fallbackPerMillion` pode ser configurado por provider. Exemplo inicial:

```ts
const FALLBACK_PRICING_PER_MILLION = {
  claude_code: 8,
  codex: 5,
  cursor: 8,
  copilot: 0,
  gemini: 3,
  unknown: 0
};
```

---

## 9. Exemplo de entrada JSON

Arquivo: `samples/sample-ai-sessions.json`

```json
[
  {
    "id": "sess_001",
    "provider": "claude_code",
    "model": "claude-sonnet-4.5",
    "repoPath": "/Users/clayton/projects/ofx-engine",
    "repoName": "ofx-engine",
    "branch": "feature/parser-banco-inter",
    "startedAt": "2026-05-20T10:00:00Z",
    "endedAt": "2026-05-20T10:45:00Z",
    "inputTokens": 450000,
    "outputTokens": 120000,
    "cacheTokens": 80000,
    "reasoningTokens": 0
  },
  {
    "id": "sess_002",
    "provider": "codex",
    "model": "gpt-5.5-codex",
    "repoPath": "/Users/clayton/projects/ofx-engine",
    "repoName": "ofx-engine",
    "branch": "feature/parser-banco-inter",
    "startedAt": "2026-05-21T14:00:00Z",
    "endedAt": "2026-05-21T15:10:00Z",
    "inputTokens": 700000,
    "outputTokens": 220000,
    "cacheTokens": 250000,
    "reasoningTokens": 50000
  },
  {
    "id": "sess_003",
    "provider": "claude_code",
    "model": "claude-sonnet-4.5",
    "repoPath": "/Users/clayton/projects/ofx-engine",
    "repoName": "ofx-engine",
    "branch": "refactor/ocr-pipeline",
    "startedAt": "2026-05-22T09:00:00Z",
    "endedAt": "2026-05-22T12:30:00Z",
    "totalTokens": 8900000,
    "estimatedCostUsd": 31.88
  }
]
```

---

## 10. Exemplo de entrada CSV

Arquivo: `samples/sample-ai-sessions.csv`

```csv
id,provider,model,repoPath,repoName,branch,startedAt,endedAt,inputTokens,outputTokens,cacheTokens,reasoningTokens,totalTokens,estimatedCostUsd
sess_001,claude_code,claude-sonnet-4.5,/Users/clayton/projects/ofx-engine,ofx-engine,feature/parser-banco-inter,2026-05-20T10:00:00Z,2026-05-20T10:45:00Z,450000,120000,80000,0,,
sess_002,codex,gpt-5.5-codex,/Users/clayton/projects/ofx-engine,ofx-engine,feature/parser-banco-inter,2026-05-21T14:00:00Z,2026-05-21T15:10:00Z,700000,220000,250000,50000,,
sess_003,claude_code,claude-sonnet-4.5,/Users/clayton/projects/ofx-engine,ofx-engine,refactor/ocr-pipeline,2026-05-22T09:00:00Z,2026-05-22T12:30:00Z,,,,,8900000,31.88
```

---

## 11. Comando `scan`

### 11.1 Assinatura

```bash
mergecost scan --input <path> [--since <period>] [--format <format>] [--output <path>]
```

### 11.2 Opções

| Opção | Obrigatória | Default | Descrição |
|---|---:|---|---|
| `--input` | Sim | - | Caminho para arquivo JSON ou CSV com sessões de IA |
| `--since` | Não | `30d` | Período considerado. Exemplos: `7d`, `14d`, `30d` |
| `--format` | Não | `text` | Formato de saída: `text`, `json`, `csv`, `markdown` |
| `--output` | Não | - | Caminho para salvar arquivo de saída |

### 11.3 Exemplos

```bash
mergecost scan --input ./samples/sample-ai-sessions.json
mergecost scan --input ./samples/sample-ai-sessions.json --since 7d
mergecost scan --input ./samples/sample-ai-sessions.csv --since 14d
mergecost scan --input ./samples/sample-ai-sessions.json --format json
mergecost scan --input ./samples/sample-ai-sessions.json --format markdown --output report.md
```

---

## 12. Parsing do parâmetro `--since`

### 12.1 Formatos aceitos

Aceitar inicialmente:

- `1d`
- `7d`
- `14d`
- `30d`
- `90d`

Onde `d` significa dias.

### 12.2 Regra

`--since 14d` significa considerar sessões cujo `startedAt` seja maior ou igual a:

```text
agora - 14 dias
```

### 12.3 Tratamento de erro

Se o valor for inválido:

```text
Invalid --since value. Use values like 7d, 14d, 30d or 90d.
```

---

## 13. Agregação

### 13.1 Chave de agrupamento

Agrupar por:

```text
repoName + branch
```

### 13.2 Campos do grupo

Cada grupo deve conter:

```ts
export interface BranchCostSummary {
  repoName: string;
  branch: string;
  providers: Record<string, number>;
  sessionsCount: number;
  inputTokens: number;
  outputTokens: number;
  cacheTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  firstSessionAt: string;
  lastSessionAt: string;
}
```

`providers` deve indicar quantidade de sessões por provider:

```json
{
  "claude_code": 3,
  "codex": 2
}
```

### 13.3 Ordenação

Ordenar grupos por `estimatedCostUsd` decrescente.

---

## 14. Modelo de relatório

```ts
export interface ScanReport {
  generatedAt: string;
  since: string;
  totalSessions: number;
  totalTokens: number;
  totalEstimatedCostUsd: number;
  groups: BranchCostSummary[];
}
```

---

## 15. Saída em texto

Formato esperado:

```text
MergeCost Report — last 14 days

Total AI spend: US$ 38.30
Total tokens: 10,720,000
Total sessions: 10

Repo: ofx-engine
Branch: refactor/ocr-pipeline
AI spend: US$ 31.88
Tokens: 8,900,000
Sessions: 1
Providers: claude_code=1

Repo: ofx-engine
Branch: feature/parser-banco-inter
AI spend: US$ 6.42
Tokens: 1,820,000
Sessions: 2
Providers: claude_code=1, codex=1
```

Valores monetários devem ter duas casas decimais.

---

## 16. Saída JSON

Deve serializar o objeto `ScanReport`.

Exemplo:

```json
{
  "generatedAt": "2026-05-27T23:00:00.000Z",
  "since": "14d",
  "totalSessions": 3,
  "totalTokens": 10720000,
  "totalEstimatedCostUsd": 38.3,
  "groups": [
    {
      "repoName": "ofx-engine",
      "branch": "refactor/ocr-pipeline",
      "providers": {
        "claude_code": 1
      },
      "sessionsCount": 1,
      "inputTokens": 0,
      "outputTokens": 0,
      "cacheTokens": 0,
      "reasoningTokens": 0,
      "totalTokens": 8900000,
      "estimatedCostUsd": 31.88,
      "firstSessionAt": "2026-05-22T09:00:00Z",
      "lastSessionAt": "2026-05-22T09:00:00Z"
    }
  ]
}
```

---

## 17. Saída CSV

Colunas esperadas:

```csv
repoName,branch,sessionsCount,totalTokens,estimatedCostUsd,providers,firstSessionAt,lastSessionAt
```

Exemplo:

```csv
repoName,branch,sessionsCount,totalTokens,estimatedCostUsd,providers,firstSessionAt,lastSessionAt
ofx-engine,refactor/ocr-pipeline,1,8900000,31.88,claude_code=1,2026-05-22T09:00:00Z,2026-05-22T09:00:00Z
ofx-engine,feature/parser-banco-inter,2,1820000,6.42,"claude_code=1,codex=1",2026-05-20T10:00:00Z,2026-05-21T14:00:00Z
```

---

## 18. Saída Markdown

Formato esperado:

```markdown
# MergeCost Report — last 14 days

- Total AI spend: US$ 38.30
- Total tokens: 10,720,000
- Total sessions: 10

| Repo | Branch | AI spend | Tokens | Sessions | Providers |
|---|---|---:|---:|---:|---|
| ofx-engine | refactor/ocr-pipeline | US$ 31.88 | 8,900,000 | 1 | claude_code=1 |
| ofx-engine | feature/parser-banco-inter | US$ 6.42 | 1,820,000 | 2 | claude_code=1, codex=1 |
```

---

## 19. Tratamento de erros

### 19.1 Arquivo não informado

```text
Missing required option: --input <path>
```

### 19.2 Arquivo não encontrado

```text
Input file not found: ./path/file.json
```

### 19.3 Extensão inválida

```text
Unsupported input file format. Use .json or .csv.
```

### 19.4 JSON inválido

```text
Invalid JSON input file.
```

### 19.5 CSV inválido

```text
Invalid CSV input file.
```

### 19.6 Schema inválido

Exemplo:

```text
Invalid AI session at index 2: repoName is required.
```

### 19.7 Formato de saída inválido

```text
Invalid --format value. Use text, json, csv or markdown.
```

---

## 20. Testes obrigatórios

Criar testes para:

### parseSince

- `7d` retorna data válida.
- `14d` retorna data válida.
- `30d` retorna data válida.
- valor inválido lança erro.

### parseJsonSessions

- parseia JSON válido.
- rejeita JSON inválido.
- rejeita item sem `repoName`.
- aceita campos opcionais ausentes.

### parseCsvSessions

- parseia CSV válido.
- converte campos numéricos.
- trata campos numéricos vazios como undefined/zero conforme regra.
- rejeita item sem campos obrigatórios.

### calculateCosts

- usa `estimatedCostUsd` quando informado.
- calcula `totalTokens` quando ausente.
- usa fallback quando só `totalTokens` existe.
- calcula custo por breakdown de tokens.

### aggregateSessions

- agrupa por repoName + branch.
- soma tokens.
- soma custo.
- conta sessões.
- ordena por custo decrescente.

### renderers

- renderTextReport gera texto contendo repo, branch, custo e tokens.
- renderJsonReport retorna JSON válido.
- renderCsvReport contém cabeçalho esperado.
- renderMarkdownReport contém tabela Markdown.

---

## 21. README mínimo

O README deve conter:

- O que é o MergeCost.
- Objetivo da CLI.
- Instalação local.
- Comandos disponíveis.
- Exemplo de JSON de entrada.
- Exemplo de CSV de entrada.
- Exemplos de uso.
- Explicação de custo estimado.
- Aviso de privacidade.

### Texto de privacidade sugerido

```text
MergeCost CLI runs locally and does not upload your code, prompts, model responses, diffs, secrets or repository files. This MVP only reads metadata from the input file you provide and generates local reports.
```

---

## 22. Critérios de aceite

A implementação será considerada concluída quando:

- `pnpm install` funcionar.
- `pnpm build` funcionar.
- `pnpm test` funcionar.
- `mergecost scan --input ./samples/sample-ai-sessions.json --since 14d` gerar relatório em texto.
- `mergecost scan --input ./samples/sample-ai-sessions.csv --since 14d` gerar relatório em texto.
- `--format json` gerar JSON válido.
- `--format csv` gerar CSV válido.
- `--format markdown` gerar Markdown válido.
- `--output report.md` criar arquivo no caminho informado.
- Erros comuns mostrarem mensagens amigáveis.
- README explicar claramente que custos são estimativas quando não informados na entrada.
- Nenhum dado ser enviado para rede externa.

---

## 23. Prompt direto para o Codex

Use o prompt abaixo para pedir a implementação:

```text
Você é um engenheiro sênior TypeScript/Node.js. Implemente a Spec 001 do projeto MergeCost.

Objetivo: criar uma CLI local chamada `mergecost` com comando `scan`, capaz de ler sessões de IA em JSON ou CSV, filtrar por período, calcular tokens/custos, agrupar por repoName + branch e gerar relatórios em text, json, csv e markdown.

Requisitos principais:
- Node.js >= 20
- TypeScript
- pnpm
- Commander.js para CLI
- Zod para validação
- Vitest para testes
- Não enviar nenhum dado para rede externa
- Criar samples JSON/CSV
- Criar README
- Criar testes cobrindo parsing, filtros, cálculo, agregação e renderização

Siga exatamente a estrutura sugerida na spec, a menos que haja um motivo técnico claro para ajustar.

Critérios de aceite:
- pnpm install, pnpm build e pnpm test devem funcionar
- `mergecost scan --input ./samples/sample-ai-sessions.json --since 14d` deve gerar relatório em texto
- `mergecost scan --input ./samples/sample-ai-sessions.csv --since 14d` deve gerar relatório em texto
- `--format json|csv|markdown` deve funcionar
- `--output` deve salvar o arquivo
- Mensagens de erro devem ser amigáveis
- README deve explicar uso, exemplos e privacidade

Não implemente ainda integração com GitHub, logs reais do Claude Code/Codex, dashboard web, banco de dados ou autenticação.
```

---

## 24. Próxima spec após esta

Depois que a CLI Local MVP estiver funcionando, a próxima documentação deve ser:

**Spec 002 — Git Local Context**

Objetivo:

- Detectar automaticamente repositório Git atual.
- Detectar branch atual.
- Permitir enriquecer sessões sem `repoName` e `branch` usando contexto local.
- Coletar commits recentes.
- Preparar base para associação futura com PRs do GitHub.

Depois:

**Spec 003 — GitHub PR Attribution**

Objetivo:

- Conectar com GitHub token.
- Buscar PRs de um repo.
- Mapear branch para PR.
- Gerar custo por PR.
- Identificar PR mergeado e PR fechado sem merge.

