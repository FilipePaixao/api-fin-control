# Arquitetura

O código é dividido em camadas. As regras de negócio ficam em `domain` e conhecem o resto do sistema apenas por interfaces.

```
src/
├── app.ts              inicia o processo
├── contracts/          contrato OpenAPI
├── application/        HTTP: servidor, controllers, middlewares e respostas de erro
├── configuration/      variáveis de ambiente e factories que montam as dependências
├── domain/             entidades, serviços e interfaces, um diretório por assunto
├── infraestructure/    armazenamento, segurança, PDF, dados fictícios, logs e traduções
└── __tests__/          testes unitários e de integração
```

## Caminho de uma requisição

1. O `HttpServer` valida a requisição contra `service.yaml`. Se ela não segue o contrato, a resposta é 400 e o controller nem é chamado.
2. O middleware de autenticação confere o token e preenche `req.userId`.
3. O controller traduz HTTP para uma chamada de serviço.
4. O serviço aplica as regras e usa os repositórios.
5. A resposta também é validada contra o contrato.

## Domínio

| Diretório | Responsabilidade |
| --- | --- |
| `auth` | Cadastro, login e rotação de refresh tokens |
| `user` | Usuário, salário, endereço e etapas do cadastro |
| `expense` | Despesas, parcelamentos, status e busca |
| `income` | Receitas |
| `credit-card` | Cartões |
| `statement-import` | Leitura de faturas e extratos |
| `dashboard` | Resumo mensal |
| `regional-economics` | Estimativa de aluguel e custo de vida |
| `address` | Consulta de CEP |
| `common` | Erros e utilitários compartilhados |

Um recurso que pertence a outro usuário responde 404, e não 403, para não revelar que existe.

## Erros

O domínio lança objetos `IDomainError` (`status`, `errorCode`, `message`, `details`). `respondWithError` troca o código pelo texto do catálogo no idioma do cliente. Qualquer outra exceção vira 500, sem detalhes na resposta.

## Armazenamento

Cada coleção (`JsonCollection`) fica em memória e é espelhada em um arquivo JSON.

- A gravação vai para um arquivo temporário, que depois substitui o original. Uma queda no meio não deixa o arquivo pela metade.
- Um lote é gravado por inteiro ou não é gravado.
- Quem lê recebe uma cópia; alterá-la não muda o dado guardado.
- Campos únicos e validações são conferidos antes de gravar.

Não há transação entre coleções. Por isso, se as receitas de uma importação falham, o serviço exclui as despesas que acabou de criar.

Para usar um banco de dados, implemente as interfaces `*.repository.read.ts` e `*.repository.write.ts` e troque as classes nas factories.

## Importação de PDF

1. `analyze` extrai o texto, reconhece as linhas com expressões regulares, sugere a categoria pelo nome e marca duplicados (mesmo valor, nome parecido e até um dia de diferença). Nada é gravado.
2. O cliente revisa a lista.
3. `confirm` confere os duplicados de novo e grava os itens selecionados.

Pagamentos de fatura e estornos vêm desmarcados para não serem contados duas vezes.

## Perfil regional

O aluguel por m² vem do prefixo do CEP e, na falta dele, da média da cidade, do estado ou do país. O resultado informa a origem (`dataSource`) e a confiança da estimativa. A situação de moradia ajusta o valor: quem mora com os pais, por exemplo, tem aluguel estimado zero.

## Convenções

Interfaces começam com `I`, enums com `E`. Leitura e escrita ficam em repositórios separados. Testes unitários terminam em `.unit.test.ts` e os de integração em `.int.test.ts`.
