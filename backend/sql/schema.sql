-- Meu Mercado: executar no SQL Editor do Supabase uma vez por projecto.
-- O backend usa a service role apenas no servidor; a chave nunca deve ir para Expo.
create extension if not exists pgcrypto;

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  neighborhood text not null default 'Matriz',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  manager_name text not null,
  email text not null,
  role text not null default 'manager' check (role in ('manager', 'staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_store_id_idx on public.profiles(store_id);

create table if not exists public.store_preferences (
  store_id uuid primary key references public.stores(id) on delete cascade,
  notify_low_stock boolean not null default true,
  notify_expiry boolean not null default true,
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  brand text not null default 'Genérico',
  weight_volume text not null default '1un',
  batch text,
  expiry_date date,
  stock integer not null default 0 check (stock >= 0),
  min_stock integer not null default 0 check (min_stock >= 0),
  cost_price numeric(12,2) not null default 0 check (cost_price >= 0),
  sale_price numeric(12,2) not null default 0 check (sale_price >= 0),
  status text not null default 'Normal' check (status in ('Normal', 'Baixo', 'Esgotado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_store_name_idx on public.products(store_id, name);
create index if not exists products_store_status_idx on public.products(store_id, status);
create unique index if not exists products_store_batch_idx on public.products(store_id, batch) where batch is not null and batch <> '';

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  kind text not null check (kind in ('Estoque Baixo', 'Esgotado', 'Vencimento')),
  title text not null,
  description text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null
);
create index if not exists alerts_store_created_idx on public.alerts(store_id, created_at desc);
create unique index if not exists alerts_active_product_kind_idx
  on public.alerts(store_id, product_id, kind)
  where resolved = false and product_id is not null and kind in ('Estoque Baixo', 'Esgotado');

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('Promoção', 'Aviso', 'Validade', 'Informativo')),
  title text not null,
  message text not null,
  badge_text text,
  pinned boolean not null default false,
  status text not null default 'Ativo' check (status in ('Ativo', 'Inativo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists announcements_store_created_idx on public.announcements(store_id, created_at desc);
create unique index if not exists announcements_one_pinned_per_store_idx
  on public.announcements(store_id) where pinned = true and status = 'Ativo';

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  delta integer not null check (delta <> 0),
  resulting_stock integer not null check (resulting_stock >= 0),
  reason text not null default 'Ajuste de stock',
  created_at timestamptz not null default now()
);
create index if not exists stock_movements_store_created_idx on public.stock_movements(store_id, created_at desc);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  customer text,
  payment_method text check (payment_method in ('PIX', 'Crédito', 'Débito', 'Dinheiro')),
  total numeric(12,2) not null check (total >= 0),
  sold_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);
create index if not exists sales_store_sold_idx on public.sales(store_id, sold_at desc);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  unit_cost numeric(12,2) not null default 0 check (unit_cost >= 0),
  line_total numeric(12,2) not null check (line_total >= 0)
);

create or replace function public.set_product_status()
returns trigger language plpgsql set search_path = public as $$
begin
  new.status := case
    when new.stock = 0 then 'Esgotado'
    when new.stock <= new.min_stock then 'Baixo'
    else 'Normal'
  end;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists products_status_before_write on public.products;
create trigger products_status_before_write
before insert or update of stock, min_stock on public.products
for each row execute function public.set_product_status();

create or replace function public.sync_stock_alert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_kind text;
  v_title text;
  v_description text;
begin
  if new.stock = 0 then
    v_kind := 'Esgotado';
    v_title := 'Produto esgotado';
    v_description := new.name || ' está sem stock disponível.';
  elsif new.stock <= new.min_stock then
    v_kind := 'Estoque Baixo';
    v_title := 'Estoque baixo: ' || new.name;
    v_description := 'Restam ' || new.stock || ' unidades de ' || new.name || '.';
  else
    update public.alerts set resolved = true, resolved_at = now()
      where store_id = new.store_id and product_id = new.id and resolved = false
        and kind in ('Estoque Baixo', 'Esgotado');
    return new;
  end if;

  update public.alerts set kind = v_kind, title = v_title, description = v_description,
      created_at = now(), resolved = false, resolved_at = null, resolved_by = null
    where store_id = new.store_id and product_id = new.id and resolved = false
      and kind in ('Estoque Baixo', 'Esgotado');
  if not found then
    insert into public.alerts(store_id, product_id, kind, title, description)
      values (new.store_id, new.id, v_kind, v_title, v_description);
  end if;
  return new;
end;
$$;

drop trigger if exists products_sync_stock_alert on public.products;
create trigger products_sync_stock_alert
after insert or update of stock, min_stock on public.products
for each row execute function public.sync_stock_alert();

create or replace function public.adjust_product_stock(
  p_store_id uuid,
  p_actor_id uuid,
  p_product_id uuid,
  p_delta integer,
  p_reason text default 'Ajuste de stock'
)
returns public.products
language plpgsql security definer set search_path = public as $$
declare
  v_product public.products%rowtype;
  v_sale_id uuid;
begin
  if p_delta = 0 then raise exception 'O movimento de stock não pode ser zero.' using errcode = '22023'; end if;
  select * into v_product from public.products
    where id = p_product_id and store_id = p_store_id for update;
  if not found then raise exception 'Produto não encontrado.' using errcode = 'P0002'; end if;
  if v_product.stock + p_delta < 0 then
    raise exception 'A quantidade de saída excede o stock disponível.' using errcode = '22023';
  end if;
  update public.products set stock = stock + p_delta
    where id = p_product_id and store_id = p_store_id returning * into v_product;
  insert into public.stock_movements(store_id, product_id, actor_id, delta, resulting_stock, reason)
    values (p_store_id, p_product_id, p_actor_id, p_delta, v_product.stock, coalesce(p_reason, 'Ajuste de stock'));
  if p_delta < 0 then
    insert into public.sales(store_id, total, created_by)
      values (p_store_id, abs(p_delta)::numeric * v_product.sale_price, p_actor_id)
      returning id into v_sale_id;
    insert into public.sale_items(sale_id, product_id, product_name, quantity, unit_price, unit_cost, line_total)
      values (v_sale_id, p_product_id, v_product.name, abs(p_delta), v_product.sale_price, v_product.cost_price,
              abs(p_delta)::numeric * v_product.sale_price);
  end if;
  return v_product;
end;
$$;
revoke all on function public.adjust_product_stock(uuid, uuid, uuid, integer, text) from public, anon;
grant execute on function public.adjust_product_stock(uuid, uuid, uuid, integer, text) to authenticated, service_role;

create or replace function public.is_store_member(target_store uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and store_id = target_store);
$$;
revoke all on function public.is_store_member(uuid) from public, anon;
grant execute on function public.is_store_member(uuid) to authenticated;

-- Activar Row Level Security. O backend Node, autenticado no servidor, usa a service role
-- e continua a filtrar explicitamente todas as consultas por store_id.
alter table public.stores enable row level security;
alter table public.profiles enable row level security;
alter table public.store_preferences enable row level security;
alter table public.products enable row level security;
alter table public.alerts enable row level security;
alter table public.announcements enable row level security;
alter table public.stock_movements enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;

drop policy if exists stores_member_select on public.stores;
create policy stores_member_select on public.stores for select to authenticated using (public.is_store_member(id));
drop policy if exists stores_member_update on public.stores;
create policy stores_member_update on public.stores for update to authenticated using (public.is_store_member(id)) with check (public.is_store_member(id));

drop policy if exists profiles_self_select on public.profiles;
create policy profiles_self_select on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists store_preferences_member_all on public.store_preferences;
create policy store_preferences_member_all on public.store_preferences for all to authenticated using (public.is_store_member(store_id)) with check (public.is_store_member(store_id));
drop policy if exists products_member_all on public.products;
create policy products_member_all on public.products for all to authenticated using (public.is_store_member(store_id)) with check (public.is_store_member(store_id));
drop policy if exists alerts_member_all on public.alerts;
create policy alerts_member_all on public.alerts for all to authenticated using (public.is_store_member(store_id)) with check (public.is_store_member(store_id));
drop policy if exists announcements_member_all on public.announcements;
create policy announcements_member_all on public.announcements for all to authenticated using (public.is_store_member(store_id)) with check (public.is_store_member(store_id));
drop policy if exists movements_member_select on public.stock_movements;
create policy movements_member_select on public.stock_movements for select to authenticated using (public.is_store_member(store_id));
drop policy if exists sales_member_all on public.sales;
create policy sales_member_all on public.sales for all to authenticated using (public.is_store_member(store_id)) with check (public.is_store_member(store_id));
drop policy if exists sale_items_member_all on public.sale_items;
create policy sale_items_member_all on public.sale_items for all to authenticated using (
  exists(select 1 from public.sales s where s.id = sale_id and public.is_store_member(s.store_id))
) with check (
  exists(select 1 from public.sales s where s.id = sale_id and public.is_store_member(s.store_id))
);
