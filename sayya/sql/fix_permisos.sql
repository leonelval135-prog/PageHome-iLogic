-- SAYYA · Corrige "permiso denegado" al publicar productos.
-- Ejecuta en Supabase > SQL Editor > Run. Es seguro correrlo varias veces.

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
