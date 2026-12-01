# Executar e testar o Meu Mercado no navegador desktop

## Requisitos

Instale Node.js 20 ou superior e npm. O projecto contém duas aplicações independentes: o frontend Expo/React Native Web na raiz e a API Node.js em `backend/`.

## Instalação

Abra um terminal na pasta principal `MeuMercado` e execute `npm ci`. Abra outro terminal na pasta `MeuMercado/backend` e execute `npm ci`. Não é necessário instalar `node_modules` manualmente nem usar as pastas de dependências que possam ter vindo de uma cópia antiga.

## Arranque

No primeiro terminal, dentro de `backend/`, execute `npm run dev`. A API ficará em `http://localhost:4000`; confirme que responde em `http://localhost:4000/api/health`.

No segundo terminal, na pasta principal `MeuMercado`, execute `npm run web`. Abra no navegador o endereço local indicado pelo Expo (normalmente `http://localhost:8081`). Se o Metro estiver a reutilizar uma cache antiga, pare-o e execute `npm run web -- --clear`.

## Testes da aplicação

Para experimentar rapidamente o interface, seleccione **Acesso Demo** e use `gerente` / `1234`. Este modo de demonstração usa dados locais do frontend e não grava alterações na API.

Para testar os fluxos ligados ao backend, use **Meu Mercado** e **Criar conta**. Introduza um nome de estabelecimento, o nome do gerente, um e-mail e uma palavra-passe com pelo menos 8 caracteres. Depois de criar a conta, teste o inventário, ajustes de stock, alertas, comunicados e perfil. No arranque normal, sem credenciais Supabase, o backend utiliza memória: os dados de contas e alterações são apagados quando o servidor é reiniciado.

## Configuração opcional

Para desenvolvimento local, não são necessárias credenciais Supabase. O frontend usa por omissão `http://localhost:4000/api`; se quiser configurar explicitamente o endereço, copie `.env.example` para `.env` na raiz e ajuste `EXPO_PUBLIC_API_URL` antes de iniciar o Expo. No backend, pode copiar `backend/.env.example` para `backend/.env`. As três variáveis `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` só devem ser preenchidas para usar Supabase; nunca exponha ou partilhe a chave `service_role`.

Se alterar `EXPO_PUBLIC_API_URL`, reinicie o Expo para carregar a variável. `localhost` é adequado quando o navegador e o backend correm no mesmo computador; para testar num dispositivo móvel, será necessário usar o endereço IP da máquina na rede local.

Para usar Supabase, crie um projecto, execute o conteúdo de `backend/sql/schema.sql` no SQL Editor do Supabase e configure as três variáveis Supabase em `backend/.env`. Reinicie o backend e confirme em `/api/health` que `database` passa a `supabase`. Consulte `backend/README.md` para detalhes das tabelas, rotas e cuidados de produção.
