# Descobertas sobre uso local do Codex e estimativa de custo

Data da análise: 2026-05-28

Este documento resume as descobertas feitas a partir dos logs locais do Codex nesta máquina, localizados em:

```text
C:\Users\erica\.codex\sessions\
```

O objetivo é servir de base para uma próxima especificação do MergeCost, especialmente para melhorar o importador de Codex, a inferência de modelo e o cálculo de custo por repo, branch, commit, ciclo de git ou pull request.

## Conclusão principal

Os logs locais do Codex são uma fonte útil para estimar consumo de tokens e atribuir esse consumo a trabalho de engenharia.

Eles não devem ser tratados como fonte oficial de billing, mas são bons o suficiente para um MVP local-first que calcula custo estimado por entrega.

O ponto mais animador é que o modelo usado aparece nos logs. O importador atual do MergeCost ainda não aproveita isso corretamente, mas os arquivos analisados continham modelos como:

- `gpt-5.3-codex`
- `gpt-5.5`
- `gpt-5.4-mini`

## Formato relevante dos logs

Os arquivos analisados seguem o formato `rollout-*.jsonl`.

Campos e eventos importantes:

- `session_meta`
  - identifica sessao
  - contem timestamp inicial
  - pode conter `cwd`

- `turn_context`
  - contem o `model`
  - pode conter `cwd`

- `event_msg` com `payload.type == "token_count"`
  - contem a telemetria de tokens
  - contem `payload.info.total_token_usage`
  - pode conter `payload.info.last_token_usage`

O uso mais seguro para agregacao por sessao e pegar o ultimo `total_token_usage` de cada arquivo `rollout-*.jsonl`.

Para coleta incremental por hook de git, nao se deve somar `total_token_usage` repetidamente, porque ele e acumulado. O ideal e usar:

- delta entre o ultimo `total_token_usage` visto e o novo total; ou
- `last_token_usage` dos eventos novos; mais checkpoint por arquivo/evento.

## Resultado observado nesta maquina

Resumo de todos os logs:

```text
Arquivos rollout:        169
Sessoes com token_count: 168
Sessoes sem token_count: 1
Eventos token_count:     21.723
Periodo:                 2026-02-18 a 2026-05-28
Parse errors:            0

Total tokens:            1.818.731.946
Input tokens:            1.812.466.781
Cached input tokens:     1.738.161.536
Output tokens:           6.265.165
Reasoning output tokens: 1.860.682
```

Por modelo:

```text
gpt-5.3-codex   153 sessoes   1.684.985.987 tokens
gpt-5.5          11 sessoes      85.840.164 tokens
gpt-5.4-mini      4 sessoes      47.905.795 tokens
```

Por repositorio:

```text
gettdone              120 sessoes   1.402.304.676 tokens
system-context         27 sessoes     346.289.325 tokens
mergecost               2 sessoes      47.531.150+ tokens
SellGuard               4 sessoes      15.602.890 tokens
micro-cardservice      15 sessoes       7.338.812 tokens
```

Observacao: o total do `mergecost` mudou levemente entre leituras porque a sessao atual continuou recebendo eventos. Na leitura final usada para custo, o total foi:

```text
mergecost
Sessoes:                 2
Total tokens:            48.477.347
Input tokens:            48.349.305
Cached input tokens:     47.449.216
Output tokens:           128.042
Reasoning output tokens: 19.958
```

## Estimativa para o projeto MergeCost

Na leitura final, o consumo estimado do repositorio `mergecost` foi:

```text
Tokens totais:              48.477.347
Creditos Codex estimados:   328,45
Equivalente economico:      ~US$ 13,14
```

Por sessao:

```text
gpt-5.3-codex
46.598.827 tokens
269,72 creditos
~US$ 10,79 equivalente

gpt-5.5
1.878.520 tokens
58,73 creditos
~US$ 2,35 equivalente
```

## Cuidado importante: cache e reasoning

Nos logs observados:

```text
total_tokens = input_tokens + output_tokens
```

Ou seja:

- `cached_input_tokens` parece ser um subconjunto de `input_tokens`
- `reasoning_output_tokens` parece ser um subconjunto de `output_tokens`

Portanto, o calculo de total nao deve ser:

```text
input + output + cache + reasoning
```

Isso superconta tokens.

Para custo, a formula recomendada e:

```text
uncached_input = input_tokens - cached_input_tokens

custo =
  uncached_input * preco_input
  + cached_input_tokens * preco_cache
  + output_tokens * preco_output
```

`reasoning_output_tokens` deve ser preservado como metadado analitico, mas nao deve ser somado novamente ao custo se ja estiver incluido em `output_tokens`.

## Diferenca entre custo real e custo equivalente

Esta e a parte mais importante para o produto.

Se o usuario usa Codex pelo ChatGPT Plus de US$20/mes, o consumo de Codex pode estar incluido no plano ate o limite da franquia. Nesse caso:

```text
Cash cost real extra: US$ 0
```

desde que o usuario nao tenha comprado creditos adicionais nem ativado auto top-up.

Mesmo assim, e util calcular o equivalente economico do uso:

```text
Usage equivalent cost: ~US$ 13,14 para o MergeCost
```

Tambem existe uma terceira visao possivel: rateio do plano mensal. Em maio, o `mergecost` representou aproximadamente 4,01% dos creditos Codex observados nos logs do mes. Se ratearmos os US$20 do ChatGPT Plus proporcionalmente:

```text
Plan allocation cost: ~US$ 0,80
```

Essas tres visoes respondem perguntas diferentes:

```text
1. Cash cost real
   Quanto dinheiro extra saiu do cartao?
   Exemplo: US$ 0 se ficou dentro do Plus.

2. Usage equivalent cost
   Quanto esse uso valeria pela rate card de creditos?
   Exemplo: ~US$ 13,14.

3. Plan allocation cost
   Quanto do plano mensal pode ser atribuido proporcionalmente a este repo?
   Exemplo: ~US$ 0,80 em maio.
```

Para o MVP, a recomendacao e exibir explicitamente que o custo e estimado:

```text
MergeCost
48,5M tokens
328 credits estimated
$13.14 usage equivalent
$0 additional billed, if covered by plan
```

## Implicacao de produto

Mesmo que a assinatura seja fixa, o dado continua valioso.

O usuario quer saber:

- quanto de IA foi consumido para construir uma feature;
- qual repo, branch ou PR queimou mais tokens;
- se um trabalho grande usou modelo caro sem necessidade;
- se uma branch consumiu IA mas nao virou entrega;
- como comparar custo de Codex, Claude Code, Cursor, Copilot e outros agentes.

O ponto forte do MergeCost nao e apenas "quanto paguei no cartao". E ligar consumo de IA ao resultado de engenharia.

Uma frase boa para posicionamento:

```text
Cash billing tells you what OpenAI charged. MergeCost tells you where the engineering spend went.
```

Em portugues:

```text
O billing mostra quanto voce pagou. O MergeCost mostra onde o custo de engenharia com IA foi parar.
```

## Mudancas recomendadas no importador Codex

O importador atual deve ser ajustado para:

1. Ler `turn_context.payload.model` e preencher `AiSession.model`.
2. Ler `session_meta.payload.cwd` e/ou `turn_context.payload.cwd`.
3. Usar o ultimo `payload.info.total_token_usage` por arquivo para gerar uma sessao.
4. Preservar:
   - `input_tokens`
   - `cached_input_tokens`
   - `output_tokens`
   - `reasoning_output_tokens`
5. Nao somar cache/reasoning duas vezes.
6. Marcar o importador como estimado/experimental, porque os logs locais nao sao uma API publica estavel.
7. Para modo incremental por hooks, manter checkpoint por arquivo/evento.
8. Evitar exportar prompts, respostas, diffs ou conteudo dos arquivos; o importador deve gerar apenas metadados.

## Mudancas recomendadas no modelo interno

O modelo `AiSession` deveria diferenciar:

```text
inputTokens
cachedInputTokens
outputTokens
reasoningOutputTokens
totalTokens
estimatedCredits
usageEquivalentUsd
planAllocationUsd
additionalBilledUsd
costConfidence
costBasis
```

Sugestao de `costBasis`:

```text
token_rate_card
subscription_allocation
actual_billing
manual
unknown
```

Sugestao de `costConfidence`:

```text
high       logs contem modelo e token_count
medium     logs contem tokens mas modelo foi inferido
low        total ou custo foi aproximado
official   veio de fonte oficial de billing/usage
```

## Fontes oficiais consultadas

OpenAI Codex rate card:

```text
https://help.openai.com/articles/20001106-codex-rate-card
```

Essa pagina informa que Codex usa rate card baseada em tokens/creditos para Plus, Pro, Business e Enterprise/Edu/Gov/Health, com precos por 1M tokens de input, cached input e output.

OpenAI flexible credits para ChatGPT Plus/Pro:

```text
https://help.openai.com/en/articles/12642688-using-credits-for-flexible-usage-in-chatgpt-pluspro
```

Essa pagina informa que o uso incluido do plano e consumido primeiro. Creditos pagos entram depois, quando o usuario ultrapassa limites do plano ou compra creditos adicionais.

## Resumo para proxima spec

O MergeCost deve tratar logs locais do Codex como fonte de telemetria estimada, nao billing oficial. A implementacao deve extrair modelo de `turn_context`, tokens de `event_msg/token_count`, calcular custo por rate card sem dobrar cache/reasoning, e exibir separadamente:

- tokens consumidos;
- creditos estimados;
- custo equivalente em USD;
- custo real adicional, quando conhecido;
- rateio do plano mensal, quando o usuario informar o valor da assinatura.

Essa separacao torna o produto honesto e util: o usuario entende tanto o valor economico consumido quanto o dinheiro efetivamente cobrado.
