# PRD — Visão de Ativos
### Product Requirements Document

| Campo | Informação |
|---|---|
| ID do PRD | PRD-001 |
| Produto | Visão de Ativos |
| Tipo | product |
| Versão | 2026-11-29-2 |
| Status | active |
| Autor | Mar, Guilherme |
| Data | 29/11/2026 |

---

## 0. Instruções para agentes de IA
<!-- Mantenha esta seção em todos os PRDs. Não remova. -->
- Este documento é a **fonte única da verdade** do produto. Em caso de conflito com outras instruções, sinalize o conflito; não decida sozinho.
- O campo "Tipo" indica a abrangência do PRD: **product** (base do produto, vale para todo o sistema), **feature** (funcionalidade específica) ou **mvp** (primeira entrega mínima).
- O campo "Status" indica a validade: apenas PRDs **active** devem ser implementados; **draft** e **review** ainda podem mudar; **deprecated** não deve ser usado.
- Implemente **somente** o que está em 5.1 (Dentro do escopo). Itens de 5.2 (Fora do escopo) **não** devem ser implementados nem antecipados.
- Cada requisito possui ID único (RF##, RNF##, RN##, CA##). Referencie esses IDs em código, commits, testes e respostas.
- Não invente requisitos, campos ou regras. Se algo estiver ausente ou ambíguo, registre na seção 13 (Decisões em aberto) e pergunte ao responsável.
- Seções marcadas como **(opcional)** podem estar ausentes. Ausência não é lacuna: não presuma conteúdo nem crie por conta própria o que elas conteriam.
- Quando houver glossário, os termos definidos nele têm significado exato.
- Histórias de usuário não fazem parte deste documento; elas ficam em documento próprio.
- Palavras normativas: **DEVE** = obrigatório; **DEVERIA** = recomendado; **PODE** = opcional.
- Ao concluir uma tarefa, informe quais IDs de requisitos e critérios de aceite foram atendidos.

---

## 1. Visão geral
A **Visão de Ativos** é uma página web de leitura que ajuda um investidor pessoa física a acompanhar sua carteira de FIIs e ações, permitindo ordenar e filtrar os ativos, ver indicadores, histórico de preços e de proventos, imóveis dos FIIs e fatos relevantes resumidos, e receber alertas visuais de perdas e de eventos que podem fazer um ticker desaparecer ou mudar. A página não coleta nem gera dados: ela apenas exibe o arquivo JSON que o usuário envia por upload (o JSON é produzido por um processo externo a este PRD).

## 2. Problema a resolver
- **Situação atual:** o relatório exportado da corretora/plataforma traz apenas posição, preço, rendimento e rendimento com proventos. Indicadores (P/VP, DY, vacância), proventos pagos, imóveis e fatos relevantes ficam espalhados em várias fontes.
- **Dor / consequência:** o investidor precisa consultar cada ativo manualmente e pode perder prazos de eventos como grupamento, desdobramento, incorporação, liquidação e votações em assembleia.
- **Lacuna das alternativas existentes:** as ferramentas atuais não resumem os fatos relevantes com link para a fonte, não destacam eventos que fazem o ticker desaparecer e não combinam a posição do usuário com indicadores e imóveis num único lugar.

## 3. Objetivo do produto
**Objetivo:** permitir que o usuário veja, numa única página rolável, a posição e os dados de cada ativo da carteira e seja alertado sobre perdas relevantes e eventos corporativos, para decidir com mais antecedência.

| ID | Meta mensurável | Métrica | Alvo |
|---|---|---|---|
| OBJ01 | Carregar a carteira rapidamente | Tempo entre o upload e a página renderizada (até 50 ativos) | ≤ 2 s |
| OBJ02 | Ordenar e filtrar sem espera | Tempo de resposta de ordenação ou filtro | ≤ 100 ms |
| OBJ03 | Nenhum evento obrigatório passa despercebido | Fatos das categorias obrigatórias pendentes visíveis no banner e na linha do ativo | 100% |
| OBJ04 | Dados do usuário permanecem no navegador | Requisições de rede com dados da carteira | 0 |

## 4. Público-alvo e personas
### Persona P01 — Investidor pessoa física
- **Contexto:** mantém uma carteira com FIIs (papel e tijolo) e ações, e exporta periodicamente o relatório de posição.
- **Dor principal:** acompanhar indicadores, proventos e eventos corporativos de vários ativos ao mesmo tempo.
- **Comportamento/dispositivos:** acessa pelo computador e ocasionalmente pelo celular; atualiza os dados por upload manual.
- **Expectativa:** rolar a página, ordenar por qualquer coluna, filtrar por qualquer informação e abrir detalhes só quando precisar.

## 5. Escopo
### 5.1 Dentro do escopo (MVP)
- Upload manual do JSON e persistência no localStorage (sem backend).
- Página única com rolagem e menu de âncoras, sem abas: Resumo, FIIs, Ações e Visão geral.
- Lista de ativos por seção, com colunas ordenáveis e linha expansível.
- Histórico de preços e de proventos (barras mensais empilhadas por tipo; 12, 24 e 60 meses).
- Modal de imóveis (FIIs de tijolo) e modal de fatos relevantes com resumo e links das fontes.
- Banner de eventos pendentes.
- Filtros por seção, inclusive sobre dados que só aparecem na área expandida.
- Alertas configuráveis, cada um com ativação individual.
- Visão geral com gráficos agregados.
- Tema claro e escuro, layout responsivo e formatação pt-BR.

### 5.2 Fora do escopo (nesta versão)
<!-- A IA NÃO deve implementar estes itens. -->
- Geração do JSON, pesquisa de dados e leitura do arquivo xlsx do relatório (processo externo).
- Backend, login, sincronização entre dispositivos e qualquer envio de dados para servidores.
- Leitura automática de arquivo local ou de URL fixa; carregamento de qualquer fonte que não seja upload ou localStorage.
- Exportação da tabela (CSV, PDF) e comparação entre uploads ou versões anteriores.
- Edição de posições, lançamento de compras e vendas, cálculo de imposto.
- Recomendação de compra ou venda e previsões.
- Notificações push ou por e-mail.

## 6. Requisitos funcionais

### RF01 — Upload e persistência do JSON
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O sistema DEVE carregar os dados somente por upload manual de arquivo `.json` (botão e arrastar e soltar) ou do localStorage. DEVE salvar o JSON válido em `visao-de-ativos:portfolio` e recarregá-lo ao abrir a página. NÃO DEVE ler arquivos locais, pastas do projeto ou URLs fixas.
- **Entradas:**

| Campo | Tipo | Obrigatório | Regras/Validações | Exemplo |
|---|---|---|---|---|
| arquivo | arquivo .json | Sim | extensão `.json`; JSON bem formado; passa na validação do RF02 | `portfolio.json` |

- **Comportamento / fluxo:**
  1. Ao abrir, a página procura `visao-de-ativos:portfolio` no localStorage.
  2. Se existir e for válido, renderiza a carteira.
  3. Se não existir, mostra o estado vazio com a área de upload.
  4. O usuário envia um arquivo; após validação, ele substitui os dados salvos.
  5. Botões "Substituir JSON" e "Limpar dados" ficam sempre disponíveis no cabeçalho.
- **Saídas / efeitos:** dados salvos no localStorage e página renderizada. "Limpar dados" remove `visao-de-ativos:portfolio` (e mantém `visao-de-ativos:config`) após confirmação.
- **Erros e exceções:** arquivo que não é `.json` → "Selecione um arquivo .json". JSON malformado → "Arquivo inválido: não é um JSON bem formado". Falha de gravação no localStorage → aviso de que os dados não serão mantidos após fechar a página, mas a carteira continua exibida.
- **Regras relacionadas:** RN01
- **Critérios de aceite:** CA01, CA02, CA03

### RF02 — Validação do JSON e da versão
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O sistema DEVE validar o JSON contra o JSON Schema oficial (`schemas/portfolio.schema.json`, modelo da seção 11) usando `ajv` (com `ajv-formats`). DEVE verificar que `meta`, `ativos[].ticker` e `ativos[].tipo_ativo` existem e têm o tipo correto, e DEVE tratar todos os demais campos como opcionais. Campos com tipo errado ou desconhecidos fora desse conjunto DEVEM ser ignorados (aparecem como "—"), sem quebrar a página. O sistema DEVE comparar `meta.versao` com a versão esperada pela página.
- **Entradas:** `meta.versao` (texto, formato `YYYY-MM-DD`, com sufixo opcional `-N`).
- **Comportamento / fluxo:**
  1. Valida a estrutura do arquivo.
  2. Compara `meta.versao` com a versão esperada.
  3. Se for diferente ou ausente, mostra um aviso não bloqueante e continua a carregar.
  4. Exibe a versão carregada no rodapé e no painel de configurações.
- **Saídas / efeitos:** aviso: "JSON gerado com a versão X; a página espera a versão Y. Alguns campos podem não aparecer." (ou "Versão do JSON desconhecida").
- **Erros e exceções:** campo obrigatório ausente ou com tipo errado → o arquivo é rejeitado e a mensagem informa o caminho do campo (ex.: `ativos[3].ticker`). Os dados anteriores no localStorage são mantidos.
- **Regras relacionadas:** RN01
- **Critérios de aceite:** CA04, CA05

### RF03 — Layout em página única, cabeçalho e navegação por âncoras
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O sistema DEVE exibir tudo numa página única rolável, sem abas, na ordem: cabeçalho, banner de eventos, resumo, seção FIIs, seção Ações, Visão geral. O cabeçalho DEVE ser fixo (sticky), com título "Visão de Ativos", data de geração do JSON, botões de upload e configurações e menu de âncoras (Resumo, FIIs, Ações, Visão geral) que rola suavemente até a seção e destaca a seção visível. Ícones: Lucide React. Componentes de interface: shadcn/ui (Radix UI).
- **Comportamento / fluxo:**
  1. As seções FIIs e Ações DEVEM poder ser recolhidas pelo título; o estado fica em `visao-de-ativos:config`, e o padrão é aberto.
  2. O cabeçalho das colunas da tabela DEVE permanecer visível enquanto a seção está na tela.
  3. Um botão "Voltar ao topo" aparece após a rolagem.
  4. No celular, o menu de âncoras vira um menu compacto e cada linha da tabela vira um card.
- **Saídas / efeitos:** título da aba do navegador: "Visão de Ativos".
- **Erros e exceções:** seção sem ativos → mensagem "Nenhum FII na carteira" ou "Nenhuma ação na carteira".
- **Critérios de aceite:** CA06

### RF04 — Resumo da carteira
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O sistema DEVE exibir: total investido, valor atual, rendimento e rendimento com proventos (R$ e %) e renda de proventos dos últimos 12 meses, para a carteira inteira. As seções FIIs e Ações DEVEM exibir os mesmos totais do seu próprio grupo.
- **Regras relacionadas:** RN02, RN07
- **Critérios de aceite:** CA07

### RF05 — Banner de eventos pendentes
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O sistema DEVE exibir, no topo, um banner com todos os fatos pendentes da carteira (RN06). Cada item mostra ticker, categoria, resumo curto e prazo. O banner DEVE poder ser recolhido.
- **Comportamento / fluxo:**
  1. Clicar num item rola até o ativo, expande a linha e abre o modal de fatos (RF12).
  2. Sem fatos pendentes, o banner não é exibido.
- **Regras relacionadas:** RN06, RN12
- **Critérios de aceite:** CA08

### RF06 — Seções FIIs e Ações
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O sistema DEVE separar os ativos em duas seções conforme `tipo_ativo` (`FII` ou `ACAO`). Cada seção tem título com contagem e subtotais, barra de filtros própria (RF13) e tabela de ativos (RF07). Filtros e ordenação de uma seção NÃO DEVEM afetar a outra.
- **Regras relacionadas:** RN01
- **Critérios de aceite:** CA09

### RF07 — Linha principal e ordenação
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** A linha principal DEVE exibir: ticker (com selos de alerta e, para FII, selo papel ou tijolo), P/VP, DY (12m), preço atual, preço médio, rendimento (R$ e %), rendimento com proventos (R$ e %), ícone de fatos relevantes com contagem e seta de expandir. Todas as colunas de valor DEVEM ser ordenáveis em ordem crescente e decrescente por clique no cabeçalho, com indicador visual. Ícones: Lucide React. Componentes de interface: shadcn/ui (Radix UI).
- **Comportamento / fluxo:**
  1. Primeiro clique ordena de forma crescente; segundo, decrescente; terceiro, remove a ordenação.
  2. Valores nulos ficam sempre no fim, em qualquer direção.
  3. Linhas com alerta de perda (RN03) recebem fundo avermelhado.
- **Erros e exceções:** preço médio ausente → "—" e rendimento "—".
- **Regras relacionadas:** RN02, RN03, RN09
- **Critérios de aceite:** CA10, CA11

### RF08 — Área expandida
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** Ao expandir, o sistema DEVE mostrar tudo o que não está na linha principal, em blocos:
  - **Posição:** quantidade, total investido, valor atual, variação no dia, preço médio com proventos.
  - **Indicadores comuns:** valor patrimonial por cota, segmento, liquidez média diária, patrimônio líquido ou valor de mercado, próximo provento (data-com, data de pagamento, valor).
  - **FII:** classificação (papel ou tijolo), subtipo (lajes corporativas, shoppings, logístico, híbrido, agências, etc.), vacância física e financeira, gestora, taxas, cotistas, alavancagem e link "Ver imóveis" (apenas tijolo). Para papel: indexadores, duration, inadimplência e LTV.
  - **Ação:** setor, subsetor, P/L, ROE, margem líquida, payout, dívida líquida/EBITDA, valor de mercado.
  - Gráfico de preços (RF09), gráfico de proventos (RF10) e link "Ver fatos relevantes".
- **Erros e exceções:** bloco sem dados mostra "—" ou "Sem informação"; não é ocultado silenciosamente.
- **Critérios de aceite:** CA12

### RF09 — Histórico de preços
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O sistema DEVE exibir um gráfico de linha (Recharts) com `historico_precos` e seletor de período 1M, 6M, 1A, 5A e Máx (padrão 1A), com linha de referência no preço médio do usuário.
- **Erros e exceções:** sem histórico → "Histórico de preços indisponível".
- **Critérios de aceite:** CA13

### RF10 — Histórico de proventos
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O sistema DEVE exibir um gráfico de barras empilhadas (Recharts), uma barra por mês, em que cada cor representa um tipo de provento (todos os tipos presentes no JSON, ex.: rendimento, dividendo, JCP, amortização, bonificação). O valor é **por cota ou ação** (o que o ticker pagou) e NÃO considera a quantidade do usuário.
- **Comportamento / fluxo:**
  1. Seletor 12M (padrão), 24M e 60M.
  2. Meses sem pagamento aparecem vazios.
  3. Cada tipo tem cor fixa; a legenda é gerada dinamicamente e permite ligar e desligar tipos.
  4. Tooltip: valores por tipo, total do mês, data-com e data de pagamento.
  5. Acima do gráfico: soma no período, média mensal e DY do período (RN07).
  6. Tabela opcional (recolhível) com tipo, data-com, data de pagamento, valor bruto e valor líquido, se informado.
- **Erros e exceções:** sem proventos → "Nenhum provento no período".
- **Regras relacionadas:** RN07
- **Critérios de aceite:** CA14, CA15

### RF11 — Modal de imóveis
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** Para FIIs com `classificacao = "tijolo"`, o link "Ver imóveis" DEVE abrir um modal com: vacância total do fundo (física e financeira), gráficos de donut (Recharts) por UF e por tipo de imóvel e um card por imóvel. O link NÃO DEVE aparecer para FIIs de papel.
- **Comportamento / fluxo:** cada card mostra foto (via `foto_url`, ou placeholder se ausente), nome, cidade/UF, tipo, área (m²), ocupação %, vacância % e participação na receita do ticker (RN11). Ordenação por participação, vacância ou UF.
- **Erros e exceções:** FII de tijolo sem imóveis informados → "Imóveis não informados". Imagem que falha ao carregar → placeholder.
- **Regras relacionadas:** RN11
- **Critérios de aceite:** CA16, CA17

### RF12 — Modal de fatos relevantes
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O ícone da linha principal e o link da área expandida DEVEM abrir um modal com os fatos do ativo. Cada item é um **resumo** (2 a 3 linhas), com data, badge de categoria, status, data do evento ou da votação (se houver) e **links para os documentos-fonte** (um ou mais, abrindo em nova aba). O modal NÃO DEVE exibir o documento em si.
- **Comportamento / fluxo:**
  1. Mostra os últimos 12 meses mais eventos futuros ou ainda abertos (mesmo que mais antigos).
  2. Pendentes ficam no topo e com destaque; depois, do mais recente ao mais antigo.
  3. Categorias obrigatórias: `desdobramento`, `grupamento`, `extincao_ticker` (liquidação, incorporação, fusão, aquisição, OPA, fechamento de capital, migração ou troca de ticker) e `votacao`. Têm cor e ícone próprios e NUNCA podem ser omitidas se presentes no JSON.
  4. `categoria` aceita qualquer outra string; categorias não reconhecidas usam badge neutro com o texto recebido.
- **Erros e exceções:** sem fatos → "Nenhum fato relevante nos últimos 12 meses". Fato sem `fontes` é exibido normalmente, com a indicação "Fonte não informada".
- **Regras relacionadas:** RN06, RN12
- **Critérios de aceite:** CA18, CA19

### RF13 — Filtros
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** Cada seção DEVE ter busca por ticker, chips de filtros ativos, botão "Limpar" e contador ("7 de 10"). Os filtros DEVEM atuar também sobre dados que só aparecem na área expandida. A barra de filtros PODE ser recolhida.
- **Entradas:**

| Filtro | Seção | Tipo | Regras |
|---|---|---|---|
| P/VP, DY, preço atual, rentabilidade, rentabilidade c/ proventos | ambas | faixa (mín e máx) | vazio = sem limite |
| Segmento | ambas | multiseleção | valores presentes no JSON |
| Alerta de evento (categoria) | ambas | multiseleção | categorias presentes |
| Votação aberta; lucro ou prejuízo; alerta de perda; alerta de P/VP ou DY | ambas | alternância | — |
| Papel ou tijolo; subtipo; gestora; indexador | FIIs | seleção | — |
| Vacância; liquidez | FIIs | faixa | — |
| Setor; subsetor | Ações | multiseleção | — |
| P/L, ROE, payout, valor de mercado | Ações | faixa | — |

- **Comportamento / fluxo:** filtros combinam-se com E lógico; ativos com valor nulo no campo filtrado são excluídos enquanto o filtro estiver ativo.
- **Erros e exceções:** nenhum resultado → "Nenhum ativo corresponde aos filtros" com botão "Limpar".
- **Critérios de aceite:** CA20, CA21

### RF14 — Alertas e configurações
- **Prioridade:** Must
- **Ator:** P01
- **Descrição:** O sistema DEVE oferecer um painel de Configurações no qual cada alerta pode ser ativado ou desativado individualmente e os limites podem ser editados. As configurações ficam em `visao-de-ativos:config`, separadas dos dados do JSON. Ícones: Lucide React. Componentes de interface: shadcn/ui (Radix UI).
- **Comportamento / fluxo:**

| ID | Alerta | Padrão | Destaque visual |
|---|---|---|---|
| AL01 | Perda grande, sem proventos (RN03) | ativo, limite 30% | linha avermelhada e ícone |
| AL02 | Perda grande, com proventos (RN03) | ativo, limite 30% | selo separado |
| AL03 | Evento de ticker pendente (RN06) | ativo | selo com ícone por categoria |
| AL04 | Votação em andamento | ativo | selo "Votação" com prazo |
| AL05 | P/VP abaixo do limite (RN04) | ativo, 0,90 | selo no P/VP |
| AL06 | DY acima do limite (RN04) | ativo, 12% a.a. | selo no DY |
| AL07 | Risco de deslistagem (RN05) | ativo, preço < R$ 1,00 | selo de atenção |
| AL08 | Dado desatualizado (RN10) | ativo, 7 dias | aviso no cabeçalho |

- **Saídas / efeitos:** desativar um alerta remove o seu destaque imediatamente; o filtro correspondente (RF13) deixa de retornar resultados para ele.
- **Erros e exceções:** limite inválido (vazio ou negativo) → mantém o valor anterior e mostra mensagem de validação.
- **Regras relacionadas:** RN03, RN04, RN05, RN06, RN10
- **Critérios de aceite:** CA22, CA23

### RF15 — Visão geral
- **Prioridade:** Should
- **Ator:** P01
- **Descrição:** A última seção DEVE exibir, sempre sobre a **carteira inteira** (sem aplicar os filtros das seções): alocação (gráficos de donut, Recharts) por tipo de ativo, por segmento, por tipo de FII (papel ou tijolo e subtipos) e por UF (ponderada pela participação na receita dos imóveis); projeção de renda mensal de proventos; comparação de rentabilidade com benchmarks (CDI e IFIX para FIIs, Ibovespa para ações, a partir de `benchmarks`); ranking dos maiores e menores rendimentos.
- **Erros e exceções:** sem `benchmarks` → o bloco de comparação mostra "Benchmarks não informados".
- **Regras relacionadas:** RN08
- **Critérios de aceite:** CA24

## 7. Regras de negócio

### RN01 — Origem e classificação dos dados
- **Descrição:** a página usa apenas o JSON enviado por upload ou salvo no localStorage. A seção de cada ativo é definida pelo campo `tipo_ativo`.
- **Fórmula / condição:** `tipo_ativo = "FII"` → seção FIIs; `tipo_ativo = "ACAO"` → seção Ações; outro valor → o ativo é exibido na seção Ações com selo "Tipo não reconhecido".
- **Exemplo:** `{"ticker":"KNRI11","tipo_ativo":"FII"}` → seção FIIs.
- **Requisitos relacionados:** RF01, RF02, RF06

### RN02 — Valores de posição e formatação
- **Descrição:** rendimento e rentabilidade vêm prontos do JSON (originados do relatório) e não são recalculados. A rentabilidade é uma fração decimal (−0,0276 = −2,76%). Moeda em pt-BR (R$ 1.234,56), verde para positivo e vermelho para negativo.
- **Fórmula / condição:** `% exibido = rentabilidade × 100`.
- **Exemplo:** KNRI11, `rentabilidade = −0.027577` → "−2,76%"; `rendimento_com_proventos = 3729.3` → "R$ 3.729,30".
- **Requisitos relacionados:** RF04, RF07

### RN03 — Alerta de perda grande
- **Descrição:** marca o ativo quando a rentabilidade é menor ou igual a −limite (padrão 30%). AL01 usa `rentabilidade`; AL02 usa `rentabilidade_com_proventos`. Os dois alertas são independentes.
- **Fórmula / condição:** `rentabilidade ≤ −0,30`
- **Exemplo:** AERI3, rentabilidade −0,986 (−98,6%) → AL01 e AL02 ativos. BTHF11, rentabilidade −0,1956 → sem AL01; com proventos +0,0163 → sem AL02. Rentabilidade nula → sem alerta.
- **Requisitos relacionados:** RF07, RF14

### RN04 — Alertas de P/VP e DY
- **Descrição:** AL05 marca P/VP menor que o limite; AL06 marca DY (12m) maior que o limite. Valores nulos não geram alerta.
- **Fórmula / condição:** `pvp < 0,90` e `dy_12m > 0,12`
- **Exemplo:** P/VP 0,85 → AL05 ativo. DY 0,135 → AL06 ativo.
- **Requisitos relacionados:** RF14

### RN05 — Risco de deslistagem
- **Descrição:** AL07 marca ativos com preço atual abaixo do limite (padrão R$ 1,00). É apenas um indicador de apoio; não substitui os fatos relevantes.
- **Fórmula / condição:** `preco_atual < limite`
- **Exemplo:** preço atual R$ 0,72 → AL07 ativo; R$ 1,75 → sem alerta.
- **Requisitos relacionados:** RF14

### RN06 — Evento pendente
- **Descrição:** um fato é pendente quando `status` é `proposto` ou `em_andamento`, ou quando `data_evento` ou `data_votacao` é posterior à data atual. Fatos pendentes das categorias obrigatórias geram selo na linha, entram no banner e aparecem no topo do modal.
- **Fórmula / condição:** `status ∈ {proposto, em_andamento} OU data_evento > hoje OU data_votacao > hoje`
- **Exemplo:** grupamento com `status = "proposto"` e `data_votacao = 2026-12-10` → pendente, com selo "Votação" até 10/12/2026.
- **Requisitos relacionados:** RF05, RF12, RF14

### RN07 — Períodos de proventos
- **Descrição:** a soma é o total por cota ou ação no período (por `data_pagamento`; se ausente, por `data_com`). A média mensal é a soma dividida pelo número de meses do período. O DY do período é a soma dividida pelo preço atual.
- **Fórmula / condição:** `média = soma / meses`; `DY = soma / preco_atual`
- **Exemplo (ilustrativo):** soma de R$ 12,00 em 12 meses, preço R$ 150,00 → média R$ 1,00 por mês; DY 8,0%.
- **Requisitos relacionados:** RF04, RF10

### RN08 — Projeção de renda mensal
- **Descrição:** projeção = quantidade atual × média mensal de proventos por cota dos últimos 12 meses, somada por ativo. Pagamentos futuros informados em `proximo_provento` DEVEM ser exibidos separadamente.
- **Fórmula / condição:** `renda_mensal = Σ (quantidade × soma_12m / 12)`
- **Exemplo (ilustrativo):** 100 cotas e R$ 12,00 por cota em 12 meses → R$ 100,00 por mês.
- **Requisitos relacionados:** RF15

### RN09 — Ordenação com nulos
- **Descrição:** valores nulos ou ausentes ficam no fim da lista, em ordem crescente ou decrescente.
- **Exemplo:** SNME11 sem preço médio fica no fim ao ordenar por preço médio.
- **Requisitos relacionados:** RF07

### RN10 — Dado desatualizado
- **Descrição:** o dado é desatualizado quando `hoje − meta.gerado_em` excede o limite (padrão 7 dias).
- **Exemplo:** gerado em 14/11, hoje 22/11 → 8 dias → aviso.
- **Requisitos relacionados:** RF14

### RN11 — Participação do imóvel
- **Descrição:** `participacao_receita_pct` é o percentual da receita do FII que o imóvel representa. O rótulo na tela DEVE dizer "% da receita".
- **Exemplo:** 18,5 → "18,5% da receita".
- **Requisitos relacionados:** RF11

### RN12 — Categorias de fatos
- **Descrição:** as quatro categorias obrigatórias (RF12) têm tratamento especial e nunca são omitidas; qualquer outra string é aceita e exibida como veio.
- **Exemplo:** `categoria = "emissao_cotas"` → badge neutro "emissao_cotas".
- **Requisitos relacionados:** RF05, RF12

## 8. Requisitos não funcionais

| ID | Categoria | Requisito | Como verificar |
|---|---|---|---|
| RNF01 | Desempenho | Renderizar até 50 ativos em ≤ 2 s após o upload; ordenação e filtros em ≤ 100 ms. | Medir com JSON de 50 ativos |
| RNF02 | Privacidade | Todo o processamento é no cliente; nenhuma requisição envia dados da carteira. Somente imagens (`foto_url`) e links de fontes são carregados de terceiros. | Inspecionar a aba Rede do navegador |
| RNF03 | Responsividade | Layout funcional de 360 px a 1920 px; no celular, linhas viram cards. | Teste em 360, 768 e 1280 px |
| RNF04 | Acessibilidade | Navegação por teclado, `aria-expanded` nas linhas, foco controlado nos modais, contraste mínimo AA, informação não depende só de cor. | Auditoria com Lighthouse e teste manual |
| RNF05 | Usabilidade | Tema claro e escuro; estados vazios e mensagens de erro claras. | Revisão manual |
| RNF06 | Compatibilidade | Navegadores atuais: Chrome, Firefox, Edge e Safari. | Teste manual |
| RNF07 | Manutenibilidade | Tipos do JSON declarados em TypeScript (interfaces) alinhados a `schemas/portfolio.schema.json` e validação feita via JSON Schema (`ajv`); TypeScript em modo estrito. | Revisão de código |
| RNF08 | Persistência | Chaves do localStorage com prefixo `visao-de-ativos:`. | Inspecionar o Application Storage |
| RNF09 | Compatibilidade técnica | Uso apenas da stack definida na seção 10: React, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix UI), Recharts, Lucide React e Ajv (`ajv` / `ajv-formats`). | Revisão do package.json |

## 9. Fluxos e telas

### 9.1 Fluxo principal (happy path)
1. O usuário abre a página e vê o estado vazio.
2. Clica em "Carregar JSON" e seleciona o arquivo.
3. A página valida, salva no localStorage e mostra banner, resumo e seções.
4. O usuário rola até FIIs, ordena por P/VP e filtra por "tijolo".
5. Expande um ativo para ver indicadores, gráficos de preços e proventos.
6. Abre "Ver imóveis" e depois "Fatos relevantes", e abre um documento-fonte numa nova aba.
7. Rola até Visão geral para ver alocação e projeção de renda.

### 9.2 Fluxos alternativos e de erro
- **FA01 — Retorno à página:** os dados são carregados do localStorage sem novo upload.
- **FA02 — JSON inválido:** a mensagem indica o campo com problema e os dados anteriores são mantidos.
- **FA03 — Versão diferente:** aviso não bloqueante e carregamento normal.
- **FA04 — Campos ausentes:** "—" no lugar do valor; a página não quebra.
- **FA05 — Dado desatualizado:** aviso no cabeçalho (AL08).
- **FA06 — Falha de localStorage:** a carteira é exibida, com aviso de que não será mantida.
- **FA07 — Filtros sem resultado:** mensagem e botão "Limpar".

### 9.3 Telas (opcional)

| ID | Tela / Nome no Canvas | Objetivo / Papel no Fluxo | Decisões Visuais e Elementos Principais | Requisitos |
|---|---|---|---|---|
| T01 | `01 - Tela Upload json` | Tela inicial e estado vazio | Design ultra minimalista e centralizado. Dropzone direto para arquivo `portfolio.json`, botão "Selecionar arquivo", link discreto "Baixar modelo JSON" e nota explicativa de privacidade e armazenamento 100% local. Sem distrações ou cards secundários. | RF01, RF02 |
| T02 | `02 - Tela Principal` | Visão rolável central da carteira | Tema claro com Tailwind CSS. Cabeçalho fixo (*sticky*) com identificação de versão, status do JSON e ações ("Substituir JSON", "Limpar dados", atalhos de navegação). Banner de eventos acionáveis pendentes. Resumo de consolidação patrimonial global (Total Investido, Valor Atual, Rendimentos com/sem proventos, Renda 12M). Seções de FIIs e Ações com cabeçalho limpo sem card externo envolvente ("flat canvas"), barras de filtros e tabelas com colunas ordenáveis. Seção final de Visão Geral com gráficos agregados de alocação por tipo, segmento, UF e projeção de proventos. | RF03 a RF07, RF13, RF15 |
| T03 | `02 - Tela Principal` | Detalhamento técnico sob demanda | Integrada diretamente à linha selecionada da tabela sem divisória superior de corte, garantindo continuidade e unidade visual com o ticker. Contém blocos de Posição, Fundamentos, Parâmetros e Indicadores (vacância, gestão, liquidez, etc.); gráfico de linha de histórico de preços com marcação de preço médio (PM); gráfico de barras empilhadas de proventos mensais discriminados por tipo com legenda dinâmica; links de acesso rápido aos modais de Imóveis e Fatos Relevantes. | RF08 a RF10 |
| T04 | `03 - Modal Fatos Relevantes` | Acompanhamento de comunicados e governança | Backdrop translúcido suave e nítido. Fatos pendentes com destaque no topo e ordenação cronológica. Badges temáticos para as categorias obrigatórias (`desdobramento`, `grupamento`, `extincao_ticker`, `votacao`) com indicação de prazo e links externos diretos para os documentos-fonte originais. | RF12 |
| T05 | `04 - Modal Portfolio Imóveis` | Detalhamento de portfólio físico para FIIs de tijolo | Backdrop translúcido suave. Indicadores agregados de vacância física e financeira, gráficos de pizza por UF e por tipo de imóvel, lista de cards com foto (ou placeholder), nome, cidade/UF, área m², taxas de ocupação/vacância e métrica em destaque de "% da receita". | RF11 |
| T06 | `05 - Modal Configurações` | Gerenciamento de alertas e sensibilidade | Switches individuais para ativação/desativação de alertas (AL01 a AL08) e inputs numéricos para personalização de limites (limite de perda %, corte P/VP, DY mínimo, preço de deslistagem < R$ 1,00, tolerância de dados desatualizados em dias), com persistência em `visao-de-ativos:config`. | RF14 |

## 10. Restrições e premissas
- **Restrição técnica:** aplicação somente cliente (SPA), sem backend, usando a stack técnica abaixo. Nenhuma biblioteca fora desta stack deve ser adicionada sem registro na seção 13.

**Stack técnica**

| Camada | Tecnologia | Uso no produto |
|---|---|---|
| Framework | React + TypeScript + Vite | SPA estática |
| Estilização | Tailwind CSS | Estilos e temas claro e escuro |
| Componentes | shadcn/ui (sobre Radix UI) | Modais, seletores, chaves liga/desliga, menus, acordeões |
| Gráficos | Recharts | Barras empilhadas de proventos, linhas de cotação, donuts de alocação |
| Ícones | Lucide React | Alertas, ordenação, expandir, fatos relevantes |
| Validação | Ajv (`ajv` + `ajv-formats`) | Validação do JSON enviado no upload contra `schemas/portfolio.schema.json` |
- **Restrição de negócio:** a página é de consulta; não recomenda compra ou venda.
- **Restrição legal/regulatória:** os dados da carteira não saem do navegador do usuário (privacidade/LGPD). A página exibe informações públicas de mercado com a ressalva de que não constituem recomendação de investimento.
- **Premissas:** o JSON segue o esquema da seção 11; o relatório do usuário contém, por ativo, quantidade, preço atual, preço médio, total investido, variação do dia, rentabilidade, rentabilidade com proventos, preço médio com proventos, rendimento e rendimento com proventos; ativos sem preço médio (ex.: SNME11) são possíveis.
- **Dependências externas:** nenhuma em tempo de execução, exceto imagens (`foto_url`) e links de documentos. A geração do JSON é tratada em outro documento.

## 11. Modelo de dados conceitual (opcional)
O arquivo JSON é a única entrada da página. Todos os campos são opcionais, exceto os marcados como obrigatórios. Percentuais são frações decimais (0,05 = 5%).

| Entidade | Atributo | Tipo | Obrigatório | Restrições |
|---|---|---|---|---|
| meta | projeto | texto | Não | `visao-de-ativos` |
| meta | versao | texto | Sim | `YYYY-MM-DD` com sufixo `-N` opcional |
| meta | gerado_em | data e hora ISO 8601 | Sim | — |
| meta | fonte_relatorio | texto | Não | nome do arquivo de origem |
| benchmarks | cdi, ifix, ibovespa | lista de {data, acumulado} | Não | — |
| ativo | ticker | texto | Sim | único no arquivo |
| ativo | tipo_ativo | texto | Sim | `FII` ou `ACAO` |
| ativo | nome | texto | Não | — |
| posicao | quantidade, preco_atual, preco_medio, preco_medio_com_proventos, total_investido | número | Não | vindos do relatório |
| posicao | variacao_dia, rendimento, rentabilidade, rendimento_com_proventos, rentabilidade_com_proventos | número | Não | vindos do relatório |
| indicadores | pvp, dy_12m, valor_patrimonial_cota, patrimonio_liquido, liquidez_diaria | número | Não | — |
| indicadores | segmento | texto | Não | — |
| indicadores | proximo_provento | {data_com, data_pagamento, valor} | Não | — |
| fii | classificacao | texto | Não | `papel` ou `tijolo` |
| fii | subtipo, gestora | texto | Não | — |
| fii | vacancia_fisica, vacancia_financeira, taxa_administracao, cotistas, alavancagem | número | Não | — |
| fii.papel | indexadores (lista de texto), duration, inadimplencia, ltv | misto | Não | — |
| imovel | nome, cidade, uf, tipo, foto_url, fonte_url | texto | Não | `uf` com 2 letras |
| imovel | area_m2, ocupacao, vacancia, participacao_receita_pct | número | Não | — |
| acao | setor, subsetor | texto | Não | — |
| acao | p_l, roe, margem_liquida, payout, divida_liquida_ebitda, valor_mercado | número | Não | — |
| historico_precos | data, fechamento | data, número | Não | lista ordenada por data |
| historico_proventos | tipo | texto | Sim (no item) | texto livre |
| historico_proventos | data_com, data_pagamento | data | Não | — |
| historico_proventos | valor_bruto, valor_liquido | número | Não | por cota ou ação |
| fato_relevante | data | data | Sim (no item) | — |
| fato_relevante | categoria | texto | Sim (no item) | texto livre; obrigatórias em RF12 |
| fato_relevante | status | texto | Não | `proposto`, `em_andamento`, `concluido`, etc. |
| fato_relevante | resumo | texto | Sim (no item) | 2 a 3 linhas |
| fato_relevante | data_evento, data_votacao | data | Não | — |
| fato_relevante | requer_votacao | booleano | Não | — |
| fato_relevante | fontes | lista de {titulo, url} | Não | — |

## 12. Critérios de aceite

| ID | Requisito | Dado | Quando | Então |
|---|---|---|---|---|
| CA01 | RF01 | JSON válido | o usuário envia o arquivo | a carteira é exibida e `visao-de-ativos:portfolio` é gravada |
| CA02 | RF01 | dados no localStorage | a página é aberta de novo | a carteira aparece sem novo upload |
| CA03 | RF01 | nenhum dado salvo | a página é aberta | o estado vazio é exibido e nenhum arquivo local ou URL é lido |
| CA04 | RF02 | JSON sem `ativos[0].ticker` | o usuário envia | o arquivo é rejeitado e a mensagem cita `ativos[0].ticker` |
| CA05 | RF02 | `meta.versao` diferente da esperada | o usuário envia | aviso não bloqueante e a carteira é carregada |
| CA06 | RF03 | página carregada | o usuário clica em "Ações" no menu | a página rola até a seção Ações; não existem abas |
| CA07 | RF04 | 2 ativos com rendimentos conhecidos | a página é carregada | o resumo mostra a soma correta e os subtotais por grupo |
| CA08 | RF05 | um fato `proposto` de grupamento | a página é carregada | o item aparece no banner; ao clicar, o ativo expande e o modal abre |
| CA09 | RF06 | FIIs e ações no JSON | a página é carregada | cada ativo aparece só na sua seção; filtrar FIIs não altera Ações |
| CA10 | RF07 | seção com vários ativos | o usuário clica em "P/VP" duas vezes | a lista ordena de forma crescente e depois decrescente, com nulos no fim |
| CA11 | RF07 | ativo com rentabilidade −0,986 | a página é carregada | a linha tem destaque de perda e mostra "−98,60%" |
| CA12 | RF08 | linha recolhida | o usuário clica na seta | os blocos da área expandida aparecem, com "—" onde não há dado |
| CA13 | RF09 | histórico de preços | o usuário seleciona 6M | o gráfico mostra só os últimos 6 meses com a linha do preço médio |
| CA14 | RF10 | proventos de 2 tipos no mesmo mês | o gráfico é exibido | a barra do mês tem 2 cores, e o tooltip mostra os dois valores e o total |
| CA15 | RF10 | gráfico em 12M | o usuário seleciona 60M | o gráfico mostra até 60 barras mensais, com meses vazios |
| CA16 | RF11 | FII de tijolo com imóveis | o usuário clica em "Ver imóveis" | o modal mostra vacância total, donuts e cards com "% da receita" |
| CA17 | RF11 | FII de papel | a linha é expandida | o link "Ver imóveis" não aparece |
| CA18 | RF12 | fato com 2 fontes | o modal é aberto | o resumo mostra 2 links que abrem em nova aba |
| CA19 | RF12 | fato com categoria "emissao_cotas" e outro "grupamento" | o modal é aberto | ambos aparecem; "grupamento" com cor e ícone próprios e "emissao_cotas" com badge neutro |
| CA20 | RF13 | filtro de vacância ≤ 5% | o usuário aplica o filtro | só FIIs com vacância ≤ 5% aparecem, mesmo com a vacância visível apenas na área expandida |
| CA21 | RF13 | filtros sem resultado | o usuário aplica | aparece "Nenhum ativo corresponde aos filtros" e o botão "Limpar" |
| CA22 | RF14 | AL01 ativo | o usuário o desativa | o destaque de perda some imediatamente |
| CA23 | RF14 | limite de P/VP alterado para 0,80 | o usuário salva | AL05 passa a usar 0,80 e o valor persiste após recarregar |
| CA24 | RF15 | filtro ativo na seção FIIs | o usuário rola até a Visão geral | os gráficos continuam considerando a carteira inteira |

## 13. Decisões em aberto e riscos

| ID | Pergunta / Risco | Responsável | Status | Decisão |
|---|---|---|---|---|
| Q01 | O alerta de risco de deslistagem (AL07) deve usar só o preço < R$ 1,00 ou também outras regras (ex.: queda forte em N dias)? | [a definir] | Aberta | Por ora, apenas preço < limite (RN05) |
| Q02 | Versão incompatível do JSON deve apenas avisar ou bloquear? | [a definir] | Resolvida | Apenas avisar (RF02) |
| Q03 | A Visão geral deve respeitar os filtros das seções? | [a definir] | Resolvida | Não, sempre a carteira inteira (RF15) |
| Q04 | A projeção de renda deve considerar só a média de 12 meses, ou também pagamentos futuros já anunciados? | [a definir] | Aberta | Por ora, média de 12 meses, com pagamentos anunciados exibidos à parte (RN08) |
| Q05 | Definir o autor do documento. | Mar, Guilherme | Resolvida | Mar, Guilherme |
| Q06 | A validação do JSON no upload deve usar código próprio em TS ou JSON Schema? | Mar, Guilherme | Resolvida | Usar JSON Schema (`schemas/portfolio.schema.json`) com `ajv` e `ajv-formats` (RF02, RNF07) |
| R01 | Risco: fotos de imóveis por link podem ficar indisponíveis ou ser bloqueadas. | — | Aberta | Mitigação: placeholder (RF11) |
| R02 | Risco: classificação em FIIs e ações depende do campo `tipo_ativo`; tickers ambíguos (ex.: unit "11" que não é FII) podem ser classificados errado. | — | Aberta | Mitigação: a classificação é feita pelo gerador do JSON, não pela página (RN01) |

## 14. Glossário (opcional)

| Termo | Definição |
|---|---|
| FII | Fundo de investimento imobiliário |
| Papel | FII que investe principalmente em títulos de crédito imobiliário (CRI, LCI, etc.) |
| Tijolo | FII que investe em imóveis físicos (lajes corporativas, shoppings, logística, etc.) |
| P/VP | Preço da cota dividido pelo valor patrimonial por cota |
| DY | Dividend Yield: proventos pagos no período divididos pelo preço |
| Provento | Qualquer pagamento ao investidor: rendimento, dividendo, JCP, amortização, bonificação, etc. |
| JCP | Juros sobre capital próprio |
| Rendimento | Ganho ou perda em R$ sobre o preço médio, sem proventos |
| Rendimento com proventos | Rendimento acrescido dos proventos recebidos pelo usuário (vem do relatório) |
| Desdobramento | Aumento do número de ações ou cotas, reduzindo proporcionalmente o preço |
| Grupamento | Redução do número de ações ou cotas, aumentando proporcionalmente o preço |
| Evento de extinção do ticker | Liquidação, incorporação, fusão, aquisição, OPA, fechamento de capital, migração ou troca de ticker |
| Fato relevante | Comunicado de evento que pode influenciar a decisão do investidor |
| Vacância física | Percentual da área do ativo desocupada |
| Vacância financeira | Percentual da receita potencial perdido por áreas desocupadas |
| Participação na receita | Percentual da receita do FII gerado por um imóvel |
| Data-com | Último dia em que se compra o ativo para ter direito ao provento |

## 15. Histórico de versões

| Versão | Data | Autor | Alteração |
|---|---|---|---|
| 2026-11-22 | 22/11/2026 | [a definir] | Criação do documento no template padrão, com página única rolável (sem abas), upload manual como única fonte, proventos em barras empilhadas por tipo, fatos com links de fonte, alertas configuráveis e Visão geral |
| 2026-11-22-2 | 22/11/2026 | Mar, Guilherme | Inclusão da stack técnica (React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Recharts, Lucide React), sem Zod; validação do JSON por código próprio; gráficos de alocação em donut |
| 2026-11-29 | 29/11/2026 | Mar, Guilherme | Atualização da Seção 9.3 com a especificação visual final e mapeamento das telas aprovadas conforme nomenclatura do Canvas (`01 - Tela Upload json`, `02 - Tela Principal` com áreas expandidas integradas, `03 - Modal Fatos Relevantes`, `04 - Modal Portfolio Imóveis` e `05 - Modal Configurações`) |
| 2026-11-29-2 | 29/11/2026 | Mar, Guilherme | Adoção de JSON Schema (`schemas/portfolio.schema.json`) com `ajv` e `ajv-formats` para validação do upload (RF02, RNF07, RNF09, Seção 10 e Q06) |
