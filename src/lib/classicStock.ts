// Stock de los básicos (Supabase, lectura pública): una petición por página.
// Al llegar, la web cambia sola el aviso "Llega antes / después de Navidad" de cada talla.
import { useEffect, useState } from "react";
import { SUPABASE_URL, SB_HEADERS, setClassicStock } from "./shop";

type Row = { item: string; size: string; stock: number | null };
let cache: Promise<boolean> | null = null;
export function loadClassicStock(): Promise<boolean> {
  if (!cache) {
    cache = (SUPABASE_URL
      ? fetch(`${SUPABASE_URL}/rest/v1/classic_stock?select=item,size,stock`, { headers: SB_HEADERS })
          .then((r) => (r.ok ? r.json() : null))
          .then((rows: Row[] | null) => {
            if (!rows || !rows.length) return false; // sin tabla todavía: se queda la lista fija de shop.ts
            setClassicStock(rows);
            return true;
          })
      : Promise.resolve(false)
    ).catch(() => false);
  }
  return cache;
}

// Vuelve a pintar el componente cuando llega el stock
export function useClassicStock(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let on = true;
    loadClassicStock().then((ok) => on && ok && setReady(true));
    return () => { on = false; };
  }, []);
  return ready;
}
