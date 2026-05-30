# MergeCost — Spec 002 — Git Local Context

## 1. Objetivo da atividade

Evoluir a CLI `mergecost` para usar o contexto Git local.

Na Spec 001, a CLI já consegue ler sessões de IA normalizadas em JSON/CSV, calcular custo, agrupar por `repoName + branch` e gerar relatórios.

Nesta Spec 002, a CLI deve ser capaz de:

- detectar automaticamente se está dentro de um repositório Git;
- identificar o caminho raiz do repositório;
- identificar o nome do repositório;
- identificar a branch atual;
- identificar a branch base provável;
- coletar commits recentes;
- coletar estatísticas de alterações da branch atual;
- enriquecer sessões de IA que estejam sem `repoName`, `repoPath` ou `branch`;
- gerar relatório local combinando custo de IA + contexto Git.

O objetivo é preparar a base para a próxima etapa: associar custo de IA a Pull Requests no GitHub.

---

## 2. Resultado esperado

Ao final da implementação, o usuário deve conseguir rodar dentro de um repositório Git:

```bash
mergecost scan --input ./sample-ai-sessions.json --since 14d --use-git-context
```

E a CLI deve enriquecer sessões sem repo/branch usando o contexto atual.

Também deve ser possível rodar:

```bash
mergecost git-info
```

E receber uma saída como:

```text
Git Context

Repo name: ofx-engine
Repo root: /Users/clayton/projects/ofx-engine
Current branch: feature/parser-banco-inter
Base branch: main
Recent commits: 4
Changed files: 9
Additions: 420
Deletions: 110
```

---

## 3. Escopo incluído

Esta spec inclui:

- Criar serviço para executar comandos Git locais.
- Criar comando `git-info`.
- Detectar se o diretório atual está dentro de um repo Git.
- Detectar raiz do repo com `git rev-parse --show-toplevel`.
- Detectar branch atual com `git branch --show-current`.
- Detectar branch base provável.
- Detectar nome do repo local.
- Coletar commits recentes.
- Coletar estatísticas da branch contra a branch base.
- Adicionar opção `--use-git-context` ao comando `scan`.
- Enriquecer sessões sem `repoName`, `repoPath` ou `branch`.
- Adicionar informações de Git ao relatório.
- Criar testes unitários com mock do executor de comandos Git.
- Atualizar README.

---

## 4. Fora de escopo nesta spec

Não implementar ainda:

- GitHub API.
- Associação real com Pull Request.
- Autenticação com GitHub.
- Busca remota de PRs.
- Integração com GitLab/Bitbucket.
- Jira/Linear.
- Leitura real de logs do Claude Code/Codex.
- Dashboard web.
- Banco de dados.
- Envio de dados para nuvem.

---

## 5. Princípios da implementação

### 5.1 Local-first

Todos os comandos Git devem rodar localmente. Nenhuma chamada externa deve ser feita.

### 5.2 Não bloquear o MVP

Se não for possível detectar alguma informação Git, a CLI deve continuar funcionando quando possível e emitir warning amigável.

### 5.3 Explícito antes de mágico

O usuário deve poder desativar o uso de contexto Git simplesmente não passando `--use-git-context`.

### 5.4 Preparar para PR attribution

Os dados coletados nesta spec devem ser suficientes para facilitar a Spec 003, que fará associação branch → Pull Request.

---

## 6. Novos comandos

## 6.1 Comando `git-info`

### Assinatura

```bash
mergecost git-info [--base <branch>] [--since <period>] [--format <format>]
```

### Opções

| Opção | Obrigatória | Default | Descrição |
|---|---:|---|---|
| `--base` | Não | auto | Branch base para calcular diff. Exemplos: `main`, `master`, `develop` |
| `--since` | Não | `14d` | Período para commits recentes |
| `--format` | Não | `text` | `text` ou `json` |

### Exemplos

```bash
mergecost git-info
mergecost git-info --base main
mergecost git-info --since 30d
mergecost git-info --format json
```

### Saída em texto

```text
Git Context

Repo name: ofx-engine
Repo root: /Users/clayton/projects/ofx-engine
Current branch: feature/parser-banco-inter
Base branch: main
Recent commits: 4
Changed files: 9
Additions: 420
Deletions: 110
```

### Saída JSON

```json
{
  "repoName": "ofx-engine",
  "repoRoot": "/Users/clayton/projects/ofx-engine",
  "currentBranch": "feature/parser-banco-inter",
  "baseBranch": "main",
  "recentCommitsCount": 4,
  "changedFiles": 9,
  "additions": 420,
  "deletions": 110,
  "commits": [
    {
      "hash": "abc123",
      "authorName": "Clayton Gomes",
      "authorEmail": "clayton@example.com",
      "date": "2026-05-21T14:10:00Z",
      "message": "Add Banco Inter parser"
    }
  ]
}
```

---

## 7. Alteração no comando `scan`

Adicionar a opção:

```bash
--use-git-context
```

### Exemplo

```bash
mergecost scan --input ./sessions.json --since 14d --use-git-context
```

Quando essa opção for usada, a CLI deve:

1. tentar detectar contexto Git no diretório atual;
2. enriquecer sessões que estejam sem `repoName`, `repoPath` ou `branch`;
3. incluir um bloco de contexto Git no relatório final;
4. emitir warning se não estiver dentro de um repositório Git.

### Comportamento esperado

Se uma sessão já possui `repoName`, `repoPath` e `branch`, não sobrescrever esses campos.

Se uma sessão não possui `repoName`, preencher com o repo detectado.

Se uma sessão não possui `repoPath`, preencher com o repo root detectado.

Se uma sessão não possui `branch`, preencher com a branch atual detectada.

---

## 8. Serviços e tipos novos

## 8.1 GitCommandRunner

Criar uma abstração para executar comandos Git.

```ts
export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface GitCommandRunner {
  run(args: string[], cwd?: string): Promise<CommandResult>;
}
```

Implementação real:

```ts
export class ChildProcessGitCommandRunner implements GitCommandRunner {
  run(args: string[], cwd?: string): Promise<CommandResult>;
}
```

Essa abstração facilita testes com mock.

---

## 8.2 GitContext

```ts
export interface GitContext {
  isGitRepository: boolean;
  repoRoot?: string;
  repoName?: string;
  currentBranch?: string;
  baseBranch?: string;
  recentCommitsCount?: number;
  changedFiles?: number;
  additions?: number;
  deletions?: number;
  commits?: GitCommit[];
  warnings: string[];
}
```

---

## 8.3 GitCommit

```ts
export interface GitCommit {
  hash: string;
  authorName: string;
  authorEmail: string;
  date: string;
  message: string;
}
```

---

## 8.4 GitDiffStats

```ts
export interface GitDiffStats {
  changedFiles: number;
  additions: number;
  deletions: number;
}
```

---

## 9. Comandos Git recomendados

## 9.1 Verificar se está em repositório Git

```bash
git rev-parse --is-inside-work-tree
```

Saída esperada:

```text
true
```

Se falhar, não está em repo Git.

---

## 9.2 Detectar raiz do repo

```bash
git rev-parse --show-toplevel
```

Exemplo:

```text
/Users/clayton/projects/ofx-engine
```

---

## 9.3 Detectar branch atual

```bash
git branch --show-current
```

Exemplo:

```text
feature/parser-banco-inter
```

Se retornar vazio, pode estar em detached HEAD.

Warning sugerido:

```text
Could not detect current branch. Repository may be in detached HEAD state.
```

---

## 9.4 Detectar branches locais

```bash
git branch --format=%(refname:short)
```

Usar para inferir branch base provável.

### Ordem de preferência para base branch

1. Valor informado em `--base`.
2. `main`, se existir localmente.
3. `master`, se existir localmente.
4. `develop`, se existir localmente.
5. Branch remota upstream, se possível.
6. Nenhuma base detectada.

Warning sugerido se não encontrar:

```text
Could not detect base branch. Diff stats will not be available.
```

---

## 9.5 Coletar commits recentes

```bash
git log --since="14 days ago" --pretty=format:"%H%x1f%an%x1f%ae%x1f%aI%x1f%s"
```

Usar separador ASCII unit separator `\x1f` para evitar problemas com espaços.

Cada linha deve ser parseada para:

```text
hash, authorName, authorEmail, date, message
```

---

## 9.6 Coletar diff stats

Se a branch base foi detectada:

```bash
git diff --numstat <baseBranch>...HEAD
```

Exemplo de saída:

```text
120	30	src/parser.ts
80	10	src/normalizer.ts
-	-	assets/image.png
```

Regras:

- Cada linha representa um arquivo alterado.
- Primeira coluna: additions.
- Segunda coluna: deletions.
- Terceira coluna: caminho do arquivo.
- Para valores `-`, tratar como zero, comum em binários.

Resultado:

```text
changedFiles = número de linhas
additions = soma primeira coluna numérica
 deletions = soma segunda coluna numérica
```

---

## 10. Enriquecimento de sessões

Criar função:

```ts
export function enrichSessionsWithGitContext(
  sessions: AiSession[],
  gitContext: GitContext
): AiSession[];
```

### Regras

Se `gitContext.isGitRepository` for `false`, retornar sessões sem alteração.

Para cada sessão:

- Se `repoName` estiver vazio ou ausente, preencher com `gitContext.repoName`.
- Se `repoPath` estiver vazio ou ausente, preencher com `gitContext.repoRoot`.
- Se `branch` estiver vazio ou ausente, preencher com `gitContext.currentBranch`.

Não sobrescrever campos já preenchidos.

### Importante

Na Spec 001, `repoName` e `branch` eram obrigatórios. Nesta Spec 002, para permitir enriquecimento, o parsing deve aceitar temporariamente sessões sem esses campos **somente quando** `--use-git-context` estiver ativo.

Fluxo recomendado:

1. Parse bruto do arquivo.
2. Se `--use-git-context`, buscar GitContext.
3. Enriquecer sessões.
4. Validar schema final com campos obrigatórios.

Se, depois do enriquecimento, ainda faltar `repoName` ou `branch`, mostrar erro amigável.

Erro sugerido:

```text
Invalid AI session at index 2: branch is required and could not be inferred from Git context.
```

---

## 11. Atualização do relatório ScanReport

Adicionar campo opcional:

```ts
export interface ScanReport {
  generatedAt: string;
  since: string;
  totalSessions: number;
  totalTokens: number;
  totalEstimatedCostUsd: number;
  gitContext?: GitContextSummary;
  groups: BranchCostSummary[];
}
```

Criar tipo:

```ts
export interface GitContextSummary {
  repoName?: string;
  repoRoot?: string;
  currentBranch?: string;
  baseBranch?: string;
  recentCommitsCount?: number;
  changedFiles?: number;
  additions?: number;
  deletions?: number;
  warnings: string[];
}
```

Não incluir lista completa de commits no `ScanReport` por padrão, para manter o relatório simples. O comando `git-info --format json` pode incluir commits.

---

## 12. Atualização da saída em texto do scan

Quando `--use-git-context` for usado e GitContext existir:

```text
MergeCost Report — last 14 days

Git Context
Repo name: ofx-engine
Repo root: /Users/clayton/projects/ofx-engine
Current branch: feature/parser-banco-inter
Base branch: main
Recent commits: 4
Changed files: 9
Additions: 420
Deletions: 110

Total AI spend: US$ 38.30
Total tokens: 10,720,000
Total sessions: 10

Repo: ofx-engine
Branch: refactor/ocr-pipeline
AI spend: US$ 31.88
Tokens: 8,900,000
Sessions: 1
Providers: claude_code=1
```

Se houver warnings:

```text
Warnings:
- Could not detect base branch. Diff stats will not be available.
```

---

## 13. Atualização da saída Markdown

Adicionar bloco opcional:

```markdown
## Git Context

- Repo name: ofx-engine
- Repo root: /Users/clayton/projects/ofx-engine
- Current branch: feature/parser-banco-inter
- Base branch: main
- Recent commits: 4
- Changed files: 9
- Additions: 420
- Deletions: 110
```

---

## 14. Atualização da saída JSON

Adicionar `gitContext` ao JSON quando disponível.

```json
{
  "generatedAt": "2026-05-27T23:00:00.000Z",
  "since": "14d",
  "totalSessions": 3,
  "totalTokens": 10720000,
  "totalEstimatedCostUsd": 38.3,
  "gitContext": {
    "repoName": "ofx-engine",
    "repoRoot": "/Users/clayton/projects/ofx-engine",
    "currentBranch": "feature/parser-banco-inter",
    "baseBranch": "main",
    "recentCommitsCount": 4,
    "changedFiles": 9,
    "additions": 420,
    "deletions": 110,
    "warnings": []
  },
  "groups": []
}
```

---

## 15. Atualização da saída CSV

A saída CSV de `scan` pode continuar apenas com os grupos por repo/branch.

Não é necessário incluir contexto Git no CSV nesta spec.

---

## 16. Tratamento de erros e warnings

### 16.1 Fora de um repositório Git

Para `mergecost git-info`:

```text
Not inside a Git repository.
```

Exit code diferente de zero.

Para `mergecost scan --use-git-context`:

```text
Warning: Not inside a Git repository. Sessions will not be enriched with Git context.
```

A CLI deve continuar se as sessões já tiverem `repoName` e `branch`.

---

### 16.2 Git não instalado

```text
Git command not found. Please install Git or run without --use-git-context.
```

---

### 16.3 Branch atual não detectada

```text
Warning: Could not detect current branch. Repository may be in detached HEAD state.
```

---

### 16.4 Branch base não detectada

```text
Warning: Could not detect base branch. Diff stats will not be available.
```

---

### 16.5 Falha ao coletar commits

```text
Warning: Could not collect recent commits.
```

---

### 16.6 Falha ao coletar diff stats

```text
Warning: Could not collect diff stats for base branch main.
```

---

## 17. Testes obrigatórios

Criar testes para:

### GitContextService

- Detecta quando está dentro de repo Git.
- Retorna `isGitRepository=false` quando comando falha.
- Detecta repo root.
- Detecta repo name a partir do repo root.
- Detecta branch atual.
- Detecta base branch por preferência: `main`, `master`, `develop`.
- Usa `--base` quando informado.
- Coleta commits recentes.
- Parseia commits usando separador `\x1f`.
- Coleta diff stats.
- Trata arquivos binários com `-` como zero.
- Retorna warnings quando branch base não existe.

### enrichSessionsWithGitContext

- Preenche `repoName` ausente.
- Preenche `repoPath` ausente.
- Preenche `branch` ausente.
- Não sobrescreve campos já preenchidos.
- Não altera sessões se não estiver em repo Git.

### scanCommand com `--use-git-context`

- Enriquece sessões antes da validação final.
- Inclui gitContext no relatório JSON.
- Mostra bloco Git Context em texto.
- Continua funcionando se GitContext não estiver disponível e sessões já forem válidas.
- Erra de forma amigável se sessão continuar sem branch/repoName.

### git-info command

- Renderiza texto esperado.
- Renderiza JSON válido.
- Retorna erro quando não está em repo Git.

---

## 18. Estrutura de pastas nova/sugerida

Adicionar ou ajustar:

```text
src/
  commands/
    gitInfoCommand.ts
    scanCommand.ts
  git/
    GitCommandRunner.ts
    ChildProcessGitCommandRunner.ts
    GitContextService.ts
    parseGitLog.ts
    parseGitDiffNumstat.ts
    detectBaseBranch.ts
  services/
    enrichSessionsWithGitContext.ts
  renderers/
    renderGitInfoText.ts
    renderGitInfoJson.ts
  domain/
    GitContext.ts
    GitCommit.ts
```

Testes:

```text
tests/
  git/
    GitContextService.test.ts
    parseGitLog.test.ts
    parseGitDiffNumstat.test.ts
    detectBaseBranch.test.ts
  enrichSessionsWithGitContext.test.ts
  gitInfoCommand.test.ts
```

---

## 19. README — atualizar documentação

Adicionar seção:

## Git local context

Explicar:

- `mergecost git-info` mostra contexto Git local.
- `mergecost scan --use-git-context` usa repo/branch atual para enriquecer sessões.
- Nenhum dado é enviado para nuvem.
- A detecção de base branch é heurística.
- Diff stats dependem de branch base local existir.

Exemplo:

```bash
mergecost git-info
mergecost scan --input ./sessions.json --use-git-context
```

---

## 20. Critérios de aceite

A implementação será considerada concluída quando:

- `pnpm install` funcionar.
- `pnpm build` funcionar.
- `pnpm test` funcionar.
- `mergecost git-info` funcionar dentro de um repo Git.
- `mergecost git-info --format json` gerar JSON válido.
- `mergecost git-info` retornar erro amigável fora de repo Git.
- `mergecost scan --input ./samples/sample-ai-sessions.json --use-git-context` funcionar.
- Sessões sem `repoName`, `repoPath` ou `branch` forem enriquecidas quando possível.
- Campos já preenchidos não forem sobrescritos.
- Relatório em texto mostrar bloco Git Context quando `--use-git-context` for usado.
- JSON incluir `gitContext` quando disponível.
- Warnings forem mostrados sem quebrar o fluxo quando apropriado.
- Nenhum dado for enviado para rede externa.

---

## 21. Prompt direto para o Codex

Use o prompt abaixo para pedir a implementação:

```text
Você é um engenheiro sênior TypeScript/Node.js. Implemente a Spec 002 do projeto MergeCost, evoluindo a CLI criada na Spec 001.

Objetivo: adicionar contexto Git local à CLI.

Requisitos principais:
- Criar comando `mergecost git-info`
- Detectar se o diretório atual está dentro de um repositório Git
- Detectar repo root, repo name, branch atual e branch base provável
- Coletar commits recentes via `git log`
- Coletar diff stats via `git diff --numstat <base>...HEAD`
- Adicionar opção `--use-git-context` ao comando `scan`
- Enriquecer sessões sem `repoName`, `repoPath` ou `branch` usando contexto Git
- Não sobrescrever campos já preenchidos
- Incluir `gitContext` no relatório JSON e bloco Git Context no relatório texto/markdown
- Tratar erros e warnings de forma amigável
- Criar testes unitários usando mock do executor de comandos Git
- Atualizar README

Restrições:
- Não implementar GitHub API ainda
- Não implementar associação com Pull Request ainda
- Não implementar dashboard web
- Não enviar nenhum dado para rede externa

Critérios de aceite:
- `pnpm install`, `pnpm build` e `pnpm test` devem funcionar
- `mergecost git-info` deve funcionar dentro de um repo Git
- `mergecost git-info --format json` deve gerar JSON válido
- `mergecost scan --input ./samples/sample-ai-sessions.json --use-git-context` deve funcionar
- Sessões incompletas devem ser enriquecidas quando possível
- Warnings devem ser amigáveis
```

---

## 22. Próxima spec após esta

Depois da Spec 002, a próxima documentação deve ser:

**Spec 003 — GitHub PR Attribution**

Objetivo:

- Conectar com GitHub usando token local.
- Buscar Pull Requests do repositório.
- Mapear branch local para PR.
- Calcular custo de IA por PR.
- Identificar PR mergeado, aberto e fechado sem merge.
- Calcular custo médio por PR mergeado.
- Exibir `unmerged AI spend`.

Essa será a primeira versão realmente alinhada ao posicionamento central:

> Quanto custou em IA cada PR do seu time?

