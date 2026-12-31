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
alter table public.cash_moves add column if not exists source text; -- de dónde sale: bizum, tarjeta, contrarreembolso u otro
alter table public.cash_moves enable row level security;

-- Los movimientos se apuntan desde /pedidos (Números → Caja); no se guardan importes en el repo (es público).

select day, concept, who, amount_cents / 100.0 as euros from public.cash_moves order by day, id;
