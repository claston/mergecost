# MergeCost — Documento Base de Produto e MVP

## 1. Ideia central

**MergeCost** é um produto para responder uma pergunta simples e cada vez mais importante em times de engenharia que usam IA:

> Quanto custou em IA cada PR do seu time?

O objetivo não é ser apenas um contador de tokens. O diferencial é conectar o custo de uso de ferramentas como Claude Code, Codex, Cursor, Copilot, Gemini CLI e outras ao resultado real de engenharia: pull requests, branches, commits, issues e merges.

A proposta inicial é:

> See the AI cost of every pull request.

Em português:

> Veja quanto custou em IA cada PR do seu time.

O produto se posiciona como **FinOps para desenvolvimento com IA** ou **AI Engineering Cost Analytics**.

---

## 2. Problema

Empresas estão liberando e incentivando o uso de IA em desenvolvimento, mas muitas ainda não conseguem responder perguntas básicas:

- Quanto o time está gastando com IA para desenvolver software?
- Quais PRs consumiram mais tokens?
- Quais branches queimaram tokens e nunca viraram merge?
- Qual ferramenta está sendo mais eficiente: Claude Code, Codex, Cursor, Copilot ou outra?
- O aumento de custo com IA está gerando entrega real?
- Quais repositórios ou times estão usando IA de forma mais cara?
- Qual é o custo médio de IA por PR mergeado?

O problema real não é apenas ver tokens. É conectar tokens e custo a resultado.

### Não é isso

```text
Gastamos 20 milhões de tokens esta semana.
```

### É isso

```text
O PR #182 custou US$ 6,42 em IA e foi mergeado.
O PR #187 custou US$ 31,88 em IA e foi fechado sem merge.
O repositório ai-normalizer gastou US$ 240 nesta semana.
O custo médio por PR mergeado foi US$ 7,12.
```

---

## 3. Tese de produto

Ferramentas como Langfuse, Helicone, Portkey, Braintrust e Datadog LLM Observability já rastreiam uso, custo e tokens em aplicações LLM em produção.

Mas elas normalmente olham para:

```text
request → prompt → model → user → feature → custo
```

O MergeCost olha para:

```text
sessão de coding agent → repo → branch → commits → PR → issue → merge → custo
```

Esse é o espaço do produto.

O mercado de “contador de tokens” tende a virar commodity. O diferencial do MergeCost é fazer **atribuição de custo por entrega de engenharia**.

---

## 4. Concorrentes e adjacentes

### 4.1 Concorrentes diretos

Concorrentes mais próximos são ferramentas que rastreiam uso de coding agents:

| Concorrente | O que faz | Limitação em relação ao MergeCost |
|---|---|---|
| OpenUsage | Dashboard local/terminal para rastrear spend, quotas, rate limits e uso em ferramentas como Cursor, Claude Code, Codex, Copilot e Gemini | Foco em “quanto usei”, não em “quanto custou cada PR/feature entregue” |
| ccusage | CLI local para analisar tokens e custo estimado em Claude Code, Codex, OpenCode, Amp, Droid, Copilot CLI, Gemini CLI e outros | Forte para dev individual/local, mas não focado em gestão por PR/time/resultado |
| Tokscale | CLI + dashboard para tracking de token usage e custos em múltiplos agentes de coding | Mais “usage dashboard” do que “accounting por entrega” |
| CodexBar | App de menu bar para macOS que mostra limites, janelas, créditos e resets de vários providers | Excelente para limites, mas não liga custo a PR, issue ou merge |
| Token Use / tokenuse.app | Tracker local de token usage, custos, quotas e insights para Claude Code, Codex, Cursor, Copilot e Gemini | Concorrente direto em tracking local; diferencial precisa ser GitHub/Jira/PR |
| SessionWatcher | Monitora consumo em tempo real, janelas, custo em dólar e notificações para ferramentas de coding | Resolve ansiedade de limite, não ROI de engenharia |
| tokcat | Monitor de uso para macOS para Claude Code, Codex, Cursor, Copilot e outros | Foco em monitoramento local |
| CodeBurn | TUI para observabilidade de custo em Claude Code, Codex e Cursor | Mais “onde foram meus tokens?” do que “qual entrega compensou?” |

### Conclusão sobre concorrentes diretos

Já existe muita gente fazendo “contador de token”. Entrar nisso puro cria risco de commodity.

O MergeCost precisa diferenciar com:

```text
Tokens + GitHub + PR + issue + time + resultado
```

### 4.2 Concorrentes adjacentes

Ferramentas adjacentes de observabilidade LLM:

| Ferramenta | Foco |
|---|---|
| Langfuse | Tracing, custos, tokens, prompts, evals e dashboards para apps LLM |
| Helicone | Observabilidade/gateway para requests LLM, custos, usuários, modelos e alertas |
| Portkey | AI Gateway, roteamento, logging por metadata, budgets e cost management |
| Braintrust | Tracing, evals, custos, token usage e qualidade para workflows LLM |
| Datadog LLM Observability | Observabilidade corporativa com token usage, custo estimado e integração com APM/cloud cost |

Essas ferramentas podem expandir para esse espaço, mas hoje o foco principal delas não é custo de IA por PR/branch/merge.

---

## 5. Posicionamento

O MergeCost deve evitar se vender como “mais um observability de LLM”.

### Posicionamento recomendado

> AI cost per pull request.

Ou:

> Stop measuring tokens. Measure cost per shipped PR.

Em português:

> Pare de medir tokens. Meça entrega.

Ou:

> Veja quanto custou em IA cada PR do seu time.

### Categoria

- AI Engineering Cost Analytics
- AI FinOps for Software Teams
- AI Cost Intelligence for Pull Requests
- Cost accounting for AI-assisted development

---

## 6. Público-alvo

### Público inicial

- Devs que usam Claude Code, Codex, Cursor, Copilot ou Gemini CLI
- Tech leads
- CTOs de startups
- Heads de engenharia
- Times pequenos que começaram a usar IA intensivamente
- Consultorias de software que precisam controlar custo por projeto

### Público mais valioso

- CTOs
- VPs de Engenharia
- FinOps
- Platform Engineering
- AI Enablement Teams
- Empresas que liberaram IA para muitos devs
- Consultorias que cobram por projeto e querem entender margem real

---

## 7. MVP recomendado

O MVP deve ser focado em uma única promessa:

> Quanto custou em IA cada PR mergeado no GitHub?

### Escopo inicial

- GitHub apenas
- Claude Code e Codex como fontes iniciais de dados
- Coleta local de metadados
- Sem envio de código
- Sem envio de prompts
- Sem envio de respostas do modelo
- Dashboard simples ou relatório CLI
- Atribuição de custo por repo, branch e PR

### Perguntas que o MVP precisa responder

```text
1. Quanto gastei de IA por repositório?
2. Quanto gastei de IA por branch/PR?
3. Quais PRs tiveram custo alto e pouco resultado?
4. Quanto foi gasto em branches que não viraram merge?
5. Qual é o custo médio por PR mergeado?
```

---

## 8. Primeira versão: CLI local

A primeira versão deve ser uma CLI, porque reduz atrito e aumenta a confiança do usuário.

### Exemplo de uso

```bash
mergecost init
mergecost scan --since 14d
mergecost github connect
mergecost report --repo ofx-engine
```

### Exemplo de output

```text
AI Cost by Pull Request — last 14 days

#184 Ajuste parser Banco Inter
Author: Clayton
Merged: yes
AI cost: $6.42
Tokens: 1,820,000
Sessions: 8
Changed files: 9
Additions/deletions: +420 / -110
Efficiency: good

#187 Refatoração OCR
Author: Clayton
Merged: no
AI cost: $31.88
Tokens: 8,900,000
Sessions: 22
Changed files: 4
Efficiency: risky
Reason: high token spend, no merged PR
```

### Por que CLI primeiro

- Mais fácil de instalar via `npx mergecost scan`
- Não exige backend complexo no início
- Evita medo de enviar código para nuvem
- Permite validar rapidamente com devs reais
- Pode gerar CSV/Markdown antes de dashboard web

---

## 9. Coleta de dados

### 9.1 Fonte 1 — Logs locais dos agentes

A primeira fonte de dados são logs locais de ferramentas como Claude Code e Codex.

O MVP deve tentar capturar metadados como:

- provider
- modelo
- timestamps
- input tokens
- output tokens
- cache tokens, se houver
- reasoning tokens, se houver
- custo estimado
- diretório/repositório
- branch, quando possível
- session id hash

### 9.2 Fonte 2 — Git local

O MergeCost pode usar comandos Git locais para identificar contexto:

```bash
git rev-parse --show-toplevel
git branch --show-current
git log --since="7 days ago" --pretty=format:"%H|%an|%ae|%ad|%s"
git diff --stat main...HEAD
```

Dados úteis:

- root do repositório
- nome do repo
- branch atual
- commits recentes
- autor
- datas dos commits
- arquivos alterados
- additions/deletions

### 9.3 Fonte 3 — GitHub API

Com GitHub token ou GitHub App, o MergeCost pode buscar:

- repositórios
- pull requests
- branch do PR
- autor
- status
- created_at
- merged_at
- closed_at
- changed files
- additions
- deletions
- review comments
- labels
- issue vinculada

No MVP, GitHub é suficiente. GitLab, Bitbucket, Jira e Linear entram depois.

---

## 10. Atribuição de custo ao PR

A parte mais importante do produto é atribuir uma sessão de IA a um PR.

### Regra v1 de attribution

Uma sessão de IA pertence a um PR se:

```text
1. aconteceu dentro da pasta do repo;
2. aconteceu enquanto a branch do PR estava ativa;
3. aconteceu entre created_at e merged_at/closed_at do PR;
4. ou aconteceu entre o primeiro commit da branch e o merge.
```

Essa regra não será perfeita, mas é boa o suficiente para validar o produto.

### Casos imperfeitos esperados

- O dev troca de branch durante a sessão
- O dev usa IA antes de abrir PR
- A mesma sessão ajuda mais de um PR
- O dev usa IA fora da pasta do repo
- Logs locais não mostram branch
- O PR é criado dias depois da sessão
- Squash/rebase altera a história dos commits

### Estratégia de MVP

Aceitar imperfeição e mostrar o nível de confiança da atribuição:

```text
Attribution confidence: high | medium | low
```

Exemplo:

- High: repo + branch + janela de tempo batem
- Medium: repo + janela de tempo batem, mas branch não confirmada
- Low: repo bate, mas PR foi inferido por proximidade temporal

---

## 11. Modelo de dados inicial

### ai_sessions

```text
ai_sessions
- id
- provider: claude_code | codex | cursor | copilot | gemini | unknown
- model
- repo_path
- repo_name
- branch
- started_at
- ended_at
- input_tokens
- output_tokens
- cache_tokens
- reasoning_tokens
- total_tokens
- estimated_cost_usd
- raw_source
- session_id_hash
- created_at
```

### pull_requests

```text
pull_requests
- id
- provider: github
- repo
- pr_number
- title
- author
- branch
- base_branch
- created_at
- merged_at
- closed_at
- additions
- deletions
- changed_files
- commits_count
- review_comments_count
- state
- labels
- url
```

### pr_costs

```text
pr_costs
- id
- pr_id
- total_tokens
- input_tokens
- output_tokens
- cache_tokens
- reasoning_tokens
- total_cost_usd
- sessions_count
- cost_per_file
- cost_per_100_lines_changed
- cost_per_commit
- attribution_confidence
- calculated_at
```

### repositories

```text
repositories
- id
- provider
- owner
- name
- full_name
- local_path
- default_branch
- created_at
```

### scans

```text
scans
- id
- started_at
- completed_at
- since
- repo_path
- status
- errors_count
- warnings_count
```

---

## 12. Dashboard v1

Depois da CLI, o dashboard pode ser simples.

### Tela inicial

```text
This week
- AI spend: US$ 182.40
- Merged PRs: 27
- Cost per merged PR: US$ 6.75
- Unmerged AI spend: US$ 41.20
- Most expensive PR: #187 Refatoração OCR
- Most efficient repo: billing-api
- Most expensive repo: ai-normalizer
```

### Tela por PR

```text
PR #187 — Refatoração OCR
Status: closed, not merged
AI Cost: US$ 31.88
Tokens: 8.9M
Sessions: 22
Tools: Claude Code 70%, Codex 30%
Files changed: 4
Commits: 3
CI failures: 5
Review cycles: 2

Insight:
High cost with no merge. Consider splitting into smaller task or resetting context.
```

### Tela por desenvolvedor/time

```text
Developer | AI Cost | Merged PRs | Cost/PR | Unmerged Spend
Clayton   | $82.20  | 12         | $6.85   | $10.20
Maria     | $61.10  | 9          | $6.78   | $4.00
João      | $110.50 | 5          | $22.10  | $48.30
```

### Cuidado de posicionamento

Essa tela pode parecer vigilância individual. A comunicação deve evitar microgerenciamento de dev.

Melhor posicionar como:

- gestão de orçamento
- eficiência de agentes
- custo por entrega
- identificação de desperdício
- apoio para decisões de tooling

Não como ranking punitivo de desenvolvedores.

---

## 13. Stack recomendada

### Opção recomendada para MVP rápido

```text
CLI: Node.js/TypeScript
Dashboard: Next.js
Banco: Postgres/Supabase ou Neon
Auth: GitHub OAuth
Deploy: Render/Fly.io/Vercel
Charts: Recharts
Pricing models: LiteLLM model prices ou tabela própria
```

### Por que TypeScript/Node para CLI

- Fácil distribuição via npm
- Instalação simples com npx
- Bom ecossistema para GitHub API
- Bom suporte para CLIs
- Menor atrito para devs testarem

### Possível comando de entrada

```bash
npx mergecost scan --since 14d
```

### Opção alinhada com backend Java

```text
CLI: Node.js/TypeScript
API: Quarkus
Banco: Postgres/Neon
Frontend: Next.js
GitHub App: OAuth App/GitHub App
```

Para o MVP, a recomendação é evitar backend complexo até validar a dor.

---

## 14. Privacidade e segurança

Esse produto mexe com código, logs e metadados de engenharia. A proposta precisa ser privacy-first.

### Regra do MVP

Não enviar:

- código
- prompt completo
- resposta completa do modelo
- diff completo
- arquivos do repositório
- segredos
- variáveis de ambiente

Enviar ou armazenar apenas metadados:

- provider
- modelo
- repo
- branch
- timestamps
- tokens
- custo estimado
- session id hash
- PR id
- status do PR
- arquivos alterados como contagem, não conteúdo
- additions/deletions

### Mensagem de confiança

> We never upload your code or prompts. Only cost metadata.

Em português:

> Nunca enviamos seu código ou prompts. Apenas metadados de custo.

---

## 15. Landing page inicial

### Headline

> AI cost per pull request.

### Subheadline

> Connect GitHub and your coding agents. See how much Claude Code, Codex, Cursor and Copilot cost per PR, repo and team — without uploading your code.

### CTA

> Run local scan

### Benefícios

- Cost per merged PR
- Unmerged AI spend
- Expensive branches
- Repo-level AI budget
- Weekly CTO report
- Privacy-first metadata only

### Versão em português

Headline:

> Custo de IA por pull request.

Subheadline:

> Conecte GitHub e seus agentes de coding. Veja quanto Claude Code, Codex, Cursor e Copilot custam por PR, repositório e time — sem enviar seu código.

CTA:

> Rodar análise local

---

## 16. Precificação inicial

### Individual

```text
Free:
- CLI local
- últimos 7 dias
- 1 repo
- sem dashboard cloud

Pro: US$ 10–15/mês
- histórico
- múltiplos repos
- export CSV
- insights
```

### Team

```text
Team: US$ 49–99/mês
- GitHub org
- múltiplos devs
- dashboard por repo/time
- weekly report
- alertas de budget
```

### Business

```text
Business: US$ 299+/mês
- SSO
- self-hosted
- GitHub Enterprise
- Slack alerts
- retenção customizada
- sem envio de prompts/código
```

### Observação

Dev individual paga pouco. O maior valor está em times e empresas.

---

## 17. Validação antes de construir demais

Antes de construir SaaS completo, validar com landing page, CLI simples e conversas.

### Perguntas de validação

```text
1. Você sabe quanto Claude Code/Codex/Cursor custa por PR?
2. Seu time tem budget de IA por repo ou só paga a conta?
3. Você já gastou tokens em branch que nunca virou merge?
4. Você gostaria de um relatório semanal de AI spend por PR?
5. Você instalaria uma CLI local que não envia código/prompt?
```

### Critério inicial de validação

```text
100 visitas qualificadas
→ 10 cadastros/waitlist
→ 3 pessoas topam rodar CLI local
→ 1 time aceita call/demo
```

---

## 18. Roadmap enxuto

### Semana 1 — CLI local

Objetivo: gerar relatório local por repo/branch.

Tarefas:

- Detectar repo git
- Detectar branch
- Ler logs Claude Code / Codex ou importar CSV do ccusage
- Calcular custo estimado
- Mostrar relatório por dia/repo/branch
- Exportar JSON/CSV/Markdown

### Semana 2 — GitHub

Objetivo: mapear custo local a PRs do GitHub.

Tarefas:

- Conectar GitHub token
- Listar PRs por repo
- Mapear branch → PR
- Calcular custo por PR
- Calcular custo por PR mergeado
- Calcular custo de PR fechado sem merge
- Exportar relatório por PR

### Semana 3 — Dashboard simples

Objetivo: criar visualização web simples.

Tarefas:

- Login GitHub
- Upload/import do relatório local
- Dashboard por PR/repo
- Ranking de PRs caros
- Unmerged AI spend
- Métricas semanais

### Semana 4 — piloto com 3–5 devs

Objetivo: validar a dor com uso real.

Tarefas:

- Coletar feedback
- Melhorar attribution
- Adicionar alertas simples
- Criar relatório semanal por e-mail/Slack
- Ajustar landing page com base nas objeções reais

---

## 19. Métricas principais do produto

### Métricas de custo

- AI spend total
- AI spend por repo
- AI spend por branch
- AI spend por PR
- AI spend por ferramenta
- AI spend por modelo
- AI spend não associado a PR
- AI spend em PR fechado sem merge

### Métricas de entrega

- PRs mergeados
- PRs fechados sem merge
- commits por PR
- arquivos alterados
- additions/deletions
- tempo até merge
- review cycles
- CI failures, em versão futura

### Métricas derivadas

- custo médio por PR mergeado
- custo por arquivo alterado
- custo por 100 linhas alteradas
- custo por commit
- custo desperdiçado em branches sem merge
- percentual de gasto com IA que virou merge

---

## 20. Insights automáticos v1

O MVP pode começar com insights simples baseados em regras:

### High unmerged spend

```text
Este PR/branch teve alto custo de IA, mas não foi mergeado.
```

### Expensive PR

```text
Este PR está acima do custo médio do repositório.
```

### Efficient PR

```text
Este PR teve baixo custo relativo e foi mergeado rapidamente.
```

### Long-running AI session

```text
Sessão longa de IA detectada. Pode indicar contexto grande demais ou tarefa mal quebrada.
```

### Model/tool comparison

```text
Claude Code representou 72% do custo deste repo nesta semana.
```

---

## 21. Riscos

### Risco 1 — virar feature nativa

Cursor, Anthropic, OpenAI, GitHub ou Google podem criar dashboards próprios de uso.

Mitigação:

- Ser cross-tool
- Ser cross-repo
- Ser cross-team
- Integrar com GitHub/Jira/Linear
- Focar em resultado de engenharia, não só uso

### Risco 2 — attribution imperfeita

Mapear sessão de IA para PR pode ser difícil.

Mitigação:

- Mostrar confidence score
- Permitir ajuste manual
- Começar com regras simples
- Melhorar com histórico

### Risco 3 — medo de privacidade

Empresas podem temer envio de código/prompt.

Mitigação:

- Local-first
- Metadata-only
- Open source parcial da CLI
- Documentação clara de privacidade
- Opção self-hosted futura

### Risco 4 — parecer ferramenta de vigilância

Desenvolvedores podem rejeitar se parecer ranking punitivo.

Mitigação:

- Posicionar como FinOps e budget
- Evitar linguagem de produtividade individual punitiva
- Focar em repo/time/processo
- Destacar desperdício de agentes e tarefas, não “dev ruim”

---

## 22. Decisão de escopo para o MVP

### Incluir no MVP

- CLI local
- Git local
- GitHub PRs
- Claude Code/Codex inicialmente
- Custo estimado
- Relatório por repo/branch/PR
- Export JSON/CSV/Markdown
- Privacy-first metadata-only

### Não incluir no MVP

- Jira
- Linear
- GitLab
- Bitbucket
- Slack
- SSO
- Dashboard multiempresa complexo
- Evals de qualidade de código
- Análise de código-fonte
- Leitura de prompts completos
- Upload de diffs
- Billing completo

---

## 23. Primeira implementação sugerida para Codex

A primeira atividade para implementação deve ser pequena e validável:

> Criar uma CLI TypeScript chamada `mergecost` que detecta o repositório Git atual, identifica a branch, permite informar/importar sessões de IA de um arquivo JSON/CSV e gera relatório local de custo por repo e branch.

### Resultado esperado da primeira atividade

Comando:

```bash
mergecost scan --input ./sample-ai-sessions.json --since 14d
```

Output:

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

Export:

```bash
mergecost scan --input ./sample-ai-sessions.json --since 14d --format json --output report.json
mergecost scan --input ./sample-ai-sessions.json --since 14d --format csv --output report.csv
mergecost scan --input ./sample-ai-sessions.json --since 14d --format markdown --output report.md
```

---

## 24. Norte do produto

O MergeCost não deve ser apenas uma ferramenta de custo.

O norte é virar a camada que responde:

> O uso de IA está realmente gerando entrega de software?

A evolução natural seria:

```text
Tokens → custo → PR → issue → feature → deploy → impacto
```

O MVP começa em:

```text
Tokens → custo → repo/branch/PR
```

Mas a visão de longo prazo é:

```text
AI Engineering ROI
```

---

## 25. Resumo final

A oportunidade é real, mas a entrada precisa ser precisa.

Não competir em:

```text
“Quanto token eu usei?”
```

Competir em:

```text
“Quanto custou entregar software com IA?”
```

A frase mais forte do produto é:

> **MergeCost mostra o custo de IA por PR, repo e time — sem enviar seu código para a nuvem.**

