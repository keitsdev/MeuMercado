# Backend Meu Mercado

API REST em Node.js/Express que liga o aplicativo Expo às operações de produtos, stock, alertas, comunicados e perfil do estabelecimento. O Supabase é o fornecedor de persistência recomendado. Sem credenciais Supabase, a API inicia em modo de memória para desenvolvimento e testes rápidos; nesse modo, contas e dados desaparecem quando o processo é reiniciado.

## Requisitos e arranque local

Requer Node.js 20 ou superior. Na raiz do projecto:

```bash
cd backend
cp .env.example .env
npm ci
npm run dev
```

A API ficará em `http://localhost:4000`; `GET /api/health` indica se o fornecedor activo é `memory` ou `supabase`. Para executar o aplicativo Expo, copie também a configuração da raiz e inicie-o em outro terminal:

```bash
cd ..
cp .env.example .env
npm ci
npm run web       # navegador
# ou npm start    # Expo Go / dispositivos
```

No telemóvel físico, `localhost` aponta para o próprio telemóvel: defina `EXPO_PUBLIC_API_URL` com o IP da máquina que corre a API (por exemplo, `http://192.168.1.20:4000/api`) e assegure que ambos estão na mesma rede. Em produção, use HTTPS. Reinicie o Metro após alterar o `.env`.

## Configurar Supabase

1. Crie um projecto Supabase.
2. Abra **SQL Editor** e execute todo o conteúdo de [`sql/schema.sql`](./sql/schema.sql).
   O script cria as tabelas portuguesas esperadas pelo backend. Se já tiver tabelas inglesas/dados no projecto, não execute como se fosse uma migração: faça primeiro backup e prepare uma migração explícita.
3. Copie o URL e as chaves do projecto (a `service_role` está nas definições de API) para `backend/.env`:

```dotenv
NODE_ENV=development
PORT=4000
FRONTEND_ORIGIN=*
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<publishable-ou-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-secret>
```

4. Reinicie a API e confirme que `/api/health` indica `supabase`.

A `SUPABASE_SERVICE_ROLE_KEY` **é segredo de servidor**: não a coloque em `.env` da raiz Expo, `EXPO_PUBLIC_*`, código do app, Git ou distribuição mobile. O backend converte os nomes portugueses do banco para o contrato interno da aplicação e filtra as consultas por `estabelecimento_id`; a base também tem RLS para acessos feitos com utilizadores autenticados. A `service_role` contorna RLS e só pode permanecer no servidor. Em produção, substitua `FRONTEND_ORIGIN=*` pelos domínios permitidos e configure TLS, backups, monitorização e limites apropriados.

O registo de conta usa `auth.admin.createUser` e confirma o e-mail de imediato para permitir o primeiro acesso no protótipo. Antes de disponibilizar publicamente, deve-se implementar verificação por e-mail e recuperação de palavra-passe.

## Fluxos implementados

- `POST /api/auth/register` e `POST /api/auth/login`: criar conta com estabelecimento e autenticar; devolvem sessão, perfil e snapshot inicial.
- `GET /api/bootstrap`: perfil, produtos, alertas e comunicados do estabelecimento autenticado.
- `PUT /api/profile`: actualizar estabelecimento/gerente/e-mail (o e-mail de autenticação Supabase também é sincronizado).
- `GET/POST /api/products`, `DELETE /api/products/:id`: consultar/cadastrar/editar/eliminar produto. O `POST` é insert ou update.
- `POST /api/products/:id/stock` com `{ "delta": 5 }`: ajustar stock; rejeita saldo negativo, regista movimento e mantém alertas automáticos de stock mínimo/esgotado. Um `delta` negativo, usado pela acção “Saída (Venda)” do leitor, também grava venda e linha de artigo atomicamente com o preço/custo actuais.
- `GET /api/alerts`, `PATCH /api/alerts/:id` com `{ "resolved": true }` e `POST /api/alerts/resolve-all`.
- `GET/POST /api/announcements`, `PATCH /api/announcements/:id/pin` com `{ "pinned": true }` e `DELETE /api/announcements/:id`. Só um comunicado pode estar fixado por loja.
- `GET /api/reports`: contagem de produtos/stock crítico, movimentos recentes e vendas registadas. A saída do leitor guarda valor e artigo, mas não recolhe cliente nem meio de pagamento; esses campos ficam vazios. O ecrã de relatórios que veio no ZIP ainda mostra números de demonstração e não está ligado a este endpoint.
- `GET /api/health`: estado de execução, sem autenticação.

As rotas privadas aceitam `Authorization: Bearer <access_token>`. As palavras-passe não são guardadas em tabelas próprias: ficam sob gestão de Supabase Auth; no modo de memória é usado `scrypt` para o teste local.

## Tabelas Supabase usadas pelo backend

O schema em `sql/schema.sql` usa `estabelecimentos`, `perfis`, `preferencias_estabelecimento`, `produtos`, `alertas`, `comunicados`, `movimentos_stock`, `vendas` e `itens_venda`. A tabela `auth.users` é fornecida pelo Supabase Auth. `src/db.js` mapeia as colunas portuguesas (por exemplo, `stock_atual` e `preco_venda`) para os nomes camelCase que o frontend já utiliza. A função RPC `public.ajustar_stock` regista o movimento e, para uma saída, a venda e respectivo artigo numa operação transaccional.

## Organização dos ficheiros

- `src/server.js`: arranque HTTP, porta e encerramento gracioso.
- `src/app.js`: middlewares, rotas REST, validação de pedidos, limitação de tentativas de autenticação e tratamento de erros.
- `src/config.js`: leitura de variáveis, selecção do fornecedor e recusa de iniciar em produção sem Supabase.
- `src/db.js`: camada de acesso a dados, autenticação Supabase, serialização entre nomes camelCase do app e colunas portuguesas, isolamento por estabelecimento e alternativa em memória.
- `src/memoryStore.js`: repositório descartável de desenvolvimento, com amostras para permitir testar sem uma conta Supabase.
- `sql/schema.sql`: tabelas, índices, RLS, geração de estado/alertas e RPC transaccional para movimentos de stock.

A sessão permanece em memória no app e não é restaurada automaticamente após fechar/recarregar a aplicação. As saídas registadas pelo leitor já geram linhas em `vendas`/`itens_venda`, mas a tela de relatórios permanece demonstrativa e ainda não lê os totais reais nem oferece recolha de cliente/meio de pagamento. Os alertas de validade não têm tarefa agendada de geração; os exemplos iniciais de alertas são usados apenas no modo de memória.
