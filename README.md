# Visão de Ativos

Aplicação web para acompanhar uma carteira pessoal de fundos imobiliários (FIIs) e ações. A página apresenta posições, indicadores, proventos, histórico de preços, imóveis e fatos relevantes a partir de um arquivo JSON fornecido pelo usuário.

## Como funciona

1. A carteira é preparada fora da aplicação e importada manualmente por um arquivo `.json`.
2. O arquivo é validado com o schema em [`schemas/portfolio.schema.json`](schemas/portfolio.schema.json). Cada ativo deve informar ao menos `ticker` e `tipo_ativo`, além de `meta` e `ativos` no nível principal.
3. A aplicação exibe os dados em uma página com resumo, seções de FIIs e ações e visão geral. Há filtros e ordenação, detalhes expansíveis, gráficos e alertas configuráveis.
4. A carteira e as preferências ficam no `localStorage` do navegador. A aplicação não tem backend e não envia os dados da carteira a um servidor. Limpar os dados do navegador remove a carteira salva.

O JSON é produzido por um processo externo; a aplicação não lê relatórios de corretora nem busca dados de mercado. Para instruções de preparação do arquivo, consulte [`docs/prompts/gerar-json-carteira.md`](docs/prompts/gerar-json-carteira.md).

## Como executar

### Requisitos

- Node.js 24 ou compatível com as dependências do projeto e npm.
- Alternativamente, Docker e GNU Make.

### Desenvolvimento com Node.js

Na raiz do projeto, instale as dependências e inicie o servidor de desenvolvimento:

```bash
npm ci
npm run dev
```

Abra o endereço mostrado no terminal (normalmente `http://localhost:5173`). Para acessar o servidor por outros dispositivos na rede local:

```bash
npm run dev -- --host
```

### Desenvolvimento com Docker

O `Makefile` usa a imagem `node:24-alpine`. Com Docker e Make instalados, execute:

```bash
make dev
```

O servidor fica disponível em `http://localhost:5173`.

### Build de produção e pré-visualização

```bash
npm run build
npm run preview
```

O build gera os arquivos estáticos em `dist/`; o comando de pré-visualização serve esse build localmente, normalmente em `http://localhost:4173`. Com Docker e Make, use `make build` e `make preview`.

## Comandos úteis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite. |
| `npm run build` | Verifica os projetos TypeScript e gera o build de produção. |
| `npm run preview` | Pré-visualiza localmente o build de produção. |
| `npm run lint` | Executa o ESLint. |

