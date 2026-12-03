-- Meu Mercado: schema Supabase com nomes de tabelas e colunas em português.
-- Executar uma vez no SQL Editor do Supabase.
-- auth.users é fornecida e gerida pelo Supabase; não a crie nem altere manualmente.
-- backend/src/db.js já mapeia estes nomes para o contrato esperado pelo frontend.

create extension if not exists pgcrypto;

-- Estabelecimentos e utilizadores ------------------------------------------------
create table if not exists public.estabelecimentos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) > 0),
  bairro text not null default 'Matriz',
  criado_por uuid not null references auth.users(id) on delete restrict,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  nome_gerente text not null,
  email text not null,
  funcao text not null default 'gerente' check (funcao in ('gerente', 'funcionario')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists perfis_estabelecimento_idx
  on public.perfis(estabelecimento_id);

create table if not exists public.preferencias_estabelecimento (
  estabelecimento_id uuid primary key references public.estabelecimentos(id) on delete cascade,
  notificar_stock_baixo boolean not null default true,
  notificar_validade boolean not null default true,
  tema text not null default 'escuro' check (tema in ('escuro', 'claro')),
  atualizado_em timestamptz not null default now()
);

-- Produtos ----------------------------------------------------------------------
create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  nome text not null check (length(trim(nome)) > 0),
  marca text not null default 'Genérico',
  unidade text not null default '1un',
  lote text,
  validade date,
  stock_atual integer not null default 0 check (stock_atual >= 0),
  stock_minimo integer not null default 0 check (stock_minimo >= 0),
  preco_custo numeric(12,2) not null default 0 check (preco_custo >= 0),
  preco_venda numeric(12,2) not null default 0 check (preco_venda >= 0),
  estado text not null default 'Normal' check (estado in ('Normal', 'Baixo', 'Esgotado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists produtos_estabelecimento_nome_idx
  on public.produtos(estabelecimento_id, nome);
create index if not exists produtos_estabelecimento_estado_idx
  on public.produtos(estabelecimento_id, estado);
create unique index if not exists produtos_estabelecimento_lote_idx
  on public.produtos(estabelecimento_id, lote)
  where lote is not null and lote <> '';

-- Alertas e comunicados ----------------------------------------------------------
create table if not exists public.alertas (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  produto_id uuid references public.produtos(id) on delete set null,
  tipo text not null check (tipo in ('Estoque Baixo', 'Esgotado', 'Vencimento')),
  titulo text not null,
  descricao text not null,
  resolvido boolean not null default false,
  criado_em timestamptz not null default now(),
  resolvido_em timestamptz,
  resolvido_por uuid references auth.users(id) on delete set null
);
create index if not exists alertas_estabelecimento_criado_idx
  on public.alertas(estabelecimento_id, criado_em desc);
create unique index if not exists alertas_activos_produto_tipo_idx
  on public.alertas(estabelecimento_id, produto_id, tipo)
  where resolvido = false and produto_id is not null
    and tipo in ('Estoque Baixo', 'Esgotado');

create table if not exists public.comunicados (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  autor_id uuid references auth.users(id) on delete set null,
  tipo text not null check (tipo in ('Promoção', 'Aviso', 'Validade', 'Informativo')),
  titulo text not null,
  mensagem text not null,
  texto_selo text,
  fixado boolean not null default false,
  estado text not null default 'Ativo' check (estado in ('Ativo', 'Inativo')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists comunicados_estabelecimento_criado_idx
  on public.comunicados(estabelecimento_id, criado_em desc);
create unique index if not exists comunicados_um_fixado_por_estabelecimento_idx
  on public.comunicados(estabelecimento_id)
  where fixado = true and estado = 'Ativo';

-- Movimentos de stock e vendas ---------------------------------------------------
create table if not exists public.movimentos_stock (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  produto_id uuid references public.produtos(id) on delete set null,
  utilizador_id uuid references auth.users(id) on delete set null,
  variacao integer not null check (variacao <> 0),
  stock_resultante integer not null check (stock_resultante >= 0),
  motivo text not null default 'Ajuste de stock',
  criado_em timestamptz not null default now()
);
create index if not exists movimentos_estabelecimento_criado_idx
  on public.movimentos_stock(estabelecimento_id, criado_em desc);

create table if not exists public.vendas (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos(id) on delete cascade,
  cliente text,
  metodo_pagamento text check (metodo_pagamento in ('PIX', 'Crédito', 'Débito', 'Dinheiro')),
  total numeric(12,2) not null check (total >= 0),
  data_venda timestamptz not null default now(),
  registado_por uuid references auth.users(id) on delete set null
);
create index if not exists vendas_estabelecimento_data_idx
  on public.vendas(estabelecimento_id, data_venda desc);

create table if not exists public.itens_venda (
  id uuid primary key default gen_random_uuid(),
  venda_id uuid not null references public.vendas(id) on delete cascade,
  produto_id uuid references public.produtos(id) on delete set null,
  nome_produto text not null, -- cópia histórica, mesmo que o produto seja apagado/renomeado
  quantidade integer not null check (quantidade > 0),
  preco_unitario numeric(12,2) not null check (preco_unitario >= 0),
  custo_unitario numeric(12,2) not null default 0 check (custo_unitario >= 0),
  subtotal numeric(12,2) not null check (subtotal >= 0)
);
create index if not exists itens_venda_venda_idx on public.itens_venda(venda_id);

-- Estado automático do produto e alertas de stock --------------------------------
create or replace function public.actualizar_estado_produto()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.estado := case
    when new.stock_atual = 0 then 'Esgotado'
    when new.stock_atual <= new.stock_minimo then 'Baixo'
    else 'Normal'
  end;
  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists produtos_estado_antes_de_gravar on public.produtos;
create trigger produtos_estado_antes_de_gravar
before insert or update of stock_atual, stock_minimo on public.produtos
for each row execute function public.actualizar_estado_produto();

create or replace function public.sincronizar_alerta_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tipo text;
  v_titulo text;
  v_descricao text;
begin
  if new.stock_atual = 0 then
    v_tipo := 'Esgotado';
    v_titulo := 'Produto esgotado';
    v_descricao := new.nome || ' está sem stock disponível.';
  elsif new.stock_atual <= new.stock_minimo then
    v_tipo := 'Estoque Baixo';
    v_titulo := 'Estoque baixo: ' || new.nome;
    v_descricao := 'Restam ' || new.stock_atual || ' unidades de ' || new.nome || '.';
  else
    update public.alertas
       set resolvido = true, resolvido_em = now()
     where estabelecimento_id = new.estabelecimento_id
       and produto_id = new.id
       and resolvido = false
       and tipo in ('Estoque Baixo', 'Esgotado');
    return new;
  end if;

  update public.alertas
     set tipo = v_tipo, titulo = v_titulo, descricao = v_descricao,
         criado_em = now(), resolvido = false, resolvido_em = null, resolvido_por = null
   where estabelecimento_id = new.estabelecimento_id
     and produto_id = new.id
     and resolvido = false
     and tipo in ('Estoque Baixo', 'Esgotado');

  if not found then
    insert into public.alertas(estabelecimento_id, produto_id, tipo, titulo, descricao)
    values (new.estabelecimento_id, new.id, v_tipo, v_titulo, v_descricao);
  end if;
  return new;
end;
$$;

drop trigger if exists produtos_alerta_stock_depois_de_gravar on public.produtos;
create trigger produtos_alerta_stock_depois_de_gravar
after insert or update of stock_atual, stock_minimo on public.produtos
for each row execute function public.sincronizar_alerta_stock();

-- Função auxiliar de autorização usada pelas políticas RLS ------------------------
create or replace function public.utilizador_pertence_ao_estabelecimento(p_estabelecimento_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid())
      and p.estabelecimento_id = p_estabelecimento_id
  );
$$;
revoke all on function public.utilizador_pertence_ao_estabelecimento(uuid) from public, anon;
grant execute on function public.utilizador_pertence_ao_estabelecimento(uuid) to authenticated;

-- Ajuste transaccional: stock + movimento + venda/linha quando a variação é negativa.
-- Chamadas autenticadas só podem afectar o próprio estabelecimento e usar o próprio ID.
-- O backend pode chamar com service_role; essa chave deve ficar exclusivamente no servidor.
create or replace function public.ajustar_stock(
  p_estabelecimento_id uuid,
  p_utilizador_id uuid,
  p_produto_id uuid,
  p_variacao integer,
  p_motivo text default 'Ajuste de stock'
)
returns public.produtos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_produto public.produtos%rowtype;
  v_venda_id uuid;
  v_actor_id uuid;
begin
  if p_variacao = 0 then
    raise exception 'A variação de stock não pode ser zero.' using errcode = '22023';
  end if;

  if auth.uid() is not null then
    if p_utilizador_id is distinct from auth.uid()
       or not public.utilizador_pertence_ao_estabelecimento(p_estabelecimento_id) then
      raise exception 'Sem autorização para alterar este estabelecimento.' using errcode = '42501';
    end if;
    v_actor_id := auth.uid();
  else
    if coalesce(auth.role(), '') <> 'service_role' then
      raise exception 'Autenticação necessária.' using errcode = '42501';
    end if;
    v_actor_id := p_utilizador_id;
  end if;

  select * into v_produto
    from public.produtos
   where id = p_produto_id and estabelecimento_id = p_estabelecimento_id
   for update;
  if not found then
    raise exception 'Produto não encontrado.' using errcode = 'P0002';
  end if;
  if v_produto.stock_atual + p_variacao < 0 then
    raise exception 'A saída excede o stock disponível.' using errcode = '22023';
  end if;

  update public.produtos
     set stock_atual = stock_atual + p_variacao
   where id = p_produto_id and estabelecimento_id = p_estabelecimento_id
   returning * into v_produto;

  insert into public.movimentos_stock(
    estabelecimento_id, produto_id, utilizador_id, variacao, stock_resultante, motivo
  ) values (
    p_estabelecimento_id, p_produto_id, v_actor_id, p_variacao,
    v_produto.stock_atual, coalesce(p_motivo, 'Ajuste de stock')
  );

  if p_variacao < 0 then
    insert into public.vendas(estabelecimento_id, total, registado_por)
    values (p_estabelecimento_id, abs(p_variacao)::numeric * v_produto.preco_venda, v_actor_id)
    returning id into v_venda_id;

    insert into public.itens_venda(
      venda_id, produto_id, nome_produto, quantidade,
      preco_unitario, custo_unitario, subtotal
    ) values (
      v_venda_id, p_produto_id, v_produto.nome, abs(p_variacao),
      v_produto.preco_venda, v_produto.preco_custo,
      abs(p_variacao)::numeric * v_produto.preco_venda
    );
  end if;
  return v_produto;
end;
$$;
revoke all on function public.ajustar_stock(uuid, uuid, uuid, integer, text) from public, anon;
grant execute on function public.ajustar_stock(uuid, uuid, uuid, integer, text) to authenticated, service_role;

-- RLS: cada utilizador autenticado só vê/altera os dados do seu estabelecimento.
-- As operações administrativas do backend usam a service_role no servidor.
alter table public.estabelecimentos enable row level security;
alter table public.perfis enable row level security;
alter table public.preferencias_estabelecimento enable row level security;
alter table public.produtos enable row level security;
alter table public.alertas enable row level security;
alter table public.comunicados enable row level security;
alter table public.movimentos_stock enable row level security;
alter table public.vendas enable row level security;
alter table public.itens_venda enable row level security;

-- Privilégios SQL: RLS filtra as linhas, mas os papéis também precisam de privilégios.
-- Não conceder permissões ao papel anon; o acesso público não autenticado fica fechado.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on
  public.estabelecimentos,
  public.perfis,
  public.preferencias_estabelecimento,
  public.produtos,
  public.alertas,
  public.comunicados,
  public.movimentos_stock,
  public.vendas,
  public.itens_venda
to authenticated, service_role;

-- Estabelecimentos: leitura e actualização apenas por membros.
drop policy if exists estabelecimentos_membro_select on public.estabelecimentos;
create policy estabelecimentos_membro_select on public.estabelecimentos
for select to authenticated
using (public.utilizador_pertence_ao_estabelecimento(id));
drop policy if exists estabelecimentos_membro_update on public.estabelecimentos;
create policy estabelecimentos_membro_update on public.estabelecimentos
for update to authenticated
using (public.utilizador_pertence_ao_estabelecimento(id))
with check (public.utilizador_pertence_ao_estabelecimento(id));

-- Perfil: cada utilizador lê/actualiza apenas o próprio perfil.
drop policy if exists perfis_proprio_select on public.perfis;
create policy perfis_proprio_select on public.perfis
for select to authenticated using (id = (select auth.uid()));
drop policy if exists perfis_proprio_update on public.perfis;
create policy perfis_proprio_update on public.perfis
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- Dados operacionais: isolamento por estabelecimento em leitura e escrita.
drop policy if exists preferencias_membro_todas on public.preferencias_estabelecimento;
create policy preferencias_membro_todas on public.preferencias_estabelecimento
for all to authenticated
using (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id))
with check (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id));

drop policy if exists produtos_membro_todas on public.produtos;
create policy produtos_membro_todas on public.produtos
for all to authenticated
using (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id))
with check (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id));

drop policy if exists alertas_membro_todas on public.alertas;
create policy alertas_membro_todas on public.alertas
for all to authenticated
using (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id))
with check (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id));

drop policy if exists comunicados_membro_todas on public.comunicados;
create policy comunicados_membro_todas on public.comunicados
for all to authenticated
using (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id))
with check (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id));

-- Histórico de movimentos/vendas: leitura para membros; gravação por funções do backend.
drop policy if exists movimentos_membro_select on public.movimentos_stock;
create policy movimentos_membro_select on public.movimentos_stock
for select to authenticated
using (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id));

drop policy if exists vendas_membro_select on public.vendas;
create policy vendas_membro_select on public.vendas
for select to authenticated
using (public.utilizador_pertence_ao_estabelecimento(estabelecimento_id));

drop policy if exists itens_venda_membro_select on public.itens_venda;
create policy itens_venda_membro_select on public.itens_venda
for select to authenticated
using (
  exists (
    select 1 from public.vendas v
    where v.id = itens_venda.venda_id
      and public.utilizador_pertence_ao_estabelecimento(v.estabelecimento_id)
  )
);
