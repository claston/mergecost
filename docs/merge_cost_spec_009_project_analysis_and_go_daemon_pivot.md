# MergeCost — Spec 009 — Project Analysis and Go Daemon Pivot

## 1. Objetivo da atividade

Esta spec orienta o Codex a analisar o projeto MergeCost atual em TypeScript, comparar o que já existe com as Specs 001–008, e propor/implementar uma virada incremental para a nova arquitetura baseada em daemon local em Go + SQLite.

A decisão de produto mudou:

- o foco deixou de ser uma CLI para agradar devs curiosos;
- o foco passou a ser controle de custo de IA em engenharia de forma mais transparente e recorrente;
- o produto continua sendo **MergeCost**;
- o objetivo principal é coletar dados com o mínimo de fricção para o dev;
- o dashboard precisa mostrar a estimativa mais precisa possível de uso/custo por dev, repo, projeto, modelo e período;
- a camada central futura deve consolidar dados de vários devs de uma empresa.

Esta spec não deve jogar fora o projeto atual. Ela deve orientar uma migração incremental.

---

## 2. Decisão arquitetural

### Decisão

Manter o projeto TypeScript atual como base do produto e adicionar um novo componente:

```text
daemon/mergecostd
```

O daemon será escrito em Go e terá SQLite local.

### Racional

O TypeScript atual pode continuar útil para:

- dashboard local ou central;
- schemas e contratos;
- protótipos de parsing;
- specs;
- documentação;
- API central futura, se for mais produtivo;
- referência de comportamento esperado.

O daemon Go será responsável por:

- coletar logs locais;
- parsear eventos Codex inicialmente;
- manter checkpoint;
- salvar usage ledger em SQLite;
- expor API local simples;
- enviar batch metadata-only para API central futura.

---

## 3. Por que Go nesta etapa

Go foi escolhido para o daemon porque oferece um bom equilíbrio entre simplicidade, distribuição e robustez para um coletor local.

Motivos:

- compila para binário único;
- é adequado para daemon/serviço local;
- tem suporte simples a HTTP server;
- tem bom suporte a SQLite via `database/sql` e drivers como `go-sqlite3`;
- tem concorrência simples com goroutines;
- reduz a curva de aprendizado em relação a Rust;
- facilita manutenção e velocidade de MVP.

A implementação deve usar padrões simples. O daemon não precisa ser real-time no primeiro corte. Polling periódico é aceitável e reduz complexidade.

Referência técnica: o pacote oficial `database/sql` fornece uma interface genérica para bancos SQL em Go e deve ser usado com um driver específico. O driver `mattn/go-sqlite3` implementa SQLite para essa interface. ([pkg.go.dev](https://pkg.go.dev/database/sql?utm_source=chatgpt.com)) ([pkg.go.dev](https://pkg.go.dev/github.com/mattn/go-sqlite3?utm_source=chatgpt.com))

---

## 4. O que o Codex deve fazer primeiro

Antes de implementar qualquer mudança grande, o Codex deve analisar o projeto atual.

### Entregável obrigatório da análise

Criar documento:

```text
docs/ARCHITECTURE_PIVOT_ANALYSIS.md
```

Esse documento deve conter:

1. mapa da estrutura atual do projeto;
2. comandos disponíveis hoje;
3. tecnologias usadas;
4. onde está a CLI atual;
5. onde está o dashboard atual;
6. como os dados são modelados hoje;
7. o que já atende das Specs 001–008;
8. o que está incompleto;
9. o que está desalinhado com a nova visão;
10. quais partes devem ser mantidas;
11. quais partes podem ser depreciadas;
12. proposta de estrutura de monorepo;
13. plano incremental para adicionar o daemon Go;
14. riscos de migração;
15. próximos passos recomendados.

### Importante

Nesta primeira etapa, o Codex **não deve apagar** código TypeScript existente.

---

## 5. Estrutura alvo do repositório

A estrutura final recomendada é:

```text
mergecost/
  apps/
    dashboard/                 # dashboard atual ou futuro dashboard web
    api/                       # futura API central, opcional nesta spec
  packages/
    core/                      # schemas, contratos e tipos compartilhados
    fixtures/                  # logs e dados sintéticos/reais sanitizados
  daemon/
    mergecostd/                # daemon Go
      cmd/
        mergecostd/
          main.go
      internal/
        config/
        codex/
        db/
        ledger/
        server/
        sync/
        watcher/
      migrations/
      testdata/
      go.mod
      go.sum
  docs/
    specs/
      SPEC001...
      SPEC008...
      SPEC009...
    ARCHITECTURE_PIVOT_ANALYSIS.md
  README.md
```

Se o projeto atual for mais simples, aceitar uma estrutura intermediária:

```text
mergecost/
  src/
  dashboard/
  daemon/
    mergecostd/
  docs/
  specs/
```

A decisão deve ser justificada no documento de análise.

---

## 6. Escopo da Spec 009

Esta spec inclui:

- análise do projeto atual;
- documentação da lacuna entre Specs 001–008 e implementação atual;
- criação do subprojeto Go `daemon/mergecostd`;
- criação de SQLite local;
- criação de schema inicial;
- parser inicial para logs Codex `rollout-*.jsonl`;
- importação para tabela local de usage events;
- checkpoint por arquivo;
- comando `scan-now` ou equivalente;
- API local mínima;
- dashboard local rústico ou endpoint JSON para dashboard existente consumir;
- testes Go para parser e armazenamento;
- documentação de como rodar o daemon.

---

## 7. Fora de escopo nesta spec

Não implementar ainda:

- API central cloud completa;
- sync real com servidor externo;
- autenticação empresarial;
- instalador Windows/macOS/Linux;
- serviço em background instalado no sistema operacional;
- parser completo de Claude Code;
- parser completo de Cursor;
- PR attribution;
- Git hooks;
- billing reconciliation oficial;
- ClickHouse;
- RBAC/SSO;
- dashboard corporativo completo.

Esses pontos ficam para Specs futuras.

---

## 8. Responsabilidades do daemon Go

O daemon `mergecostd` deve começar simples.

Responsabilidades iniciais:

```text
1. carregar configuração local;
2. localizar logs Codex;
3. parsear arquivos rollout-*.jsonl;
4. extrair sessão, modelo, cwd/repo e tokens;
5. salvar eventos normalizados no SQLite;
6. manter checkpoint por arquivo;
7. expor endpoints locais para consulta;
8. permitir scan manual;
9. manter logs locais simples.
```

Não precisa observar WAL em tempo real no MVP.

---

## 9. Banco SQLite local

Arquivo default:

```text
~/.mergecost/mergecost.db
```

Em modo dev/teste, permitir override por config/env.

### Tabelas iniciais

#### usage_events

```sql
CREATE TABLE usage_events (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  source_file TEXT,
  session_id TEXT NOT NULL,
  developer_id TEXT,
  provider TEXT,
  tool TEXT,
  model TEXT,
  model_source TEXT,
  model_confidence TEXT,
  usage_started_at TEXT,
  usage_ended_at TEXT,
  usage_date TEXT,
  repo_path TEXT,
  repo_name TEXT,
  project TEXT,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  cached_input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  reasoning_output_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  usage_confidence TEXT,
  imported_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
```

#### import_checkpoints

```sql
CREATE TABLE import_checkpoints (
  source TEXT NOT NULL,
  source_file TEXT NOT NULL,
  file_size_bytes INTEGER,
  file_modified_at TEXT,
  last_event_offset INTEGER,
  last_total_tokens INTEGER,
  last_seen_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (source, source_file)
);
```

#### settings

```sql
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

### Índices

```sql
CREATE INDEX idx_usage_events_usage_date ON usage_events(usage_date);
CREATE INDEX idx_usage_events_repo_name ON usage_events(repo_name);
CREATE INDEX idx_usage_events_project ON usage_events(project);
CREATE INDEX idx_usage_events_model ON usage_events(model);
CREATE INDEX idx_usage_events_developer ON usage_events(developer_id);
```

---

## 10. Configuração local do daemon

Arquivo default:

```text
~/.mergecost/config.yaml
```

Exemplo:

```yaml
developer_id: clayton
codex:
  sessions_path: C:\Users\erica\.codex\sessions
scan:
  interval_seconds: 300
server:
  host: 127.0.0.1
  port: 4137
privacy:
  metadata_only: true
```

O daemon deve aceitar flags para override:

```bash
mergecostd --config ./config.yaml
mergecostd scan-now --codex-path "C:\Users\erica\.codex\sessions"
mergecostd serve --port 4137
```

---

## 11. Parser Codex v1 em Go

O parser deve ler arquivos:

```text
rollout-*.jsonl
```

### Eventos relevantes

#### session_meta

Extrair quando existir:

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

#### event_msg/token_count

Extrair quando:

```text
payload.type == "token_count"
```

Campos importantes:

```text
payload.info.total_token_usage
payload.info.last_token_usage
payload.rate_limits.plan_type
payload.rate_limits.limit_id
```

### Regra histórica

Para cada arquivo `rollout-*.jsonl`, usar o último `total_token_usage` válido como total da sessão.

### Regra de total

```text
total_tokens = input_tokens + output_tokens
```

Não somar `cached_input_tokens` e `reasoning_output_tokens` novamente.

### Campos desejados

```text
input_tokens
cached_input_tokens
output_tokens
reasoning_output_tokens
total_tokens
model
cwd/repo_path
session_id
usage_started_at
usage_ended_at
```

---

## 12. API local mínima

O daemon deve expor um servidor HTTP local.

Go possui `net/http` na biblioteca padrão; para o MVP, pode ser suficiente usar `net/http` ou um router leve. A API deve implementar graceful shutdown ao receber sinais de término, usando o padrão de capturar sinais e encerrar o servidor com contexto, conforme práticas comuns em Go. ([victoriametrics.com](https://victoriametrics.com/blog/go-graceful-shutdown/?utm_source=chatgpt.com))

### Endpoints

#### GET /health

Resposta:

```json
{
  "status": "ok",
  "version": "0.1.0"
}
```

#### POST /scan-now

Executa scan dos logs configurados.

Resposta:

```json
{
  "filesScanned": 169,
  "sessionsImported": 168,
  "eventsInserted": 168,
  "duplicates": 0,
  "warnings": []
}
```

#### GET /reports/today

Resumo do dia.

```json
{
  "period": "today",
  "totalTokens": 3240000,
  "groups": [
    {
      "repoName": "mergecost",
      "model": "gpt-5.3-codex",
      "totalTokens": 3240000,
      "sessions": 2
    }
  ]
}
```

#### GET /reports/usage?from=YYYY-MM-DD&to=YYYY-MM-DD&groupBy=repo,model

Relatório parametrizável simples.

---

## 13. Dashboard local rústico

Nesta spec, há duas opções aceitáveis.

### Opção A — JSON endpoints apenas

O daemon expõe endpoints e o dashboard TypeScript existente será adaptado depois.

### Opção B — HTML local simples

O daemon serve uma página HTML mínima em:

```text
http://localhost:4137
```

Mostrando:

- total tokens hoje;
- top repos hoje;
- top modelos hoje;
- últimas sessões importadas;
- botão `Scan now`.

Para esta spec, a opção A é suficiente se documentada. A opção B é desejável se for simples.

---

## 14. Sync externo futuro

Nesta spec, não implementar sync real.

Mas preparar internamente tabela/fila futura:

```sql
CREATE TABLE sync_queue (
  event_id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TEXT,
  created_at TEXT NOT NULL
);
```

Ou documentar isso para Spec 010.

O objetivo futuro é:

```text
local daemon → batch metadata-only → API central → dashboard por empresa
```

---

## 15. Privacidade

O daemon deve ser metadata-only.

Não armazenar:

- prompt;
- resposta do modelo;
- código;
- diff;
- patch;
- conteúdo de arquivo;
- encrypted_content;
- base_instructions completa.

Se o log contiver esses campos, ignorar.

Campos como `base_instructions.text` devem ser ignorados. Esse conteúdo pode existir em logs Codex e não é necessário para cálculo de uso/custo.

---

## 16. Relação com o projeto TypeScript atual

O Codex deve classificar o TypeScript atual em uma das categorias:

### Manter

Código que continua útil.

Exemplos possíveis:

- dashboard;
- tipos de relatório;
- formatadores;
- fixtures;
- documentação;
- specs.

### Reaproveitar depois

Código útil, mas que não deve ser central na nova arquitetura.

Exemplos:

- CLI antiga;
- parsers experimentais;
- comandos de scan manual.

### Depreciar

Código que ficou desalinhado.

Exemplos:

- comandos que assumem JSON manual como fonte principal;
- lógica de PR attribution frágil baseada só em branch remota.

### Remover futuramente

Nada deve ser removido nesta spec sem aprovação explícita.

---

## 17. Plano incremental de implementação

### Etapa 1 — Análise

Criar `docs/ARCHITECTURE_PIVOT_ANALYSIS.md`.

### Etapa 2 — Subprojeto Go

Criar:

```text
daemon/mergecostd/go.mod
daemon/mergecostd/cmd/mergecostd/main.go
```

Com comando básico:

```bash
go run ./cmd/mergecostd --help
```

### Etapa 3 — SQLite

Criar migrations e inicialização do banco.

### Etapa 4 — Parser Codex

Criar parser para fixtures `rollout-*.jsonl`.

### Etapa 5 — Importação

Implementar `scan-now` para gravar eventos no SQLite.

### Etapa 6 — API local

Implementar `/health`, `/scan-now`, `/reports/today`.

### Etapa 7 — Testes

Criar testes unitários Go.

### Etapa 8 — Documentação

Atualizar README ou criar `daemon/mergecostd/README.md`.

---

## 18. Comandos desejados no daemon

Para MVP:

```bash
mergecostd scan-now
mergecostd serve
mergecostd status
mergecostd version
```

Ou, se usar subcommands for mais trabalhoso no começo:

```bash
mergecostd --scan-now
mergecostd --serve
mergecostd --version
```

Preferência: subcommands.

---

## 19. Testes obrigatórios

### Parser Codex

- lê JSONL válido;
- ignora linhas inválidas com warning;
- extrai session id;
- extrai model de `turn_context`;
- extrai cwd quando disponível;
- extrai último `total_token_usage`;
- não exporta prompt, response, base_instructions ou encrypted_content;
- calcula total tokens sem somar cache/reasoning duas vezes.

### SQLite Store

- cria schema;
- insere usage event;
- deduplica por id;
- consulta por período;
- agrega por repo/model.

### Checkpoint

- cria checkpoint por arquivo;
- atualiza checkpoint após scan;
- evita duplicar eventos em segundo scan.

### API local

- `/health` retorna ok;
- `/scan-now` executa scan;
- `/reports/today` retorna resumo.

---

## 20. Critérios de aceite

A spec será considerada concluída quando:

- `docs/ARCHITECTURE_PIVOT_ANALYSIS.md` existir;
- o documento mapear o projeto atual e lacunas das Specs 001–008;
- `daemon/mergecostd` existir como subprojeto Go;
- `go test ./...` funcionar dentro de `daemon/mergecostd`;
- `mergecostd scan-now` ou equivalente importar fixtures Codex;
- SQLite local for criado;
- usage events forem gravados sem prompts/respostas/código;
- importação repetida não duplicar eventos;
- `/health` funcionar;
- `/reports/today` funcionar;
- README do daemon explicar como rodar;
- nenhuma parte TypeScript existente for apagada.

---

## 21. Prompt direto para o Codex

Use este prompt para iniciar o trabalho no Codex:

```text
Analise o projeto MergeCost atual neste workspace e implemente a Spec 009 — Project Analysis and Go Daemon Pivot.

Contexto:
- O projeto já tem implementação TypeScript, lógica de CLI/parsing e dashboard.
- As Specs 001–008 continuam como histórico e base conceitual.
- A direção mudou: o produto continua sendo MergeCost, mas o foco agora é controle de custo de IA em engenharia via daemon local transparente, não uma CLI voltada para dev curioso.
- O novo componente será um daemon em Go com SQLite local.

Primeiro, não implemente nada grande. Crie `docs/ARCHITECTURE_PIVOT_ANALYSIS.md` com:
1. mapa da estrutura atual;
2. o que já existe;
3. o que atende das Specs 001–008;
4. lacunas;
5. o que manter;
6. o que depreciar futuramente;
7. proposta de estrutura para adicionar `daemon/mergecostd`;
8. plano incremental.

Depois, implemente o primeiro corte do daemon Go:
- criar `daemon/mergecostd`;
- criar Go module;
- criar schema SQLite local;
- criar parser Codex para `rollout-*.jsonl`;
- extrair model de `turn_context`;
- extrair token usage de `event_msg` com `payload.type == "token_count"`;
- usar último `total_token_usage` por arquivo no modo histórico;
- não armazenar prompt, resposta, base_instructions, encrypted_content, diff ou código;
- criar comando `scan-now`;
- criar API local com `/health`, `/scan-now`, `/reports/today`;
- criar testes Go;
- criar README do daemon.

Restrições:
- Não apagar código TypeScript existente.
- Não reescrever o dashboard nesta spec.
- Não implementar API cloud ainda.
- Não implementar Git hooks ainda.
- Não enviar dados para rede externa.

Critérios de aceite:
- `docs/ARCHITECTURE_PIVOT_ANALYSIS.md` criado.
- `daemon/mergecostd` criado.
- `go test ./...` passa dentro do daemon.
- Parser Codex funciona com fixtures.
- SQLite grava usage events.
- Segundo scan não duplica eventos.
- `/health` e `/reports/today` funcionam.
```

---

## 22. Próximas specs sugeridas

### Spec 010 — Team Collection API and Central Dashboard

Objetivo:

- API central para receber eventos metadata-only de múltiplos devs;
- Postgres;
- dashboard consolidado por empresa;
- API key por máquina/dev;
- relatórios por dev/repo/projeto/modelo/dia.

### Spec 011 — Billing Reconciliation

Objetivo:

- comparar billing oficial/manual com ledger de engenharia;
- separar coding spend de outros usos;
- relatório executivo.

### Spec 012 — Git Hooks and PR Attribution for New Work

Objetivo:

- capturar eventos git;
- melhorar attribution por commit/PR para trabalhos novos;
- manter PR como insight secundário, não como fundação do produto.

---

## 23. Resumo final

A Spec 009 é a ponte entre o protótipo TypeScript e a nova arquitetura do MergeCost.

A decisão principal:

```text
não começar do zero, mas adicionar um daemon Go isolado no mesmo repositório
```

A primeira vitória técnica esperada:

```text
logs Codex locais → SQLite local → relatório local de uso por repo/modelo/dia
```

A primeira vitória de produto esperada:

```text
o dev não precisa rodar uma CLI manualmente para a empresa começar a enxergar consumo de IA em engenharia
```

