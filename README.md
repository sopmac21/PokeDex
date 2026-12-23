# Pokedex Pocket Explorer

![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TanStack](https://img.shields.io/badge/TanStack-Router%20%26%20Query-FF4154)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/license-private-lightgrey)

Uma Pokédex web responsiva com visual inspirado no dispositivo clássico da franquia Pokémon. O projeto combina uma interface de produto com dados reais da [PokeAPI](https://pokeapi.co/), cache, estados de rede, filtros, favoritos e navegação entre registros.

## Visão geral

O Pokedex Pocket Explorer permite explorar o catálogo oficial de Pokémon em uma interface pensada para desktop e dispositivos móveis. No desktop, a coleção e os detalhes aparecem lado a lado; no mobile, a experiência alterna entre lista e painel de detalhes sem rolagem horizontal.

### Funcionalidades

- Busca por nome ou número
- Filtro por tipo de Pokémon
- Ordenação por número ou nome
- Paginação com grupos de 20 registros
- Detalhes completos ao selecionar um Pokémon
- Imagens oficiais fornecidas pela PokeAPI
- Altura, peso, habilidades, descrição e estatísticas base
- Navegação para o registro anterior e próximo
- Filtro dedicado para favoritos
- Persistência dos favoritos no `localStorage`
- Estados de carregamento, erro, resultado vazio e ausência de seleção
- Cache de respostas com TanStack Query
- Layout responsivo e navegação acessível por teclado

## Tecnologias utilizadas

### Frontend

- **React 19** — construção da interface baseada em componentes
- **TypeScript** — tipagem estática e segurança no contrato dos dados
- **Vite 8** — desenvolvimento rápido e build de produção
- **TanStack Router** — gerenciamento de rotas e parâmetros de busca
- **TanStack Query** — cache, carregamento, revalidação e estados de rede
- **Tailwind CSS 4** — estilização responsiva e sistema visual utilitário
- **Radix UI** — componentes acessíveis de interface
- **Lucide React** — biblioteca de ícones
- **Prettier** e **ESLint** — padronização e qualidade do código

### Dados e testes

- **PokeAPI** — fonte oficial dos dados e imagens
- **Vitest** — testes unitários
- **Testing Library** — utilitários de testes de interface
- **jsdom** — ambiente DOM nos testes

### Plataforma

- **TanStack Start / Nitro** — aplicação full stack baseada em Vite
- **Bun** — gerenciamento de dependências e execução dos scripts
- **Lovable** — scaffold inicial e integração de desenvolvimento

## Integração com a PokeAPI

O cliente da API está isolado em `src/lib/pokeapi.ts` e utiliza a URL base:

```text
https://pokeapi.co/api/v2/
```

A aplicação separa cada etapa da consulta para reduzir o volume de requisições:

1. Consulta o índice de espécies para busca e ordenação.
2. Consulta o endpoint de tipo somente quando um filtro é aplicado.
3. Busca em paralelo os dados resumidos dos 20 Pokémon da página atual.
4. Carrega detalhes e descrição somente para o Pokémon selecionado.
5. Mantém respostas em cache com TanStack Query.

Não são necessárias variáveis de ambiente ou chaves de API.

## Estrutura do projeto

```text
src/
├── components/
│   ├── pokedex/             # Lista, detalhes, sprites e badges
│   └── ui/                  # Componentes base da interface
├── data/
│   └── pokemon.ts           # Tipos e fixtures usados nos testes
├── lib/
│   ├── pokeapi.ts           # Cliente e normalização da PokeAPI
│   ├── pokedex.ts           # Busca, filtros, ordenação e navegação
│   └── utils.ts
├── routes/
│   ├── __root.tsx           # Shell da aplicação
│   └── index.tsx            # Tela principal da Pokédex
├── test/                    # Testes Vitest e configuração de ambiente
└── styles.css               # Tokens visuais e fontes locais
```

## Executando localmente

### Pré-requisitos

- Node.js 22 ou superior
- Bun 1.5 ou superior

### Com Bun

```bash
bun install
bun run dev
```

A aplicação estará disponível em `http://localhost:8080` ou em outra porta indicada pelo Vite.

### Com npm

```bash
npm install
npm run dev
```

## Scripts disponíveis

| Comando              | Descrição                            |
| -------------------- | ------------------------------------ |
| `bun run dev`        | Inicia o servidor de desenvolvimento |
| `bun run build`      | Gera o build de produção             |
| `bun run preview`    | Serve o build gerado pelo Vite       |
| `bun run test`       | Executa todos os testes com Vitest   |
| `bun run test:watch` | Executa os testes em modo observador |
| `bun run lint`       | Executa ESLint e Prettier            |
| `bun run format`     | Formata os arquivos do projeto       |

## Testes

A suíte cobre:

- Busca por nome e número
- Filtros por tipo
- Ordenação por nome e número
- Favoritos
- Navegação entre registros
- Normalização dos dados da PokeAPI
- Conversão de medidas, habilidades e estatísticas
- Estados de erro HTTP

Execute:

```bash
bun run test
```

## Acessibilidade e responsividade

- Controle de foco visível
- Rótulos associados aos campos
- Navegação por teclado na lista
- Botões com estados e nomes acessíveis
- Área sensível suficiente para controles em dispositivos móveis
- Layout sem rolagem horizontal em telas estreitas
- Alternância clara entre lista e detalhes no mobile

## Build de produção

```bash
bun run build
```

Os artefatos são gerados pelo Vite e pelo Nitro na pasta `.output`.

## Repositório

- GitHub: <https://github.com/sopmac21/PokeDex>
- Editor Lovable: <https://lovable.dev/projects/b2458a7a-2445-4e57-80a6-4014e7d33a74>

## Créditos

- Dados e imagens fornecidos pela [PokeAPI](https://pokeapi.co/)
- Pokémon, nomes e propriedades são marcas de seus respectivos proprietários
- Interface criada com React, TypeScript, Tailwind CSS e componentes Radix UI
