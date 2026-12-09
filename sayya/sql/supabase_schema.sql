-- SAYYA · Ejecuta esto en Supabase > SQL Editor
create table products(
  id uuid primary key default gen_random_uuid(),
  name text not null, category text not null, subtitle text,
  price numeric not null, old_price numeric, discount int default 0,
  rating numeric default 5, reviews int default 0,
  image_url text, sizes text[] default '{S,M,L,XL}',
  stock int default 50, active boolean default true
);
create table orders(
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users, name text, email text, phone text,
  address text, city text, zip text, payment text,
  subtotal numeric, shipping numeric, total numeric,
  status text default 'Pendiente', created_at timestamptz default now()
);
create table order_items(
  id bigserial primary key,
  order_id uuid references orders on delete cascade,
  product_id uuid references products, name text, size text, qty int, price numeric
);

alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
create policy "productos públicos" on products for select using (active);
create policy "mis pedidos" on orders for select using (user_id = auth.uid());
create policy "mis artículos" on order_items for select
  using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));

-- Crea el pedido calculando precios en el servidor (el cliente no puede alterarlos)
create function create_order(items jsonb, ship jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare oid uuid; sub numeric := 0; shp numeric; r record; p products;
begin
  for r in select * from jsonb_to_recordset(items) as x(id uuid, size text, qty int) loop
    select * into p from products where id = r.id and active;
    if not found or r.qty < 1 or p.stock < r.qty then raise exception 'Producto no disponible'; end if;
    sub := sub + p.price * r.qty;
  end loop;
  shp := case when sub >= 1499 then 0 else 149 end;
  insert into orders(user_id,name,email,phone,address,city,zip,payment,subtotal,shipping,total)
  values (auth.uid(), ship->>'name', ship->>'email', ship->>'phone', ship->>'address',
          ship->>'city', ship->>'zip', ship->>'payment', sub, shp, sub + shp) returning id into oid;
  for r in select * from jsonb_to_recordset(items) as x(id uuid, size text, qty int) loop
    select * into p from products where id = r.id;
    insert into order_items(order_id,product_id,name,size,qty,price) values (oid,p.id,p.name,r.size,r.qty,p.price);
    update products set stock = stock - r.qty where id = p.id;
  end loop;
  return oid;
end $$;

-- Seguimiento de pedido (id + correo)
create function track_order(oid uuid, mail text) returns table(status text, total numeric, created_at timestamptz)
language sql security definer set search_path = public as $$
  select status, total, created_at from orders where id = oid and lower(email) = lower(mail);
$$;
grant execute on function create_order, track_order to anon, authenticated;

-- Después ejecuta sql/admin_setup.sql (panel de administración, fotos y permisos).
