// Unidades que quedan de cada prenda del drop (Supabase, lectura pública). Una sola petición por página.
import { SUPABASE_URL, SB_HEADERS } from "./shop";

let cache: Promise<Record<string, number>> | null = null;
export function dropStock(): Promise<Record<string, number>> {
  if (!cache) {
    cache = (SUPABASE_URL
      ? fetch(`${SUPABASE_URL}/rest/v1/presale_stock?select=product_id,stock`, { headers: SB_HEADERS })
          .then((r) => (r.ok ? r.json() : []))
          .then((rows: { product_id: string; stock: number }[]) => Object.fromEntries(rows.map((r) => [r.product_id, r.stock])))
      : Promise.resolve({})
    ).catch(() => ({}));
  }
  return cache;
}

// Mismos textos que en la página del drop
export function stockText(left: number | undefined): string {
  if (left === 0) return "Agotado";
  if (left == null || left > 15) return "Unidades limitadas";
  if (left > 10) return "Quedan pocas unidades";
  if (left > 5) return "Últimas unidades";
  return left === 1 ? "¡Solo queda una!" : `Últimas ${left} unidades`;
}
// Barra: lo que queda sobre las 25 de cada prenda, un poco más corta para que se note la prisa
// (y aún más corta en las que ya van por "Quedan pocas" / "Últimas unidades", 15 o menos)
export const stockPct = (left: number | undefined) =>
  left == null ? 100 : Math.max(4, Math.min(100, (left / 25) * 100 * (left <= 15 ? 0.55 : 0.7)));
