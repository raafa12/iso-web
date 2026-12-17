-- Sudaderas básicas también en 2XL (la web ya la ofrece). Ejecutar una vez en Supabase → SQL Editor.
update public.shop_products
  set sizes = array['S','M','L','XL','2XL']
  where product_id like 'iso-classic-hoodie-%';

select product_id, sizes from public.shop_products where product_id like 'iso-classic-hoodie-%' order by product_id;
