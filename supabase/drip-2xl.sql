-- Drip Hoodie también en 2XL. Ejecutar una vez en Supabase → SQL Editor.
update public.presale_stock
  set sizes = array['S','M','L','XL','2XL']
  where product_id = 'isolation-drip-hoodie';
select product_id, sizes, stock from public.presale_stock where product_id = 'isolation-drip-hoodie';
