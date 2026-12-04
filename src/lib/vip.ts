// Lista prioritaria: quien entra con el enlace personal del correo ve (y paga) un 20% menos
// durante las primeras horas de la preventa. El precio de verdad lo decide la base de datos
// (public.place_order comprueba la firma); esto solo es para enseñarlo bien en la web.
import { PRESALE } from "../data/isolation-drop";

export const VIP_HOURS = 24;
export const VIP_DISCOUNT_PCT = 20; // −20% en todo el drop (la base de datos usa presale_config.vip_discount_pct)
const KEY = "iso_vip";

type Vip = { e: string; t: string };

// Guarda el enlace personal (?vip=email-en-base64.firma) para el resto de la visita y del día
export function captureVip() {
  try {
    const q = new URLSearchParams(location.search).get("vip");
    if (!q) return;
    const [e64, t] = q.split(".");
    const e = atob(e64.replace(/-/g, "+").replace(/_/g, "/"));
    if (e.includes("@") && /^[0-9a-f]{32}$/.test(t)) localStorage.setItem(KEY, JSON.stringify({ e, t }));
  } catch {}
}

function stored(): Vip | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v && v.e && v.t ? v : null;
  } catch {
    return null;
  }
}

export function vipWindow(now = Date.now()) {
  const open = Date.parse(PRESALE.open);
  return now >= open && now < open + VIP_HOURS * 3600e3;
}

// Lo que se manda al hacer el pedido (null fuera de plazo o sin enlace)
export function vipParam(): Vip | null {
  if (typeof window === "undefined" || !vipWindow()) return null;
  return stored();
}
// Vista de prueba: ?demo&lista enseña los precios como los ve quien entra desde la lista prioritaria
const demoList = () =>
  typeof location !== "undefined" && /[?&]demo\b/.test(location.search) && /[?&]lista\b/.test(location.search);
export const vipActive = () => demoList() || !!vipParam();

const isDrop = (id: string) => id.startsWith("isolation-");
// Igual que en la base de datos: 24,99 → 19,99 y 39,99 → 31,99
export const vipCents = (cents: number) => Math.round((cents * (100 - VIP_DISCOUNT_PCT)) / 100);
export const listPrice = (id: string, cents: number) => (isDrop(id) && vipActive() ? vipCents(cents) : cents);
