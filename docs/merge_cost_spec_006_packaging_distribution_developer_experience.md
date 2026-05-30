# MergeCost — Spec 006 — Packaging, Distribution and Developer Experience

## 1. Objetivo da atividade

Preparar o MergeCost para ser instalado, executado e testado por usuários reais de forma simples.

Nas Specs anteriores:

- Spec 001 criou a CLI local com comando `scan`.
- Spec 002 adicionou contexto Git local.
- Spec 003 adicionou custo por Pull Request no GitHub.
- Spec 004 adicionou importadores de logs reais/sintéticos.
- Spec 005 adicionou dashboard local/web.

Nesta Spec 006, o objetivo é melhorar a experiência de uso e distribuição do produto:

- executar via `npx mergecost`;
- instalar globalmente via npm;
- adicionar arquivo de configuração `.mergecostrc`;
- padronizar comandos;
- melhorar mensagens de erro;
- adicionar logs com níveis;
- criar quickstart;
- preparar publicação npm;
- adicionar versionamento e changelog;
- criar release inicial de MVP.

O foco é transformar o MergeCost de um projeto funcional em uma ferramenta testável por outros desenvolvedores.

---

## 2. Resultado esperado

Ao final desta spec, um usuário deve conseguir rodar:

```bash
npx mergecost --help
```

E ver todos os comandos disponíveis:

```text
MergeCost — AI cost per pull request

Usage:
  mergecost <command> [options]

Commands:
  import      Import AI agent logs into normalized sessions
  scan        Analyze AI cost by repo and branch
  git-info    Show local Git context
  pr-cost     Analyze AI cost by GitHub pull request
  dashboard   Start local dashboard
  init        Create a .mergecostrc config file
  doctor      Check local MergeCost setup
```

Também deve conseguir rodar:

```bash
mergecost init
mergecost doctor
mergecost import --source generic-jsonl --source-path ./fixtures/generic-jsonl/normalized.jsonl
mergecost scan --input ./mergecost-sessions.json
mergecost dashboard
```

---

## 3. Escopo incluído

Esta spec inclui:

- Preparar pacote npm executável.
- Configurar campo `bin` no `package.json`.
- Garantir shebang correto na CLI.
- Criar comando `init`.
- Criar comando `doctor`.
- Criar suporte a `.mergecostrc`.
- Criar resolução de configuração por precedência.
- Criar logging padronizado.
- Criar `--verbose` e `--quiet`.
- Criar `--version`.
- Melhorar `--help`.
- Padronizar mensagens de erro.
- Criar diretório de saída default `.mergecost/`.
- Criar quickstart no README.
- Criar `CHANGELOG.md`.
- Criar `SECURITY.md`.
- Criar `PRIVACY.md`.
- Criar scripts de build/test/release.
- Preparar publicação npm.
- Criar testes para config, init, doctor e CLI bootstrap.

---

## 4. Fora de escopo nesta spec

Não implementar ainda:

- Billing.
- SaaS multiusuário.
- Login.
- GitHub OAuth.
- Atualização automática.
- Telemetria remota.
- Coleta de analytics.
- Instaladores nativos para macOS/Windows.
- Homebrew.
- Docker image oficial.
- CI/CD público completo, se não for necessário para o MVP.

---

## 5. Princípios da implementação

### 5.1 Zero telemetry por padrão

Nesta versão, a ferramenta não deve enviar telemetria ou analytics.

### 5.2 Funcionar com npx

A experiência preferencial do primeiro uso deve ser:

```bash
npx mergecost --help
```

### 5.3 Configuração opcional

O usuário deve conseguir usar a ferramenta sem `.mergecostrc`, mas o arquivo facilita uso recorrente.

### 5.4 Erros úteis

Mensagens de erro devem dizer o que aconteceu e como corrigir.

### 5.5 Developer-first

A ferramenta deve parecer confiável para devs:

- comandos previsíveis;
- saída legível;
- logs controláveis;
- documentação clara;
- privacidade explícita.

---

## 6. Package npm

## 6.1 package.json

Configurar:

```json
{
  "name": "mergecost",
  "version": "0.1.0",
  "description": "AI cost per pull request. Local-first cost analytics for AI-assisted software development.",
  "bin": {
    "mergecost": "dist/cli.js"
  },
  "type": "module",
  "files": [
    "dist",
    "dashboard/dist",
    "README.md",
    "CHANGELOG.md",
    "PRIVACY.md",
    "SECURITY.md",
    "LICENSE"
  ],
  "engines": {
    "node": ">=20"
  }
}
```

### Observação

A implementação deve adaptar os caminhos conforme a estrutura real criada nas specs anteriores.

---

## 6.2 Shebang

O arquivo final da CLI deve começar com:

```ts
#!/usr/bin/env node
```

Garantir que o build preserve o shebang.

---

## 6.3 Scripts npm/pnpm

Adicionar scripts:

```json
{
  "scripts": {
    "dev": "tsx src/cli.ts",
    "build": "tsup src/cli.ts --format esm --dts --clean --out-dir dist",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint .",
    "format": "prettier --write .",
    "typecheck": "tsc --noEmit",
    "dashboard:dev": "vite --config dashboard/vite.config.ts",
    "dashboard:build": "vite build --config dashboard/vite.config.ts",
    "dashboard:test": "vitest --config dashboard/vitest.config.ts",
    "prepublishOnly": "pnpm build && pnpm dashboard:build && pnpm test && pnpm typecheck"
  }
}
```

Se o projeto já usa outro bundler, manter coerência.

---

## 7. Comando `init`

## 7.1 Objetivo

Criar arquivo de configuração `.mergecostrc` no diretório atual.

### Assinatura

```bash
mergecost init [--force]
```

### Comportamento

Se `.mergecostrc` não existir, criar.

Se existir e `--force` não for informado, mostrar:

```text
.mergecostrc already exists. Use --force to overwrite.
```

Se `--force` for informado, sobrescrever.

### Saída esperada

```text
Created .mergecostrc

Next steps:
1. Import sessions:
   mergecost import --source claude-code --output ./.mergecost/sessions.json

2. Analyze by branch:
   mergecost scan --input ./.mergecost/sessions.json

3. Analyze by PR:
   mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo
```

---

## 8. Arquivo `.mergecostrc`

## 8.1 Formato recomendado

Usar JSON para simplicidade:

Arquivo:

```text
.mergecostrc
```

Conteúdo default:

```json
{
  "defaultSince": "14d",
  "defaultOutputDir": ".mergecost",
  "github": {
    "repo": "",
    "tokenEnv": "GITHUB_TOKEN"
  },
  "import": {
    "source": "claude-code",
    "sourcePath": "",
    "includeRaw": false
  },
  "dashboard": {
    "port": 4317,
    "open": true
  },
  "privacy": {
    "metadataOnly": true,
    "telemetry": false
  }
}
```

---

## 8.2 Tipo de configuração

```ts
export interface MergeCostConfig {
  defaultSince: string;
  defaultOutputDir: string;
  github?: {
    repo?: string;
    tokenEnv?: string;
  };
  import?: {
    source?: AgentLogSource;
    sourcePath?: string;
    includeRaw?: boolean;
  };
  dashboard?: {
    port?: number;
    open?: boolean;
  };
  privacy?: {
    metadataOnly?: boolean;
    telemetry?: false;
  };
}
```

---

## 8.3 Resolução de configuração

Precedência, da maior para menor:

```text
1. Opções CLI explícitas
2. Variáveis de ambiente
3. .mergecostrc no diretório atual ou ancestrais
4. Defaults internos
```

Exemplo:

- `--since 7d` vence `.mergecostrc.defaultSince`.
- `GITHUB_TOKEN` é usado se token não foi passado por CLI.
- `.mergecostrc.github.repo` é usado se `--repo` não foi passado.

---

## 8.4 Busca de `.mergecostrc`

Procurar:

1. Diretório atual.
2. Diretórios ancestrais até home ou raiz do filesystem.

Função:

```ts
export async function findConfigFile(startDir: string): Promise<string | null>;
```

---

## 8.5 Validação

Usar Zod para validar config.

Se inválida:

```text
Invalid .mergecostrc: dashboard.port must be a number.
```

---

## 9. Comando `doctor`

## 9.1 Objetivo

Verificar se o ambiente local está pronto para usar o MergeCost.

### Assinatura

```bash
mergecost doctor
```

### Verificações

- Node.js >= 20.
- Git disponível.
- Está dentro de um repositório Git?
- `.mergecostrc` encontrado?
- Diretório default de output existe?
- `GITHUB_TOKEN` disponível?
- Dashboard build disponível?
- Caminhos de logs prováveis existem?

### Saída exemplo

```text
MergeCost Doctor

✓ Node.js version: 20.11.0
✓ Git available
✓ Git repository detected: ofx-engine
✓ Current branch: feature/parser-banco-inter
✓ Config file: .mergecostrc
✓ Output directory: .mergecost
✓ Dashboard build available
! GITHUB_TOKEN not found
! Claude Code logs not found in default paths

Warnings:
- Set GITHUB_TOKEN to use pr-cost without passing --github-token.
- Use --source-path if Claude Code logs are stored elsewhere.
```

### Exit code

- Exit code `0` se não houver erros críticos.
- Exit code `1` se Node incompatível, Git ausente em comandos que dependem dele, config inválida ou dashboard ausente.

Warnings não devem causar exit code 1.

---

## 10. Logging padronizado

Criar logger simples:

```ts
export type LogLevel = "silent" | "error" | "warn" | "info" | "debug";

export interface Logger {
  error(message: string): void;
  warn(message: string): void;
  info(message: string): void;
  debug(message: string): void;
}
```

### Flags globais

Adicionar flags globais:

```bash
--verbose
--quiet
```

Regras:

- default: `info`;
- `--verbose`: `debug`;
- `--quiet`: somente erros;
- se ambos forem passados, erro amigável.

Erro:

```text
Use either --verbose or --quiet, not both.
```

---

## 11. Padronização de outputs

Comandos devem usar padrões consistentes:

### Sucesso

```text
✓ Created .mergecostrc
✓ Wrote ./.mergecost/sessions.json
✓ Dashboard running at http://localhost:4317
```

### Warning

```text
! GITHUB_TOKEN not found. You can pass --github-token or set GITHUB_TOKEN.
```

### Erro

```text
Error: Input file not found: ./sessions.json
Hint: run `mergecost import --source claude-code --output ./sessions.json` first.
```

---

## 12. Diretório `.mergecost/`

Criar diretório default para artefatos locais:

```text
.mergecost/
  sessions.json
  scan-report.json
  pr-cost-report.json
```

### Regras

- Criar automaticamente quando necessário.
- Não sobrescrever arquivos sem intenção clara, exceto quando comando naturalmente gera output default.
- Adicionar sugestão de `.gitignore`.

README deve recomendar:

```text
.mergecost/
```

no `.gitignore`.

---

## 13. Defaults de output

Quando o usuário não informar `--output`:

### import

```text
.mergecost/sessions.json
```

### scan com `--format json`

```text
.mergecost/scan-report.json
```

### pr-cost com `--format json`

```text
.mergecost/pr-cost-report.json
```

Para saída em texto, manter terminal como default.

---

## 14. Help global

`mergecost --help` deve mostrar:

```text
MergeCost — AI cost per pull request

Usage:
  mergecost <command> [options]

Commands:
  init        Create a .mergecostrc config file
  doctor      Check local setup
  import      Import AI agent logs into normalized sessions
  scan        Analyze AI cost by repo and branch
  git-info    Show local Git context
  pr-cost     Analyze AI cost by GitHub pull request
  dashboard   Start local dashboard

Global options:
  --verbose   Show debug logs
  --quiet     Only show errors
  -v, --version
  -h, --help
```

---

## 15. Versionamento

Adicionar suporte a:

```bash
mergecost --version
```

Deve ler versão do package.json ou constante gerada no build.

Exemplo:

```text
0.1.0
```

---

## 16. Documentos de projeto

Criar ou atualizar:

```text
README.md
CHANGELOG.md
PRIVACY.md
SECURITY.md
LICENSE
```

### 16.1 README.md

Deve conter:

- O que é MergeCost.
- Instalação.
- Quickstart.
- Comandos.
- Exemplos.
- Como importar logs.
- Como gerar custo por PR.
- Como abrir dashboard.
- Privacidade.
- Limitações do MVP.

### 16.2 CHANGELOG.md

Formato inicial:

```markdown
# Changelog

## 0.1.0 — MVP

- CLI local
- AI session importers
- Git local context
- GitHub PR cost attribution
- Local dashboard
- Privacy-first metadata-only workflow
```

### 16.3 PRIVACY.md

Deve deixar explícito:

- CLI roda localmente.
- Não envia telemetria.
- Não envia código.
- Não envia prompts.
- Não envia respostas de modelo.
- Só chama GitHub API quando usuário usa `pr-cost`.
- Dashboard processa arquivos localmente no browser.

### 16.4 SECURITY.md

Deve conter:

- Como reportar vulnerabilidade.
- Recomendações de token GitHub read-only.
- Não commitar `.mergecost/`.
- Não usar `--include-raw` salvo para debug controlado.

---

## 17. Quickstart recomendado

README deve ter um fluxo de 5 minutos:

```bash
# 1. Create config
npx mergecost init

# 2. Check setup
npx mergecost doctor

# 3. Import local AI sessions
npx mergecost import --source claude-code --output ./.mergecost/sessions.json

# 4. Analyze by branch
npx mergecost scan --input ./.mergecost/sessions.json --since 14d

# 5. Analyze by PR
export GITHUB_TOKEN=ghp_xxx
npx mergecost pr-cost --input ./.mergecost/sessions.json --repo owner/repo --since 14d --format json --output ./.mergecost/pr-cost-report.json

# 6. Open dashboard
npx mergecost dashboard
```

---

## 18. Testes obrigatórios

### Config

- Encontra `.mergecostrc` no diretório atual.
- Encontra `.mergecostrc` em diretório ancestral.
- Retorna null quando não existe.
- Valida config válida.
- Rejeita config inválida.
- Aplica precedência CLI > env > config > defaults.

### initCommand

- Cria `.mergecostrc`.
- Não sobrescreve sem `--force`.
- Sobrescreve com `--force`.
- Mostra próximos passos.

### doctorCommand

- Detecta Node version.
- Detecta Git disponível.
- Detecta repo Git quando aplicável.
- Detecta GITHUB_TOKEN.
- Detecta dashboard build.
- Retorna warnings sem falhar.
- Falha com config inválida.

### Logger

- `--quiet` oculta info/warn.
- `--verbose` mostra debug.
- Erra com `--quiet` e `--verbose` juntos.

### CLI bootstrap

- `--help` mostra comandos.
- `--version` mostra versão.
- Comando desconhecido mostra erro amigável.

### Output defaults

- `import` usa `.mergecost/sessions.json` quando output não informado.
- Cria `.mergecost/` quando necessário.
- Recomenda `.gitignore` no README.

---

## 19. Estrutura de pastas nova/sugerida

Adicionar:

```text
src/
  commands/
    initCommand.ts
    doctorCommand.ts
  config/
    MergeCostConfig.ts
    defaultConfig.ts
    findConfigFile.ts
    loadConfig.ts
    resolveConfig.ts
    validateConfig.ts
  logging/
    Logger.ts
    createLogger.ts
  output/
    ensureOutputDir.ts
    resolveDefaultOutputPath.ts
  system/
    checkNodeVersion.ts
    checkGitAvailable.ts
    checkDashboardBuild.ts
  cli/
    globalOptions.ts
    version.ts
```

Testes:

```text
tests/
  config/
    findConfigFile.test.ts
    loadConfig.test.ts
    resolveConfig.test.ts
  commands/
    initCommand.test.ts
    doctorCommand.test.ts
  logging/
    createLogger.test.ts
  output/
    resolveDefaultOutputPath.test.ts
  cli/
    globalOptions.test.ts
    version.test.ts
```

---

## 20. Preparação npm publish

Adicionar checklist interno:

```text
- package name disponível ou ajustar nome
- README completo
- LICENSE definido
- version 0.1.0
- files inclui dist e dashboard/dist
- bin funciona localmente
- npm pack testado
- pacote instalado localmente via npm install -g ./mergecost-0.1.0.tgz
- npx testado quando publicado
```

### Comandos locais para validação

```bash
pnpm build
pnpm dashboard:build
pnpm test
npm pack
npm install -g ./mergecost-0.1.0.tgz
mergecost --help
mergecost doctor
```

---

## 21. Critérios de aceite

A implementação será considerada concluída quando:

- `pnpm install` funcionar.
- `pnpm build` funcionar.
- `pnpm dashboard:build` funcionar.
- `pnpm test` funcionar.
- `mergecost --help` mostrar todos os comandos.
- `mergecost --version` mostrar versão.
- `mergecost init` criar `.mergecostrc`.
- `mergecost init` não sobrescrever sem `--force`.
- `mergecost doctor` executar checks locais.
- `.mergecostrc` for carregado e aplicado.
- CLI options tiverem precedência sobre config.
- `.mergecost/` for criado quando necessário.
- Outputs default funcionarem.
- `--verbose` e `--quiet` funcionarem.
- README tiver quickstart completo.
- PRIVACY.md e SECURITY.md existirem.
- `npm pack` gerar pacote instalável.
- Instalação global local funcionar com `npm install -g`.

---

## 22. Prompt direto para o Codex

Use o prompt abaixo para pedir a implementação:

```text
Você é um engenheiro sênior TypeScript/Node.js com experiência em CLIs distribuídas via npm. Implemente a Spec 006 do projeto MergeCost, evoluindo a CLI criada nas Specs 001 a 005.

Objetivo: preparar o MergeCost para instalação e uso real por desenvolvedores, com packaging npm, npx, configuração, doctor, logs, defaults e documentação.

Requisitos principais:
- Configurar package npm executável com bin `mergecost`
- Garantir shebang e build da CLI
- Criar comando `mergecost init`
- Criar comando `mergecost doctor`
- Criar suporte a `.mergecostrc`
- Implementar resolução de config com precedência CLI > env > config > defaults
- Adicionar flags globais `--verbose`, `--quiet`, `--version`, `--help`
- Criar logger padronizado
- Criar diretório default `.mergecost/`
- Definir defaults de output para import, scan e pr-cost
- Melhorar help global e mensagens de erro
- Criar/atualizar README com quickstart
- Criar CHANGELOG.md, PRIVACY.md e SECURITY.md
- Preparar scripts de build, test, dashboard build e prepublishOnly
- Criar testes para config, init, doctor, logger, version e defaults

Restrições:
- Não implementar telemetria remota
- Não implementar SaaS/login/billing
- Não implementar instaladores nativos
- Não enviar dados para rede externa

Critérios de aceite:
- `pnpm install`, `pnpm build`, `pnpm dashboard:build` e `pnpm test` devem funcionar
- `mergecost --help` deve mostrar todos os comandos
- `mergecost --version` deve mostrar versão
- `mergecost init` deve criar `.mergecostrc`
- `mergecost doctor` deve executar checks locais
- `.mergecostrc` deve ser carregado e aplicado
- CLI options devem ter precedência sobre config
- `--verbose` e `--quiet` devem funcionar
- `npm pack` deve gerar pacote instalável
```

---

## 23. Próxima spec após esta

Depois da Spec 006, a próxima documentação deve ser:

**Spec 007 — MVP Pilot Readiness**

Objetivo:

- Preparar o MergeCost para validação com 3–5 usuários ou times reais.
- Criar landing page simples.
- Criar roteiro de onboarding.
- Criar demo data e demo flow.
- Criar checklist de privacidade.
- Criar formulário de feedback.
- Definir métricas do piloto.
- Definir limitações conhecidas.
- Definir critérios para decidir se vale continuar, pivotar ou matar a ideia.

---

## Atualização de implementação (maio/2026)

O comportamento de centralização por projeto foi implementado:

- `mergecost init` cria `.mergecost/` e `.mergecostrc` no projeto atual.
- Saídas padrão sem `--output`:
  - `import` -> `.mergecost/sessions.json` (ou `.mergecost/sessions.csv` com `--format csv`)
  - `scan --format json` -> `.mergecost/scan-report.json`
  - `pr-cost --format json` -> `.mergecost/pr-cost-report.json`
- Saída `text` continua no terminal por padrão.

- Estratégia de distribuição adotada para piloto:
  - sem publicação no npm público;
  - distribuição privada via `npm pack` (`mergecost-<versão>.tgz`);
  - instalação do cliente via `npm install ./mergecost-<versão>.tgz` e uso com `npx mergecost ...`.
