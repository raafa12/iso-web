-- Apertura de los básicos (17 dic 2026): activa los clásicos y añade el pack de 2 camisetas por 35 €.
-- Ejecutar una vez en Supabase → SQL Editor (sustituye a place_order; lo demás queda igual).
-- Pack: cada 2 camisetas básicas (iso-classic-tee-*) van a 17,50 € cada una. Se recorren las líneas en orden,
-- igual que packDiscount() en src/lib/shop.ts, para que el total de la web y el de aquí coincidan.

update public.shop_products set active = true where product_id like 'iso-classic-%';

create or replace function public.place_order(p_items jsonb, p_customer jsonb, p_payment text, p_vip jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  cfg      public.presale_config;
  it       jsonb;
  need     record;
  ps       public.presale_stock;
  sp       public.shop_products;
  qty      int;
  size_    text;
  pid      text;
  lines    jsonb := '[]'::jsonb;
  subtotal int := 0;
  ship     int := 0;
  presale  boolean := false;
  new_code text;
  vip      boolean := public.vip_ok(p_vip);
  pct      int := 0;
  price    int;
  dlv      text;
  tees     int := 0;
  pack_left int := 0;
  k        int;
begin
  select * into cfg from public.presale_config where id = 1;
  if vip then pct := coalesce(cfg.vip_discount_pct, 0); end if;
  if p_payment not in ('bizum', 'paypal', 'contrarreembolso', 'tarjeta') then
    return jsonb_build_object('ok', false, 'error', 'payment');
  end if;
  if coalesce(trim(p_customer->>'name'), '') = ''
     or coalesce(trim(p_customer->>'email'), '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     or coalesce(trim(p_customer->>'address'), '') = '' or coalesce(trim(p_customer->>'city'), '') = ''
     or coalesce(trim(p_customer->>'postal_code'), '') !~ '^[0-9]{5}$' then
    return jsonb_build_object('ok', false, 'error', 'customer');
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 20 then
    return jsonb_build_object('ok', false, 'error', 'items');
  end if;

  -- 1) Preventa: ventana abierta y stock suficiente (filas bloqueadas para no vender de más)
  for need in
    select x->>'product_id' as pid, sum((x->>'qty')::int) as q
    from jsonb_array_elements(p_items) x
    where exists (select 1 from public.presale_stock s where s.product_id = x->>'product_id')
    group by 1
  loop
    presale := true;
    if now() < cfg.open_at then return jsonb_build_object('ok', false, 'error', 'not_open'); end if;
    if now() >= cfg.close_at then return jsonb_build_object('ok', false, 'error', 'closed'); end if;
    select * into ps from public.presale_stock where product_id = need.pid for update;
    if need.q < 1 or need.q > 5 then return jsonb_build_object('ok', false, 'error', 'qty'); end if;
    if ps.stock < need.q then
      return jsonb_build_object('ok', false, 'error', 'stock', 'product_id', need.pid, 'stock', ps.stock);
    end if;
  end loop;

  -- Pack básicos: unidades de camiseta básica que entran en pares (2 por 35 €)
  select coalesce(sum((x->>'qty')::int), 0) into tees
  from jsonb_array_elements(p_items) x where x->>'product_id' like 'iso-classic-tee%';
  pack_left := (tees / 2) * 2;

  -- 2) Líneas del pedido con el precio de la base de datos
  for it in select * from jsonb_array_elements(p_items) loop
    pid := it->>'product_id';
    qty := (it->>'qty')::int;
    size_ := it->>'size';
    if qty is null or qty < 1 or qty > 20 then return jsonb_build_object('ok', false, 'error', 'qty'); end if;

    select * into ps from public.presale_stock where product_id = pid;
    if found then
      if not (size_ = any(ps.sizes)) then return jsonb_build_object('ok', false, 'error', 'size'); end if;
      update public.presale_stock set stock = stock - qty where product_id = pid;
      -- Lista prioritaria: precio rebajado durante las primeras horas (sin límite de unidades)
      price := round(ps.price_cents * (100 - pct) / 100.0)::int;
      lines := lines || jsonb_build_object('product_id', pid, 'name', ps.name, 'size', size_, 'qty', qty,
                                           'price_cents', price, 'presale', true, 'lista', vip);
      subtotal := subtotal + price * qty;
    else
      select * into sp from public.shop_products where product_id = pid and active;
      if not found then return jsonb_build_object('ok', false, 'error', 'product'); end if;
      if not (size_ = any(sp.sizes)) then return jsonb_build_object('ok', false, 'error', 'size'); end if;
      k := 0;
      if pid like 'iso-classic-tee%' and pack_left > 0 then
        k := least(qty, pack_left);
        pack_left := pack_left - k;
        lines := lines || jsonb_build_object('product_id', pid, 'name', sp.name || ' · pack 2x35', 'size', size_, 'qty', k,
                                             'price_cents', least(sp.price_cents, 1750), 'presale', false, 'pack', true);
        subtotal := subtotal + least(sp.price_cents, 1750) * k;
      end if;
      if qty - k > 0 then
        lines := lines || jsonb_build_object('product_id', pid, 'name', sp.name, 'size', size_, 'qty', qty - k,
                                             'price_cents', sp.price_cents, 'presale', false);
        subtotal := subtotal + sp.price_cents * (qty - k);
      end if;
    end if;
  end loop;

  -- 3) Envío: gratis en Santander (CP 39001–39012, en mano).
  --    Resto: recogida gratis en Santander, punto de recogida InPost 3,99 € o a domicilio 4,99 €
  if trim(p_customer->>'postal_code') ~ '^390(0[1-9]|1[0-2])$' then
    ship := 0; dlv := 'mano';
  elsif p_customer->>'delivery' = 'recogida' then
    ship := 0; dlv := 'recogida';   -- lo recoge gratis en Santander (quedamos por WhatsApp)
  elsif p_customer->>'delivery' = 'punto' then
    ship := 399; dlv := 'punto';
  else
    ship := 499; dlv := 'domicilio';
  end if;

  new_code := 'ISO-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));
  insert into public.orders (code, name, email, phone, address, city, postal_code, notes, payment,
                             items, has_presale, shipping_cents, total_cents, delivery)
  values (new_code, trim(p_customer->>'name'), trim(p_customer->>'email'), nullif(trim(p_customer->>'phone'), ''),
          trim(p_customer->>'address'), trim(p_customer->>'city'), trim(p_customer->>'postal_code'),
          nullif(trim(p_customer->>'notes'), ''), p_payment, lines, presale, ship, subtotal + ship, dlv);

  return jsonb_build_object('ok', true, 'code', new_code, 'shipping_cents', ship,
                            'total_cents', subtotal + ship, 'items', lines, 'delivery', dlv);
end;
$$;
revoke all on function public.place_order(jsonb, jsonb, text, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb, text, jsonb) to anon, authenticated, service_role;

-- Comprobación: precios y estado de los básicos
select product_id, active, price_cents, sizes from public.shop_products where product_id like 'iso-classic-%' order by product_id;
