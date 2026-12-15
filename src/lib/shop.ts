// Todo lo que comparten el carrito, la preventa y la tienda a la hora de cobrar.
import { PRESALE } from "../data/isolation-drop";

export type Payment = "tarjeta" | "bizum" | "paypal" | "contrarreembolso";

export const SUPABASE_URL = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
export const SUPABASE_ANON_KEY = import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined;
export const SB_HEADERS = {
  apikey: SUPABASE_ANON_KEY ?? "",
  Authorization: `Bearer ${SUPABASE_ANON_KEY ?? ""}`,
  "Content-Type": "application/json",
};

export const WHATSAPP = "34690342138";
// La opción de tarjeta solo aparece cuando Stripe está configurado (PUBLIC_STRIPE_ENABLED=1 en Netlify)
export const STRIPE_ENABLED = import.meta.env.PUBLIC_STRIPE_ENABLED === "1";
// Clásicos (camisetas y sudaderas con el logo): se ven siempre y se pueden comprar desde CLASSICS_OPEN_AT
// (bajo pedido, con los mismos envíos y plazos que el drop). En Supabase tienen que estar active = true.
export const CLASSICS_OPEN_AT = Date.parse("2099-01-01T00:00:00+01:00");  // apertura manual: se cambia cuando Rafa lo diga
declare const __BUILD_TIME__: number;
// Primera pintura = lo que había al generar la web; después de montar, la hora real (ver liveClassics)
let classicsLive = __BUILD_TIME__ >= CLASSICS_OPEN_AT;
export const classicsOnSale = () => classicsLive;
// Lo llaman las páginas al montar (y cada minuto): abre los básicos a la hora exacta sin recargar
export const refreshClassics = () => {
  const was = classicsLive;
  classicsLive = Date.now() >= CLASSICS_OPEN_AT || (typeof location !== "undefined" && /[?&]basicos\b/.test(location.search));
  return was !== classicsLive;
};
export const CLASSICS_ON_SALE = classicsLive; // valor al cargar (para listas que no se repintan)
export const isClassic = (id: string) => id.startsWith("iso-classic");
// Excepciones que sí se pueden comprar aunque los clásicos estén parados (pruebas)
export const CLASSICS_TEST_IDS: string[] = [];
// ¿Esta prenda se puede comprar ahora? (las variantes "-mono" cuentan como su prenda)
export const canBuy = (id: string) =>
  classicsOnSale() || !isClassic(id) || CLASSICS_TEST_IDS.includes(id.replace(/-mono$/, ""));
export const PAYPAL_URL = "https://www.paypal.biz/isoweares";
export const BIZUM_PHONE = PRESALE.bizumPhone; // único sitio donde va el teléfono del Bizum
export const SHIPPING_CENTS = PRESALE.shippingCents;
export const MAX_PER_ITEM = 5;

export const PAY_LABEL: Record<Payment, string> = { tarjeta: "tarjeta / Apple Pay", bizum: "Bizum", paypal: "PayPal", contrarreembolso: "contrarreembolso" };

// 25 € en vez de 25,00 €; con céntimos se muestran (4,99 €)
export const eur = (c: number) => (c / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: c % 100 ? 2 : 0 });
// Santander (municipio): CP 39001–39012 → envío gratis
export const isSantander = (cp: string) => /^390(0[1-9]|1[0-2])$/.test(cp.trim());
// Fuera de Santander se elige: recogerlo gratis en Santander, punto de recogida InPost o a domicilio
export type Delivery = "recogida" | "punto" | "domicilio";
export const DELIVERY: Record<Delivery, { cents: number; title: string; sub: string }> = {
  recogida: { cents: 0, title: "Recogida en Santander", sub: "Te contactamos cuando esté listo para decirte cómo" },
  punto: { cents: PRESALE.pickupCents, title: "Punto InPost", sub: "Lo recoges en una tienda o taquilla InPost cerca de tu casa" },
  domicilio: { cents: SHIPPING_CENTS, title: "A domicilio", sub: "Te llega a casa" },
};
export const DEFAULT_DELIVERY: Delivery = "punto";
export const shippingFor = (cp: string, d: Delivery = "domicilio") =>
  cp.trim().length === 5 && !isSantander(cp) ? DELIVERY[d].cents : 0;
// Lo que se guarda en el pedido: "mano" (Santander), "recogida", "punto" o "domicilio"
export const deliveryOf = (cp: string, d: Delivery) => (isSantander(cp) ? "mano" : d);
export const prettyPhone = (p: string) => p.replace(/\D/g, "").replace(/^(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3");
export const isPresaleId = (id: string) => id.startsWith("isolation-");
export const isDemo = () => typeof location !== "undefined" && new URLSearchParams(location.search).has("demo");

export const ORDER_ERRORS: Record<string, string> = {
  not_open: "El drop todavía no está disponible. Sale el 14 de diciembre a las 20:00.",
  closed: "El drop ya ha terminado.",
  stock: "Se han agotado las unidades de una prenda de tu carrito. Baja la cantidad e inténtalo de nuevo.",
  customer: "Revisa tus datos: falta alguno o el email no es válido.",
  size: "Hay una talla que no está disponible para esa prenda.",
  product: "Hay una prenda que ya no está a la venta.",
  qty: `Máximo ${MAX_PER_ITEM} unidades por prenda del drop.`,
};
