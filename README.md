# FinControl API

API REST de finanças pessoais em **Node.js**, **TypeScript** e **Express**. Registra despesas, receitas, cartões e parcelamentos, importa faturas e extratos em PDF e resume o mês em um dashboard.

Roda inteira na sua máquina: sem banco de dados para instalar, sem contêiner, sem chave de API e sem acesso à rede em tempo de execução.

## Como executar

Requisitos: Node.js 22 ou superior e Yarn 1.

```bash
yarn install
cp .env.example .env
# preencha JWT_SECRET no .env (o próprio arquivo mostra como gerar)
yarn dev
```

A API responde em `http://localhost:3000`. Confira com `curl localhost:3000/health`.

Para a versão compilada: `yarn build && yarn start`.

### Primeiros passos

```bash
curl -X POST localhost:3000/api/auth/register -H 'Content-Type: application/json' \
  -d '{"name":"Bento Exemplo","email":"bento@example.com","password":"SenhaForte123","document":{"type":"CPF","value":"00000000191"}}'

# use o accessToken da resposta
curl -X POST localhost:3000/api/expenses -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Aluguel","amount":1800,"category":"HOUSING","referenceMonth":"2026-06"}'

curl "localhost:3000/api/dashboard?referenceMonth=2026-06" -H "Authorization: Bearer $TOKEN"
```

## O que a API faz

- **Sessão:** cadastro, login, renovação com rotação do refresh token e logout.
- **Despesas:** CRUD, pagamento, filtros e busca por texto que ignora acentos. Despesa pendente com vencimento passado aparece como `OVERDUE`.
- **Parcelamentos:** divide o total em 2 a 60 parcelas sem perder centavos e avança mês de referência e vencimento.
- **Receitas:** CRUD e recebimento.
- **Cartões:** CRUD. Um cartão com despesas vinculadas não pode ser excluído.
- **Importação de PDF:** lê o documento, sugere categoria, marca duplicados e só grava o que for confirmado.
- **Dashboard:** resumo do mês.
- **Perfil financeiro:** salário, endereço e cadastro guiado, uma etapa por vez.
- **Custo de vida regional:** estima aluguel e custo de vida pelo endereço, com dados fictícios.

### Formatos aceitos na importação

A leitura usa regras fixas. O PDF precisa ter texto selecionável, com um lançamento por linha:

| Tipo | Formato da linha | Exemplo |
| --- | --- | --- |
| `INVOICE` (fatura) | `DD MMM [•••• 0000] descrição R$ valor` | `21 AGO •••• 0001 Mercado Exemplo R$ 19,58` |
| `STATEMENT` (extrato) | `DD/MM/AAAA descrição valor`, com `-` ou `D` nas saídas | `06/09/2026 Posto Exemplo -150,25` |

Outros formatos retornam `IMPORT_NO_TRANSACTIONS`.

## Rotas

O contrato completo está em [`src/contracts/service.yaml`](src/contracts/service.yaml) (OpenAPI 3) e valida requisições e respostas. As rotas marcadas com 🔒 exigem `Authorization: Bearer <accessToken>`.

| Rota | Métodos |
| --- | --- |
| `/health` | GET |
| `/api/auth/register`, `/login`, `/refresh`, `/logout` | POST |
| `/api/me` 🔒 | GET |
| `/api/users` | GET (cabeçalho `x-user-groups`), POST |
| `/api/users/:id` | GET, PUT, DELETE |
| `/api/users/me/salary`, `/profile`, `/profile/address` 🔒 | PUT |
| `/api/users/me/onboarding` 🔒 | GET |
| `/api/users/me/onboarding/complete` 🔒 | POST |
| `/api/users/me/regional-profile` 🔒 | GET |
| `/api/address/zip/:zipCode` 🔒 | GET |
| `/api/expenses` 🔒 | GET, POST |
| `/api/expenses/:id` 🔒 | GET, PUT, DELETE |
| `/api/expenses/:id/pay` 🔒 | PATCH |
| `/api/expenses/installments` 🔒 | POST |
| `/api/expenses/installments/:groupId` 🔒 | DELETE |
| `/api/incomes` 🔒 | GET, POST |
| `/api/incomes/:id` 🔒 | GET, PUT, DELETE |
| `/api/incomes/:id/receive` 🔒 | PATCH |
| `/api/credit-cards` 🔒 | GET, POST |
| `/api/credit-cards/:id` 🔒 | GET, PUT, DELETE |
| `/api/imports/analyze`, `/api/imports/confirm` 🔒 | POST |
| `/api/dashboard` 🔒 | GET |

Os erros de negócio seguem `{ "code", "error", "contextInfo"? }`. O texto vem em inglês, português ou espanhol, conforme `Accept-Language`.

## Configuração

| Variável | Padrão | Uso |
| --- | --- | --- |
| `JWT_SECRET` | obrigatória | Assina os tokens de acesso (mínimo de 32 caracteres) |
| `PORT` | `3000` | Porta HTTP |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Validade do token de acesso |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Validade do refresh token |
| `LOCAL_DATA_DIR` | `./.data` | Pasta dos arquivos JSON; `:memory:` não grava nada |
| `REGIONAL_CACHE_TTL_HOURS` | `24` | Cache do perfil regional |
| `LOG_LEVEL` | `info` | `silent` desliga os logs |

Para recomeçar do zero, pare a API e apague a pasta de dados.

## Testes

```bash
yarn test           # unitários e de integração
yarn test:coverage  # com cobertura mínima de 80%
yarn typecheck
yarn lint
```

Os testes usam armazenamento em memória e não dependem de nenhum serviço.

## Dados fictícios

Cidades, CEPs, ruas, aluguéis e índices vêm de [`regions.json`](src/infraestructure/data/fixtures/regions.json) e foram inventados. Não servem para decisões reais. CEPs que existem na base: os iniciados por `00110`, `00120`, `00210`, `00310` e `00410`.

## Limitações

- O armazenamento atende **um processo por vez** e regrava o arquivo da coleção a cada alteração. Serve para uso local e estudo, não para produção.
- Os dados ficam em texto puro no disco. Só as senhas (bcrypt) e os refresh tokens (SHA-256) são guardados como hash.
- `/api/users` e `/api/users/:id` **não exigem login**, e o cabeçalho `x-user-groups` é informado por quem chama. Não exponha a API à internet sem proteger essas rotas.
- A importação lê só os dois formatos descritos acima e não faz OCR.
- A única moeda é o real (BRL).

## Arquitetura

Veja [ARCHITECTURE.md](ARCHITECTURE.md).

## Licença

[MIT](LICENSE)
