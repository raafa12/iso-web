// Plazo de entrega que se enseña al elegir talla (y color en los básicos), y en el carrito.
// Hasta REYES_UNTIL, las combinaciones de REYES llegan antes de Reyes; el resto, en 5 a 7 días.
// Misma tabla en netlify/lib/order-mail.js (correo de pedido recibido): si cambias una, cambia la otra.
export const REYES_UNTIL = Date.parse("2027-01-05T00:00:00+01:00");
const SL = ["S", "M", "L", "XL"];
const REYES: Record<string, string[]> = {
  drop: SL, // todo el drop (camisetas y sudadera)
  "iso-classic-tee-black": SL,
  "iso-classic-tee-white": SL,
  "iso-classic-tee-grey": ["M"],
  "iso-classic-hoodie-black": SL,
  "iso-classic-hoodie-grey": ["M", "L", "XL"],
};
export const ETA_REYES = "Te llega antes de Reyes en Santander, antes del miércoles 6 de enero";
export const ETA_NORMAL = "Te llega de 5 a 7 días, en Santander y fuera";
export const ETA_FUERA = "Fuera de Santander, de 5 a 7 días";

const base = (id: string) => id.replace(/-mono$/, "");
export function arrivesBeforeReyes(id: string, size: string, now = Date.now()): boolean {
  if (now >= REYES_UNTIL) return false;
  const key = base(id).startsWith("isolation-") ? "drop" : base(id);
  return (REYES[key] ?? []).includes(size);
}
export function etaText(id: string, size: string, now = Date.now()): string {
  return arrivesBeforeReyes(id, size, now) ? ETA_REYES : ETA_NORMAL;
}
