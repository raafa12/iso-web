-- Stock de los básicos (17 dic 2026). Ejecutar una vez en Supabase → SQL Editor.
-- · Tabla classic_stock: unidades por prenda (tee-black, tee-white, tee-grey, hoodie-black, hoodie-grey) y talla.
--   El logo da igual (clásico o de un color sale de la misma prenda lisa).
-- · Cada pedido descuenta lo que hay; si no queda, esa línea va bajo pedido ("sale desde el 28 dic").
--   La web lo lee y cambia sola el aviso "Llega antes / después de Navidad".
-- · Cancelar un pedido devuelve esas unidades.
-- · Las unidades se cambian desde /pedidos → Números → Stock de básicos.

create table if not exists public.classic_stock (
  item text not null,
  size text not null,
  stock int check (stock is null or stock >= 0),   -- null = sin límite (siempre "antes de Navidad")
  updated_at timestamptz not null default now(),
  primary key (item, size)
);
alter table public.classic_stock enable row level security;
drop policy if exists "classic_stock lectura" on public.classic_stock;
create policy "classic_stock lectura" on public.classic_stock for select to anon, authenticated using (true);
grant select on public.classic_stock to anon, authenticated;

-- Stock de partida (17 dic): lo que hay + el pedido de Billingham que llega el martes 22, menos lo del drop.
-- Se pueden cambiar luego en /pedidos → Números → Stock de básicos.
insert into public.classic_stock (item, size, stock) values
  ('tee-black', 'XS', 4), ('tee-black', 'S', 8), ('tee-black', 'M', 21), ('tee-black', 'L', 12), ('tee-black', 'XL', 5),
  ('tee-white', 'XS', 0), ('tee-white', 'S', 4), ('tee-white', 'M', 5), ('tee-white', 'L', 10), ('tee-white', 'XL', 5),
  ('tee-grey', 'XS', 0), ('tee-grey', 'S', 0), ('tee-grey', 'M', 1), ('tee-grey', 'L', 3), ('tee-grey', 'XL', 0),
  ('hoodie-grey', 'S', 0), ('hoodie-grey', 'M', 3), ('hoodie-grey', 'L', 4), ('hoodie-grey', 'XL', 3), ('hoodie-grey', '2XL', 0),
  ('hoodie-black', 'S', 0), ('hoodie-black', 'M', 2), ('hoodie-black', 'L', 2), ('hoodie-black', 'XL', 0), ('hoodie-black', '2XL', 0)
on conflict (item, size) do nothing;

-- Las prendas de pedidos de básicos ya hechos (no cancelados) se descuentan una sola vez del stock de partida
create table if not exists public.classic_stock_seeded (at timestamptz default now());
alter table public.classic_stock_seeded enable row level security;  -- solo uso interno: sin políticas, nadie la lee desde la web
do $seed$
begin
  if not exists (select 1 from public.classic_stock_seeded) then
    update public.classic_stock c set stock = greatest(c.stock - v.n, 0)
    from (
      select regexp_replace(replace(it->>'product_id', 'iso-classic-', ''), '-mono$', '') as item, it->>'size' as size,
             sum((it->>'qty')::int) as n
      from public.orders o, jsonb_array_elements(o.items) it
      where o.status <> 'cancelado' and not coalesce((it->>'presale')::boolean, false) and not (it ? 'early')
      group by 1, 2
    ) v
    where c.item = v.item and c.size = v.size and c.stock is not null;
    insert into public.classic_stock_seeded default values;
  end if;
end
$seed$;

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
  ckey     text;
  cs       public.classic_stock;
  early    boolean;
  taken    int;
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
      -- Stock de básicos: si hay unidades de esa prenda y talla, sale de ahí (llega antes de Navidad) y se descuenta;
      -- si no, se hace bajo pedido (sale desde el 28 dic). stock null = sin límite.
      ckey := regexp_replace(replace(pid, 'iso-classic-', ''), '-mono$', '');
      select * into cs from public.classic_stock where item = ckey and size = size_ for update;
      taken := 0;
      if not found then early := false;
      elsif cs.stock is null then early := true;
      elsif cs.stock >= qty then
        early := true; taken := qty;
        update public.classic_stock set stock = stock - qty, updated_at = now() where item = ckey and size = size_;
      else early := false;
      end if;
      k := 0;
      if pid like 'iso-classic-tee%' and pack_left > 0 then
        k := least(qty, pack_left);
        pack_left := pack_left - k;
        lines := lines || jsonb_build_object('product_id', pid, 'name', sp.name || ' · pack 2x35', 'size', size_, 'qty', k,
                                             'price_cents', least(sp.price_cents, 1750), 'presale', false, 'pack', true,
                                             'early', early, 'taken', case when taken > 0 then k else 0 end);
        subtotal := subtotal + least(sp.price_cents, 1750) * k;
      end if;
      if qty - k > 0 then
        lines := lines || jsonb_build_object('product_id', pid, 'name', sp.name, 'size', size_, 'qty', qty - k,
                                             'price_cents', sp.price_cents, 'presale', false,
                                             'early', early, 'taken', case when taken > 0 then qty - k else 0 end);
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


-- Cancelar devuelve las unidades del drop y las de básicos que salieron del stock
create or replace function public.cancel_order(p_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  o  public.orders;
  it jsonb;
begin
  select * into o from public.orders where code = p_code for update;
  if not found then return 'No existe ese pedido'; end if;
  if o.status = 'cancelado' then return 'Ya estaba cancelado'; end if;
  for it in select * from jsonb_array_elements(o.items) loop
    if (it->>'presale')::boolean then
      update public.presale_stock set stock = stock + (it->>'qty')::int
      where product_id = it->>'product_id';
    elsif coalesce((it->>'taken')::int, 0) > 0 then
      update public.classic_stock set stock = stock + (it->>'taken')::int, updated_at = now()
      where item = regexp_replace(replace(it->>'product_id', 'iso-classic-', ''), '-mono$', '') and size = it->>'size'
        and stock is not null;
    end if;
  end loop;
  update public.orders set status = 'cancelado' where id = o.id;
  return 'Cancelado y stock devuelto';
end;
$$;
revoke all on function public.cancel_order(text) from public, anon, authenticated;
grant execute on function public.cancel_order(text) to service_role;

-- Comprobación
select item, size, stock from public.classic_stock order by item, array_position(array['XS','S','M','L','XL','2XL'], size);
