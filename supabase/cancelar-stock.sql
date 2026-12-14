-- Cancelar un pedido devuelve SIEMPRE sus unidades al stock del drop.
-- Antes el stock no podía pasar de "initial": si habíais subido el stock a mano sin tocar "initial",
-- al cancelar se perdían unidades. Ejecutar una vez en Supabase → SQL Editor.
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
    end if;
  end loop;
  update public.orders set status = 'cancelado' where id = o.id;
  return 'Cancelado' || case when o.has_presale then ' y stock de preventa devuelto' else '' end;
end;
$$;
revoke all on function public.cancel_order(text) from public, anon, authenticated;
grant execute on function public.cancel_order(text) to service_role;

-- Comprobación: stock actual frente a lo vendido (pedidos no cancelados)
select s.product_id, s.initial, s.stock,
       coalesce(sum((it->>'qty')::int) filter (where o.status <> 'cancelado'), 0) as vendidas,
       s.stock + coalesce(sum((it->>'qty')::int) filter (where o.status <> 'cancelado'), 0) as stock_mas_vendidas
from public.presale_stock s
left join public.orders o on o.has_presale
left join lateral jsonb_array_elements(o.items) it on (it->>'product_id') = s.product_id
group by s.product_id, s.initial, s.stock
order by s.product_id;
