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
export const CLASSICS_OPEN_AT = Date.parse("2026-12-17T00:00:00+01:00");  // abiertos el 17 dic 2026 (apertura manual)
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
export const isClassicTee = (id: string) => id.startsWith("iso-classic-tee");

// Pack básicos: cada 2 camisetas básicas, 35 € (17,50 € cada una). Mismo cálculo que place_order en Supabase:
// se recorren las líneas en orden y las primeras unidades (en pares) van a 17,50 €.
export const PACK_TEE_CENTS = 1750;
export const PACK_LABEL = "Pack 2 camisetas básicas por 35 €";
export function packDiscount(lines: { id: string; price: number; qty: number }[]) {
  const tees = lines.filter((l) => isClassicTee(l.id)).reduce((n, l) => n + l.qty, 0);
  let left = Math.floor(tees / 2) * 2, off = 0;
  for (const l of lines) {
    if (!isClassicTee(l.id) || left <= 0) continue;
    const k = Math.min(left, l.qty);
    off += k * Math.max(0, l.price - PACK_TEE_CENTS);
    left -= k;
  }
  return off;
}

// Básicos y Navidad (dic 2026), según el stock que hay (tallas que llegan antes de Navidad):
// camiseta negra XS–XL, blanca S–XL (XS no hay), gris M/L, sudadera gris M/L/XL, negra M/L. El resto sale desde el 28 dic.
// (Mismo dato en netlify/lib/order-mail.js → classicEarly y en src/pages/pedidos.astro → late)
export const XMAS_LAST_DAY = "21 dic";
export const XMAS_EARLY_SIZES: Record<string, string[]> = {
  "tee-black": ["XS", "S", "M", "L", "XL"], "tee-white": ["S", "M", "L", "XL"], "tee-grey": ["M", "L"],
  "hoodie-grey": ["M", "L", "XL"], "hoodie-black": ["M", "L"],
};
// Stock real (tabla classic_stock en Supabase, lo carga src/lib/classicStock.ts). Hasta que llega, la tabla de arriba.
// Una talla "hay" si tiene unidades (o stock sin límite); cada pedido descuenta y la web cambia sola el aviso.
export const classicKey = (id: string) => id.replace("iso-classic-", "").replace(/-mono$/, "");
let LIVE: Record<string, number | null> | null = null;
export const setClassicStock = (rows: { item: string; size: string; stock: number | null }[]) => {
  LIVE = Object.fromEntries(rows.map((r) => [`${r.item}/${r.size}`, r.stock]));
};
const earlySizes = (id: string): string[] => {
  const k = classicKey(id);
  if (!LIVE) return XMAS_EARLY_SIZES[k] ?? [];
  return ["XS", "S", "M", "L", "XL", "2XL"].filter((z) => {
    const v = LIVE![`${k}/${z}`];
    return v === null || (typeof v === "number" && v > 0);
  });
};
const hoodieEarly = earlySizes;
export const classicBeforeXmas = (id: string, size?: string) =>
  size ? earlySizes(id).includes(size) : earlySizes(id).length > 0;
// Aviso al elegir talla en la ficha: "antes" / "después" de Navidad (null cuando ya no aplica)
export function classicSizeXmas(id: string, size: string, now = Date.now()): { early: boolean; text: string } | null {
  if (now >= Date.parse("2026-12-24T00:00:00+01:00")) return null;
  const early = classicBeforeXmas(id, size);
  if (!early) return { early, text: "Llega después de Navidad" };
  return { early, text: now >= Date.parse("2026-12-21T00:00:00+01:00") ? "Llega antes de Navidad en Santander" : "Llega antes de Navidad" };
}
export const classicEtaText = (id: string) =>
  hoodieEarly(id).length
      ? `En ${hoodieEarly(id).join(", ").replace(/, ([^,]*)$/, " y $1")} te llega antes de Navidad si ${isClassicTee(id) ? "lo" : "la"} pides antes del ${XMAS_LAST_DAY} (en Santander, hasta el 23). El resto de tallas sale a partir del 28 de diciembre.`
      : "La preparamos bajo pedido y sale a partir del 28 de diciembre.";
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
