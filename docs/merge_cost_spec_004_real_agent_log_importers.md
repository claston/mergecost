# MergeCost — Spec 004 — Real Agent Log Importers

## 1. Objetivo da atividade

Evoluir o MergeCost para sair de arquivos manuais/simulados e começar a importar sessões reais de ferramentas de desenvolvimento com IA.

Nas Specs anteriores:

- Spec 001 criou a CLI local com input JSON/CSV normalizado.
- Spec 002 adicionou contexto Git local.
- Spec 003 adicionou atribuição de custo por Pull Request no GitHub.

Nesta Spec 004, o objetivo é criar uma arquitetura de **importadores plugáveis** para transformar logs reais de ferramentas como Claude Code, Codex, Cursor, Copilot e Gemini CLI no modelo interno `AiSession`.

O MVP desta spec deve começar com suporte real ou semirrealista para:

- Claude Code, se os logs locais forem encontrados;
- Codex, se houver formato local acessível;
- Generic JSONL, como fallback para logs customizados;
- Manual directory scan, para permitir evolução sem travar em uma ferramenta específica.

A promessa continua sendo:

> Nunca enviar código, prompts ou respostas completas. Apenas metadados de custo e uso.

---

## 2. Resultado esperado

Ao final da implementação, o usuário deve conseguir rodar:

```bash
mergecost import --source claude-code --output ./sessions.json
```

E obter um arquivo normalizado no formato `AiSession[]`:

```json
[
  {
    "id": "claude_code_abc123",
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
    "reasoningTokens": 0,
    "totalTokens": 650000,
    "estimatedCostUsd": 3.42
  }
]
```

Depois, esse arquivo deve funcionar com comandos existentes:

```bash
mergecost scan --input ./sessions.json --since 14d
mergecost pr-cost --input ./sessions.json --repo owner/repo --since 14d
```

---

## 3. Escopo incluído

Esta spec inclui:

- Criar comando `import`.
- Criar arquitetura plugável de importadores.
- Criar interface comum `AgentLogImporter`.
- Criar importador `generic-jsonl`.
- Criar importador `claude-code` com detecção de caminhos locais prováveis.
- Criar importador `codex` com implementação defensiva e extensível.
- Criar opção `--dry-run`.
- Criar opção `--redact` ativa por padrão.
- Criar opção `--include-raw` desativada por padrão.
- Criar opção `--source-path` para apontar caminho manual.
- Criar opção `--use-git-context` para enriquecer repo/branch.
- Criar saída JSON normalizada.
- Criar saída CSV normalizada.
- Criar relatório de importação.
- Criar testes unitários usando fixtures locais.
- Criar fixtures com logs sintéticos.
- Atualizar README.

---

## 4. Fora de escopo nesta spec

Não implementar ainda:

- Sincronização contínua em background.
- Daemon local.
- Watch mode.
- Upload para dashboard SaaS.
- Leitura de conteúdo de código-fonte.
- Envio de prompts completos.
- Envio de respostas completas de modelo.
- Billing real.
- Integração com APIs de Anthropic/OpenAI para buscar usage remoto.
- Integração com Cursor cloud.
- Integração com GitHub Copilot organization billing.
- Suporte completo e garantido para todos os formatos reais de cada ferramenta.

---

## 5. Princípios da implementação

### 5.1 Privacy-first por padrão

O importador deve ignorar ou remover:

- prompt completo;
- resposta completa do modelo;
- trechos de código;
- diffs;
- paths sensíveis quando possível;
- secrets;
- conteúdo de arquivos.

O output padrão deve conter apenas metadados.

### 5.2 Importadores defensivos

Logs reais mudam com frequência. O código deve tolerar campos ausentes, formatos parciais e variações.

### 5.3 Normalização primeiro

Cada importador pode ler formatos diferentes, mas todos devem gerar `AiSession[]`.

### 5.4 Sem rede externa

Nesta spec, os importadores devem ler apenas arquivos locais. Nenhuma chamada para Anthropic, OpenAI, GitHub, Cursor ou outro serviço deve ser feita pelo comando `import`.

### 5.5 Transparência

O comando deve informar quantos arquivos foram lidos, quantas sessões foram extraídas, quantas foram ignoradas e por quê.

---

## 6. Novo comando `import`

### 6.1 Assinatura

```bash
mergecost import --source <source> [--source-path <path>] [--output <path>] [--format <format>] [--since <period>] [--use-git-context] [--dry-run] [--include-raw]
```

### 6.2 Opções

| Opção | Obrigatória | Default | Descrição |
|---|---:|---|---|
| `--source` | Sim | - | Fonte de importação: `claude-code`, `codex`, `generic-jsonl` |
| `--source-path` | Não | auto | Caminho manual para arquivo ou diretório de logs |
| `--output` | Não | `./mergecost-sessions.json` | Caminho do arquivo de saída |
| `--format` | Não | `json` | Formato de saída: `json` ou `csv` |
| `--since` | Não | `30d` | Importar somente sessões dentro do período |
| `--use-git-context` | Não | false | Enriquecer sessões com repo/branch atual quando ausentes |
| `--dry-run` | Não | false | Não cria arquivo, apenas mostra resumo |
| `--include-raw` | Não | false | Incluir metadados brutos seguros para debug. Nunca incluir prompt/resposta por padrão |

### 6.3 Exemplos

```bash
mergecost import --source claude-code
mergecost import --source claude-code --since 14d --output ./sessions.json
mergecost import --source claude-code --source-path ~/.claude/projects --output ./sessions.json
mergecost import --source generic-jsonl --source-path ./logs/agent-usage.jsonl --output ./sessions.json
mergecost import --source codex --dry-run
mergecost import --source claude-code --use-git-context --format csv --output ./sessions.csv
```

---

## 7. Fontes suportadas nesta spec

## 7.1 `generic-jsonl`

Importador genérico para arquivos JSONL.

Objetivo:

- permitir testes com logs sintéticos;
- permitir integração manual com ferramentas ainda não suportadas;
- facilitar validação do pipeline de importação.

Cada linha deve ser um JSON.

O importador deve aceitar dois formatos:

### 7.1.1 Formato já normalizado

```json
{"id":"sess_001","provider":"claude_code","repoName":"ofx-engine","branch":"feature/parser","startedAt":"2026-05-20T10:00:00Z","inputTokens":1000,"outputTokens":500}
```

### 7.1.2 Formato genérico de evento

```json
{"session_id":"abc","tool":"claude_code","model":"claude-sonnet-4.5","cwd":"/Users/clayton/projects/ofx-engine","timestamp":"2026-05-20T10:00:00Z","usage":{"input_tokens":1000,"output_tokens":500,"cache_tokens":100}}
```

O importador deve mapear para `AiSession`.

---

## 7.2 `claude-code`

Importador para logs locais do Claude Code.

Como os formatos e caminhos podem variar por versão e sistema operacional, a implementação deve ser flexível.

### Caminhos prováveis para busca automática

Tentar, em ordem:

```text
~/.claude/projects
~/.config/claude
~/Library/Application Support/Claude
```

Observação:

- O caminho exato pode mudar.
- O README deve orientar o usuário a usar `--source-path` se a detecção automática não encontrar logs.

### Estratégia de parsing

O importador deve procurar arquivos:

```text
*.jsonl
*.json
```

E tentar extrair campos de uso/tokens com nomes conhecidos ou aproximados:

```text
usage.input_tokens
usage.output_tokens
usage.cache_creation_input_tokens
usage.cache_read_input_tokens
usage.reasoning_tokens
message.usage.input_tokens
message.usage.output_tokens
input_tokens
output_tokens
cache_tokens
total_tokens
cost_usd
estimated_cost_usd
```

Também tentar extrair:

```text
session_id
id
model
cwd
repo_path
timestamp
created_at
started_at
ended_at
```

### Importante

Se uma linha contiver conteúdo textual de prompt ou resposta, não incluir no output.

Campos a ignorar explicitamente:

```text
prompt
content
messages
response
completion
text
diff
patch
code
file_content
```

---

## 7.3 `codex`

Importador para logs locais do Codex ou OpenAI Codex CLI, com implementação defensiva.

Como o formato pode variar, o MVP deve:

- aceitar `--source-path` para diretório ou arquivo;
- procurar arquivos `*.jsonl` e `*.json`;
- tentar mapear campos de usage conhecidos;
- gerar warning se não encontrar arquivos compatíveis;
- nunca quebrar silenciosamente.

Caminhos prováveis para busca automática podem incluir:

```text
~/.codex
~/.config/codex
~/.openai/codex
```

README deve deixar claro:

```text
Codex importer is experimental. If auto-detection fails, provide --source-path pointing to your local usage/log files.
```

---

## 8. Interface comum de importadores

Criar:

```ts
export type AgentLogSource = "claude-code" | "codex" | "generic-jsonl";

export interface ImportOptions {
  source: AgentLogSource;
  sourcePath?: string;
  since: Date;
  useGitContext: boolean;
  includeRaw: boolean;
}

export interface ImportResult {
  source: AgentLogSource;
  sourcePaths: string[];
  filesScanned: number;
  recordsScanned: number;
  sessionsImported: number;
  sessionsSkipped: number;
  sessions: AiSession[];
  warnings: string[];
  skippedReasons: Record<string, number>;
}

export interface AgentLogImporter {
  source: AgentLogSource;
  detectDefaultPaths(): Promise<string[]>;
  import(options: ImportOptions): Promise<ImportResult>;
}
```

---

## 9. Registry de importadores

Criar:

```ts
export class ImporterRegistry {
  register(importer: AgentLogImporter): void;
  get(source: AgentLogSource): AgentLogImporter;
  list(): AgentLogSource[];
}
```

Fontes desconhecidas devem gerar erro amigável:

```text
Unsupported import source: xyz. Use claude-code, codex or generic-jsonl.
```

---

## 10. Normalização para AiSession

Todos os importadores devem produzir o mesmo modelo:

```ts
export interface AiSession {
  id: string;
  provider: AiProvider;
  model?: string;
  repoPath?: string;
  repoName?: string;
  branch?: string;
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

Observação:

Nesta spec, `repoName` e `branch` podem estar ausentes no output do importador, desde que possam ser enriquecidos depois pelo `scan --use-git-context` ou por specs futuras.

### 10.1 ID da sessão

Se o log trouxer ID confiável, usar esse ID com prefixo do provider:

```text
claude_code_<session_id>
codex_<session_id>
```

Se não trouxer, gerar hash determinístico com:

```text
provider + sourcePath + timestamp + model + token counts
```

Não usar conteúdo textual de prompt/resposta para gerar hash.

---

## 11. Extração de repoName a partir de repoPath

Se `repoPath` existir e `repoName` não existir:

```text
repoName = basename(repoPath)
```

Exemplo:

```text
/Users/clayton/projects/ofx-engine → ofx-engine
```

---

## 12. Extração de branch

Nesta spec, a branch pode ser obtida por três caminhos:

1. O log já contém branch.
2. `--use-git-context` está ativo e o import está sendo rodado dentro do repo.
3. Ficar ausente e ser enriquecida posteriormente por `scan --use-git-context`.

Não tentar abrir cada `repoPath` e executar Git dentro dele nesta spec, para evitar escopo excessivo.

Essa melhoria pode entrar em spec futura.

---

## 13. Redação e proteção de dados

Criar utilitário:

```ts
export function sanitizeRawRecord(record: unknown): SafeRawMetadata;
```

Esse utilitário deve remover chaves sensíveis por nome.

### 13.1 Chaves a remover sempre

Remover chaves que contenham, case-insensitive:

```text
prompt
content
message
messages
response
completion
text
diff
patch
code
file
secret
token
api_key
apikey
password
authorization
```

Atenção:

- `token` aqui pode conflitar com `input_tokens`.
- A regra deve preservar chaves de usage conhecidas como `input_tokens`, `output_tokens`, `cache_tokens`, `total_tokens`, `reasoning_tokens`.
- Não preservar tokens de autenticação.

### 13.2 includeRaw

Por padrão, `includeRaw=false`.

Mesmo com `includeRaw=true`, nunca incluir campos sensíveis listados acima.

O objetivo de `includeRaw` é debug de metadados, não armazenamento de conteúdo.

---

## 14. Relatório de importação

Ao rodar `import`, a CLI deve mostrar um resumo:

```text
MergeCost Import Report

Source: claude-code
Files scanned: 12
Records scanned: 240
Sessions imported: 18
Sessions skipped: 4
Output: ./mergecost-sessions.json

Warnings:
- Could not infer branch for 6 sessions.
- Some records did not contain token usage and were skipped.
```

Com `--dry-run`:

```text
MergeCost Import Report

Source: claude-code
Files scanned: 12
Records scanned: 240
Sessions imported: 18
Sessions skipped: 4
Dry run: no output file written.
```

---

## 15. ImportReport

Criar tipo:

```ts
export interface ImportReport {
  generatedAt: string;
  source: AgentLogSource;
  sourcePaths: string[];
  filesScanned: number;
  recordsScanned: number;
  sessionsImported: number;
  sessionsSkipped: number;
  outputPath?: string;
  dryRun: boolean;
  warnings: string[];
  skippedReasons: Record<string, number>;
}
```

---

## 16. Saída do import

### 16.1 JSON

O arquivo gerado por padrão deve ser um array `AiSession[]`.

```json
[
  {
    "id": "claude_code_abc123",
    "provider": "claude_code",
    "model": "claude-sonnet-4.5",
    "repoPath": "/Users/clayton/projects/ofx-engine",
    "repoName": "ofx-engine",
    "branch": "feature/parser-banco-inter",
    "startedAt": "2026-05-20T10:00:00Z",
    "inputTokens": 450000,
    "outputTokens": 120000,
    "cacheTokens": 80000,
    "totalTokens": 650000,
    "estimatedCostUsd": 3.42
  }
]
```

### 16.2 CSV

Colunas:

```csv
id,provider,model,repoPath,repoName,branch,startedAt,endedAt,inputTokens,outputTokens,cacheTokens,reasoningTokens,totalTokens,estimatedCostUsd
```

---

## 17. Filtro por período

`--since 14d` deve filtrar sessões usando `startedAt`.

Se o registro bruto não tiver data confiável, pular com motivo:

```text
missing_started_at
```

---

## 18. Regras para pular registros

Pular um registro quando:

- não tiver timestamp/data;
- não tiver nenhum campo de token/custo;
- estiver fora do período `--since`;
- não puder ser parseado como JSON;
- não puder ser normalizado minimamente.

Registrar motivos em `skippedReasons`:

```text
invalid_json
missing_started_at
missing_usage
outside_since_period
unsupported_record_shape
```

---

## 19. Cálculo de totalTokens e custo

Reusar as regras da Spec 001:

- se `totalTokens` existe, usar;
- senão somar `inputTokens + outputTokens + cacheTokens + reasoningTokens`;
- se `estimatedCostUsd` existe, usar;
- senão calcular via tabela local de pricing;
- se só `totalTokens` existe, usar fallback por milhão.

O importador deve produzir sessões já enriquecidas com `totalTokens` e `estimatedCostUsd` quando possível.

---

## 20. Estrutura de pastas sugerida

Adicionar:

```text
src/
  commands/
    importCommand.ts
  importers/
    AgentLogImporter.ts
    ImporterRegistry.ts
    GenericJsonlImporter.ts
    ClaudeCodeImporter.ts
    CodexImporter.ts
    detectLogFiles.ts
    normalizeUsageRecord.ts
    sanitizeRawRecord.ts
    hashSessionId.ts
  domain/
    ImportReport.ts
    ImportOptions.ts
  renderers/
    renderImportReportText.ts
  writers/
    writeSessionsJson.ts
    writeSessionsCsv.ts
```

Testes:

```text
tests/
  importers/
    ImporterRegistry.test.ts
    GenericJsonlImporter.test.ts
    ClaudeCodeImporter.test.ts
    CodexImporter.test.ts
    normalizeUsageRecord.test.ts
    sanitizeRawRecord.test.ts
    hashSessionId.test.ts
  commands/
    importCommand.test.ts
  writers/
    writeSessionsJson.test.ts
    writeSessionsCsv.test.ts
fixtures/
  generic-jsonl/
    normalized.jsonl
    generic-events.jsonl
    invalid-lines.jsonl
  claude-code/
    sample-usage.jsonl
  codex/
    sample-usage.jsonl
```

---

## 21. Fixtures obrigatórias

### 21.1 `fixtures/generic-jsonl/normalized.jsonl`

```jsonl
{"id":"sess_001","provider":"claude_code","repoName":"ofx-engine","branch":"feature/parser","startedAt":"2026-05-20T10:00:00Z","inputTokens":1000,"outputTokens":500}
{"id":"sess_002","provider":"codex","repoName":"ofx-engine","branch":"feature/parser","startedAt":"2026-05-20T11:00:00Z","totalTokens":5000,"estimatedCostUsd":0.02}
```

### 21.2 `fixtures/generic-jsonl/generic-events.jsonl`

```jsonl
{"session_id":"abc","tool":"claude_code","model":"claude-sonnet-4.5","cwd":"/Users/clayton/projects/ofx-engine","timestamp":"2026-05-20T10:00:00Z","usage":{"input_tokens":1000,"output_tokens":500,"cache_tokens":100}}
{"session_id":"def","tool":"codex","model":"gpt-5.5-codex","cwd":"/Users/clayton/projects/ofx-engine","timestamp":"2026-05-20T12:00:00Z","usage":{"input_tokens":2000,"output_tokens":700,"reasoning_tokens":300}}
```

### 21.3 `fixtures/claude-code/sample-usage.jsonl`

Criar exemplos com variações de shape:

```jsonl
{"session_id":"claude1","model":"claude-sonnet-4.5","cwd":"/Users/clayton/projects/ofx-engine","timestamp":"2026-05-20T10:00:00Z","message":{"usage":{"input_tokens":1000,"output_tokens":500,"cache_read_input_tokens":200}}}
{"id":"claude2","model":"claude-sonnet-4.5","repo_path":"/Users/clayton/projects/ofx-engine","created_at":"2026-05-20T11:00:00Z","usage":{"input_tokens":2000,"output_tokens":700}}
```

### 21.4 `fixtures/codex/sample-usage.jsonl`

```jsonl
{"session_id":"codex1","model":"gpt-5.5-codex","cwd":"/Users/clayton/projects/ofx-engine","timestamp":"2026-05-20T12:00:00Z","usage":{"input_tokens":3000,"output_tokens":900,"reasoning_tokens":400}}
{"id":"codex2","model":"gpt-5.5-codex","repo_path":"/Users/clayton/projects/ofx-engine","started_at":"2026-05-20T13:00:00Z","input_tokens":4000,"output_tokens":1000}
```

---

## 22. Tratamento de erros

### 22.1 Source ausente

```text
Missing required option: --source <source>
```

### 22.2 Source inválida

```text
Unsupported import source: xyz. Use claude-code, codex or generic-jsonl.
```

### 22.3 Source path não encontrado

```text
Source path not found: ./logs
```

### 22.4 Nenhum log encontrado

```text
No compatible log files found for source claude-code. Try providing --source-path.
```

### 22.5 Sem sessões importáveis

```text
No importable AI sessions found. Check the source path or log format.
```

### 22.6 Formato de output inválido

```text
Invalid --format value. Use json or csv.
```

---

## 23. Warnings

### 23.1 Branch ausente

```text
Warning: could not infer branch for 6 sessions.
```

### 23.2 Repo ausente

```text
Warning: could not infer repoName for 2 sessions.
```

### 23.3 Campos sensíveis removidos

```text
Warning: raw metadata was sanitized. Sensitive fields were removed.
```

### 23.4 Importador experimental

Para Codex:

```text
Warning: codex importer is experimental. Use --source-path if auto-detection fails.
```

---

## 24. Testes obrigatórios

### ImporterRegistry

- Registra importadores.
- Retorna importador por source.
- Lista sources suportadas.
- Erra com source desconhecida.

### GenericJsonlImporter

- Importa linhas já normalizadas.
- Importa eventos genéricos com `usage`.
- Ignora linhas inválidas.
- Conta `recordsScanned`.
- Conta `sessionsImported`.
- Conta `sessionsSkipped`.
- Preenche `skippedReasons`.
- Filtra por `--since`.

### ClaudeCodeImporter

- Detecta arquivos `.jsonl` em sourcePath.
- Parseia usage em `message.usage`.
- Parseia usage em `usage`.
- Mapeia `cache_read_input_tokens` para `cacheTokens`.
- Mapeia `cwd` para `repoPath`.
- Mapeia `repo_path` para `repoPath`.
- Não inclui campos de prompt/resposta.
- Gera warning se não encontrar logs.

### CodexImporter

- Parseia fixtures sintéticas.
- Gera warning de experimental.
- Funciona com `--source-path`.
- Ignora registros sem usage.

### normalizeUsageRecord

- Extrai input tokens de múltiplos shapes.
- Extrai output tokens de múltiplos shapes.
- Extrai cache tokens de múltiplos shapes.
- Extrai reasoning tokens.
- Calcula totalTokens.
- Calcula estimatedCostUsd.
- Gera ID determinístico quando ausente.

### sanitizeRawRecord

- Remove `prompt`.
- Remove `messages`.
- Remove `response`.
- Remove `diff`.
- Remove `patch`.
- Remove `api_key`.
- Preserva `input_tokens` e `output_tokens`.
- Preserva `usage` sem campos sensíveis.

### importCommand

- Exige `--source`.
- Usa source path manual.
- Usa output default.
- Respeita `--dry-run`.
- Escreve JSON.
- Escreve CSV.
- Mostra resumo.
- Retorna erro amigável para source inválida.

### Writers

- `writeSessionsJson` escreve array JSON válido.
- `writeSessionsCsv` escreve cabeçalho e linhas.

---

## 25. Atualização do README

Adicionar seção:

## Importing real agent logs

Explicar:

- O MergeCost pode importar logs locais de agentes.
- A importação gera um arquivo normalizado `AiSession[]`.
- Esse arquivo pode ser usado depois em `scan` e `pr-cost`.
- O import roda localmente.
- Nenhum código, prompt ou resposta completa é enviado.
- `claude-code` tenta autodetectar caminhos, mas o usuário pode usar `--source-path`.
- `codex` é experimental.
- `generic-jsonl` permite integração manual.

Exemplo:

```bash
mergecost import --source claude-code --output ./sessions.json
mergecost scan --input ./sessions.json --since 14d
mergecost pr-cost --input ./sessions.json --repo owner/repo --since 14d
```

Adicionar seção de privacidade:

```text
MergeCost importers are metadata-only by default. They do not export prompts, model responses, code, diffs, patches, secrets or file contents. The generated sessions file contains usage metadata such as timestamps, providers, token counts, estimated cost, repo path/name and branch when available.
```

---

## 26. Critérios de aceite

A implementação será considerada concluída quando:

- `pnpm install` funcionar.
- `pnpm build` funcionar.
- `pnpm test` funcionar.
- `mergecost import --source generic-jsonl --source-path ./fixtures/generic-jsonl/normalized.jsonl --output ./sessions.json` gerar arquivo válido.
- `mergecost import --source generic-jsonl --source-path ./fixtures/generic-jsonl/generic-events.jsonl --output ./sessions.json` gerar arquivo válido.
- `mergecost import --source claude-code --source-path ./fixtures/claude-code --output ./sessions.json` gerar arquivo válido.
- `mergecost import --source codex --source-path ./fixtures/codex --output ./sessions.json` gerar arquivo válido com warning experimental.
- `--dry-run` mostrar resumo sem criar arquivo.
- `--format csv` gerar CSV válido.
- Logs com prompts/respostas não exportarem esses campos.
- `sessions.json` gerado funcionar como input para `mergecost scan`.
- README documentar importadores, exemplos e privacidade.

---

## 27. Prompt direto para o Codex

Use o prompt abaixo para pedir a implementação:

```text
Você é um engenheiro sênior TypeScript/Node.js. Implemente a Spec 004 do projeto MergeCost, evoluindo a CLI criada nas Specs 001, 002 e 003.

Objetivo: adicionar importadores reais/plugáveis de logs de agentes de IA para gerar arquivos normalizados de AiSession.

Requisitos principais:
- Criar comando `mergecost import`
- Criar interface `AgentLogImporter`
- Criar `ImporterRegistry`
- Implementar importadores `generic-jsonl`, `claude-code` e `codex`
- Suportar `--source`, `--source-path`, `--output`, `--format`, `--since`, `--use-git-context`, `--dry-run`, `--include-raw`
- Ler arquivos locais `.jsonl` e `.json`
- Normalizar registros para `AiSession[]`
- Calcular `totalTokens` e `estimatedCostUsd` quando possível
- Gerar output JSON ou CSV
- Mostrar relatório de importação com files scanned, records scanned, sessions imported, sessions skipped, warnings e skipped reasons
- Implementar sanitização para nunca exportar prompts, respostas, código, diffs, patches, secrets ou file contents
- Criar fixtures sintéticas para generic-jsonl, claude-code e codex
- Criar testes unitários para registry, importadores, normalização, sanitização, writers e comando import
- Atualizar README

Restrições:
- Não implementar daemon/watch mode
- Não implementar upload para dashboard SaaS
- Não fazer chamadas para APIs externas
- Não buscar dados remotos de Anthropic/OpenAI/Cursor/GitHub
- Não exportar prompts, respostas completas, código-fonte, diffs ou secrets

Critérios de aceite:
- `pnpm install`, `pnpm build` e `pnpm test` devem funcionar
- `mergecost import --source generic-jsonl --source-path ./fixtures/generic-jsonl/normalized.jsonl --output ./sessions.json` deve funcionar
- `mergecost import --source claude-code --source-path ./fixtures/claude-code --output ./sessions.json` deve funcionar
- `mergecost import --source codex --source-path ./fixtures/codex --output ./sessions.json` deve funcionar com warning experimental
- `--dry-run` não deve criar arquivo
- `--format csv` deve gerar CSV válido
- O arquivo gerado deve funcionar como input para `mergecost scan`
```

---

## 28. Próxima spec após esta

Depois da Spec 004, a próxima documentação deve ser:

**Spec 005 — Dashboard Local/Web MVP**

Objetivo:

- Criar uma interface visual simples para relatórios gerados pela CLI.
- Permitir upload/import de `ScanReport` ou `PRCostReport` JSON.
- Mostrar cards de custo total, custo por PR mergeado e unmerged AI spend.
- Mostrar tabela de PRs mais caros.
- Criar filtros por status, repo, autor e confidence.
- Manter o dashboard local-first ou frontend-only inicialmente.

Depois:

**Spec 006 — Packaging, Distribution and Developer Experience**

Objetivo:

- Publicar CLI via npm.
- Suportar `npx mergecost`.
- Criar quickstart.
- Criar `.mergecostrc`.
- Melhorar logs, erros e DX.

Depois:

**Spec 007 — MVP Pilot Readiness**

Objetivo:

- Preparar o produto para pilotos reais com 3–5 usuários/times.
- Criar landing page, demo data, onboarding, checklist de privacidade e roteiro de feedback.

