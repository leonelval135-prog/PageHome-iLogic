# Cuspide — Marketplace deportivo con Supabase

Tienda online (HTML + CSS + JS vanilla) con cuentas, carrito, checkout, pedidos y **panel de vendedores**.

## Puesta en marcha (5 minutos)
1. En Supabase abre **SQL Editor → New query**, pega todo `supabase/schema.sql` y pulsa **Run**.
   Crea las tablas, las políticas de seguridad (RLS), las funciones del servidor, el bucket `product-images` y 12 productos de demostración.
2. **Authentication → Providers → Email**: para entrar al instante tras registrarte, desactiva *Confirm email*
   (si lo dejas activo, el usuario debe confirmar su correo antes de iniciar sesión).
3. Las credenciales ya están en `js/config.js`. Abre `index.html` (mejor con un servidor local: `npx serve .` o la extensión Live Server).

Sin credenciales o sin internet la tienda arranca en **modo demo** (datos locales, sin cuentas reales).

## Estructura
```
index.html
css/   cuspide (identidad y tema deportivo) · base · layout · catalog · responsive · account · auth · seller · extras
js/    config · supabase (API) · data (demo) · utils · store · cart · catalog · ui · events
       account · checkout · auth · seller · detail · fx · app (arranque)
supabase/schema.sql
```
Los scripts son clásicos (sin módulos) y comparten variables globales; el orden de `<script>` en `index.html` importa.

## Qué incluye
- **Compradores:** registro/login, catálogo con filtros, detalle de producto, lista de deseos, carrito con cupones (`DESCUENTO10`, `BIENVENIDO`), checkout de 3 pasos con tarjeta animada, pedidos con rastreo, direcciones y perfil con foto.
- **Vendedores:** *Vender* → abrir tienda → publicar productos con foto (Storage), vista previa en vivo, editar, pausar, borrar, ventas e ingresos, y cambiar el estado del envío de cada pedido.
- **Seguridad:** la compra la valida el servidor (`place_order`: precios, existencias, cupón y estado de cuenta); un vendedor solo edita lo suyo; nadie puede cambiarse el estado de cuenta ni modificar rating/ventas.
- **Moderación:** estados `active · suspended · banned · deactivated` con aviso en tiempo real. Para ser admin y moderar, en el SQL Editor:
```sql
update profiles set is_admin = true where id = '<tu-uuid>';
-- desde tu sesión de admin (o como postgres): suspender 7 días / banear
select admin_set_status('<uuid-usuario>', 'suspended', 'Motivo', now() + interval '7 days');
select admin_set_status('<uuid-usuario>', 'banned', 'Motivo');
select admin_set_status('<uuid-usuario>', 'active');
```

## Importante
- **Los pagos son una simulación**: no se cobra nada ni se guardan datos de tarjeta. Para cobrar de verdad integra Stripe o Mercado Pago con una Edge Function de Supabase.
- La clave `anon` es pública por diseño; no pongas nunca la `service_role` en el front.
- Cambia `SUPPORT_EMAIL` en `js/config.js` y sustituye los términos y condiciones de demostración por los tuyos.
