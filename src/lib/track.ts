// Píxel de Meta (Instagram/Facebook): solo se carga si la visita acepta las cookies
// (aviso en src/components/CookieBanner.astro). Sin aceptar, track() no hace nada.
// El ID del píxel es público (sale en el código de cualquier web que lo use).
export const META_PIXEL_ID = "1069753469485284";

type Ev = "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase";
interface Data { ids: string[]; value_cents?: number; num?: number; code?: string }

export function track(ev: Ev, d: Data) {
  try {
    const fbq = (window as any).fbq;
    if (!fbq) return;
    const params: Record<string, unknown> = { content_ids: d.ids, content_type: "product", currency: "EUR" };
    if (d.value_cents != null) params.value = Math.round(d.value_cents) / 100;
    if (d.num != null) params.num_items = d.num;
    // eventID: si algún día se añade la API de conversiones, Meta no cuenta la compra dos veces
    fbq("track", ev, params, d.code ? { eventID: `${d.code}-${ev}` } : undefined);
  } catch {}
}

// Pago con tarjeta / Apple Pay: la compra se cuenta en /pago?estado=ok (cuando Stripe confirma)
const PENDING = "iso_pending_purchase";
export function rememberPurchase(d: Data) {
  try { localStorage.setItem(PENDING, JSON.stringify(d)); } catch {}
}
