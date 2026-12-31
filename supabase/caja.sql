-- Caja de ISO: lo que ya os habéis cobrado (repartido) del dinero de la web.
-- "En caja" en /pedidos = cobrado en la web − estos movimientos.
-- Solo la lee y escribe la función de /pedidos (service role): RLS activado y sin políticas.
create table if not exists public.cash_moves (
  id bigserial primary key,
  day date not null default current_date,
  concept text not null,
  who text,
  amount_cents integer not null check (amount_cents > 0),
  created_at timestamptz not null default now()
);
alter table public.cash_moves enable row level security;

-- Lo cobrado el 16 dic 2026 (Tricount)
insert into public.cash_moves (day, concept, who, amount_cents)
select * from (values
  (date '2026-12-16', 'Contrarreembolso 48 h del drop + Peña', 'Mario', 11897),
  (date '2026-12-16', 'Tarjeta 48 h del drop', 'Rafa', 72992),
  (date '2026-12-16', 'Bizum 48 h del drop', 'Mario', 27388)
) as v(day, concept, who, amount_cents)
where not exists (select 1 from public.cash_moves);

select day, concept, who, amount_cents / 100.0 as euros from public.cash_moves order by day, id;
