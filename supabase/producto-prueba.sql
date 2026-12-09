-- Producto de prueba (1 €) para /test-pedido. No toca el stock del drop.
insert into public.shop_products (product_id, name, price_cents, sizes, active)
values ('iso-test', 'Prueba ISO', 100, array['U'], true)
on conflict (product_id) do update set active = true;

-- Al terminar las pruebas, ejecutar esto para desactivarlo:
-- update public.shop_products set active = false where product_id = 'iso-test';
