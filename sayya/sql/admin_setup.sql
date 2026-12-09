-- SAYYA · Panel de administración
-- Ejecuta TODO este archivo en Supabase > SQL Editor > New query > Run.
-- Es seguro correrlo más de una vez.

-- 1) Columnas nuevas para productos
alter table products add column if not exists description text;
alter table products add column if not exists images text[] default '{}';
alter table products add column if not exists created_at timestamptz default now();
alter table products alter column rating set default 0;
alter table products alter column reviews set default 0;

-- 2) Si borras un producto, los pedidos anteriores conservan su historial
alter table order_items drop constraint if exists order_items_product_id_fkey;
alter table order_items add constraint order_items_product_id_fkey
  foreign key (product_id) references products(id) on delete set null;

-- 3) Administradores
create table if not exists admins(user_id uuid primary key references auth.users on delete cascade);
alter table admins enable row level security;
drop policy if exists "admin se ve a sí mismo" on admins;
create policy "admin se ve a sí mismo" on admins for select using (user_id = auth.uid());

create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;
grant execute on function is_admin() to anon, authenticated;

-- 4) Permisos del administrador (los clientes siguen viendo solo productos visibles)
drop policy if exists "admin productos" on products;
create policy "admin productos" on products for all using (is_admin()) with check (is_admin());
drop policy if exists "admin ve pedidos" on orders;
create policy "admin ve pedidos" on orders for select using (is_admin());
drop policy if exists "admin edita pedidos" on orders;
create policy "admin edita pedidos" on orders for update using (is_admin()) with check (is_admin());
drop policy if exists "admin ve artículos" on order_items;
create policy "admin ve artículos" on order_items for select using (is_admin());

-- 4b) Permisos de acceso a las tablas
grant usage on schema public to anon, authenticated;

-- Clientes: solo leer productos (las políticas RLS limitan a los visibles)
grant select on products to anon, authenticated;

-- Administrador (usuario con sesión): las políticas RLS exigen is_admin()
grant select, insert, update, delete on products to authenticated;
grant select, update on orders to authenticated;
grant select on order_items to authenticated;
grant select on admins to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant execute on function is_admin() to anon, authenticated;
grant execute on function create_order(jsonb, jsonb), track_order(uuid, text) to anon, authenticated;

-- 5) Almacenamiento de fotos (bucket público "products")
insert into storage.buckets (id, name, public) values ('products', 'products', true)
on conflict (id) do update set public = true;
drop policy if exists "fotos públicas" on storage.objects;
create policy "fotos públicas" on storage.objects for select using (bucket_id = 'products');
drop policy if exists "admin sube fotos" on storage.objects;
create policy "admin sube fotos" on storage.objects for insert with check (bucket_id = 'products' and public.is_admin());
drop policy if exists "admin edita fotos" on storage.objects;
create policy "admin edita fotos" on storage.objects for update using (bucket_id = 'products' and public.is_admin());
drop policy if exists "admin borra fotos" on storage.objects;
create policy "admin borra fotos" on storage.objects for delete using (bucket_id = 'products' and public.is_admin());

-- 6) Quita los productos de ejemplo para que solo salgan los tuyos
delete from products where image_url ~ '^img/p[0-9]\.png$';

-- 7) HAZTE ADMINISTRADOR (solo una vez)
--    a) Crea tu cuenta en admin.html (botón "Créala") y confirma tu correo.
--    b) Quita los dos guiones de abajo, pon TU correo y ejecuta:
-- insert into admins(user_id) select id from auth.users where email = 'tucorreo@ejemplo.com';
