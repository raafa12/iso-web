// Correo "La preventa está abierta" + envío a toda la lista.

import { createHmac } from 'node:crypto';
import { SITE, sb, layout, sendEmail, p, b, button, dropImage } from './email.js';

// ---------- Lista prioritaria: enlace personal con precio de lista ----------
// La firma es la misma que comprueba la base de datos (public.vip_ok): HMAC-SHA256 del email con vip_secret.
let vipCfg = null;
async function vipConfig() {
  if (vipCfg) return vipCfg;
  const { url, headers } = sb();
  const r = await fetch(`${url}/rest/v1/presale_config?id=eq.1&select=vip_secret,vip_hours,vip_discount_cents`, { headers });
  const [c] = r.ok ? await r.json() : [];
  vipCfg = c && c.vip_secret ? c : { vip_secret: null, vip_hours: 24, vip_discount_cents: 500 };
  return vipCfg;
}
export async function vipLink(email) {
  const c = await vipConfig();
  if (!c.vip_secret) return null;
  const em = email.trim().toLowerCase();
  const t = createHmac('sha256', c.vip_secret).update(em).digest('hex').slice(0, 32);
  return `${SITE}/drop001?vip=${Buffer.from(em).toString('base64url')}.${t}&utm_source=email&utm_medium=aviso&utm_campaign=isolation`;
}

// ---------- Enlaces cortos de invitación: isowear.es/i/<grupo>-<6 letras de la firma> ----------
// Las 6 letras salen de la firma, así que nadie puede inventarse un enlace válido cambiando el nombre.
const guestEmail = (slug) => `${slug}@invitado.isowear.es`;
export async function vipShort(slug) {
  const link = await vipLink(guestEmail(slug));
  if (!link) return null;
  const t = new URL(link).searchParams.get('vip').split('.')[1];
  return `${SITE}/i/${slug}-${t.slice(0, 6)}`;
}
export async function vipFromCode(code) {
  const m = /^([a-z0-9-]{1,40})-([0-9a-f]{6})$/.exec(String(code || '').toLowerCase());
  if (!m) return null;
  const link = await vipLink(guestEmail(m[1]));
  if (!link) return null;
  const t = new URL(link).searchParams.get('vip').split('.')[1];
  if (t.slice(0, 6) !== m[2]) return null;
  return link.replace(/&utm_source=.*$/, `&utm_source=invitacion&utm_campaign=isolation&utm_content=${m[1]}`);
}

// Mantener igual que PRESALE en src/data/isolation-drop.ts
export const PRESALE_REVEAL = process.env.PRESALE_REVEAL || '2026-12-08T17:45:00+01:00'; // hasta aquí, sin fecha ni nombre del drop
export const PRESALE_OPEN = process.env.PRESALE_OPEN || '2026-12-14T20:00:00+01:00';
export const PRESALE_CLOSE = process.env.PRESALE_CLOSE || '2027-12-31T23:59:59+01:00';

const SUBJECT = 'Isolation ya está disponible';

export function renderEmail(email, vip = null) {
  const link = vip || `${SITE}/drop001?utm_source=email&utm_medium=aviso&utm_campaign=isolation`;
  const html = layout({
    subject: SUBJECT,
    preheader: '4 modelos · unidades limitadas',
    kicker: 'Drop 001 · Ya disponible',
    title: 'Isolation.',
    unsub: email,
    footer: 'Envío gratis en Santander · Diseñado en Santander',
    body:
      (vip
        ? p(`Eres de la lista. Con este enlace tienes ${b('−20% en todo el drop')} hasta mañana a las 20:00:`) +
          p(`Camisetas <s style="color:#7a766f;">24,99&nbsp;€</s> ${b('19,99&nbsp;€')}<br>Sudadera <s style="color:#7a766f;">39,99&nbsp;€</s> ${b('31,99&nbsp;€')}`) +
          p(`El enlace es tuyo. No lo compartas.`, 'font-size:13px;')
        : p(`Ya puedes comprar el drop de ISO.`)) +
      dropImage(link) +
      button(vip ? 'Entrar con mi precio' : 'Ver el drop', link),
  });
  const text = `ISOLATION. — Drop 001 de ISO
${vip ? 'Eres de la lista: con tu enlace, camisetas a 19,99 € (24,99 €) y sudadera a 31,99 € (39,99 €), −20% en todo el drop, hasta mañana a las 20:00.\nEl enlace es tuyo. No lo compartas.' : 'Ya puedes comprar el drop de ISO.'}

Ver el drop: ${link}

Envío gratis en Santander.`;
  return { subject: SUBJECT, html, text };
}

export async function sendOne(email) {
  const { subject, html, text } = renderEmail(email, await vipLink(email).catch(() => null));
  await sendEmail({ to: email, subject, html, text, unsub: email, tags: ['preventa-isolation'] });
}

async function pending(limit) {
  const { url, headers } = sb();
  const q = `select=id,email&notified_at=is.null&unsubscribed=is.false&order=id.asc&limit=${limit}`;
  const res = await fetch(`${url}/rest/v1/waitlist?${q}`, { headers });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return res.json();
}

async function markSent(ids) {
  if (!ids.length) return;
  const { url, headers } = sb();
  const res = await fetch(`${url}/rest/v1/waitlist?id=in.(${ids.join(',')})`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ notified_at: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
}

// Manda el aviso a todos los apuntados que aún no lo han recibido.
// Cada fila se marca con notified_at, así que se puede ejecutar las veces
// que haga falta sin mandar nada dos veces.
export async function sendPending({ max = 400, concurrency = 8, deadlineMs = 22000 } = {}) {
  const started = Date.now();
  const rows = await pending(max);
  const sent = [];
  const failed = [];
  let i = 0;
  async function worker() {
    while (i < rows.length && Date.now() - started < deadlineMs) {
      const row = rows[i++];
      try {
        await sendOne(row.email);
        sent.push(row.id);
      } catch (e) {
        failed.push({ id: row.id, error: String(e.message || e) });
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  await markSent(sent);
  if (failed.length) console.error('Aviso preventa: fallos', failed.slice(0, 10));
  return { candidates: rows.length, sent: sent.length, failed: failed.length };
}

export function presaleIsOpen(now = Date.now()) {
  return now >= Date.parse(PRESALE_OPEN) && now < Date.parse(PRESALE_CLOSE);
}

// ---------- Último aviso: "tu precio de lista acaba hoy a las 20:00" ----------
// Solo a apuntados que aún no han comprado (pedido no cancelado con ese email).
const LAST_SUBJECT = 'Tu precio acaba hoy a las 20:00';

export async function vipEndsAt() {
  const c = await vipConfig();
  return Date.parse(PRESALE_OPEN) + (Number(c.vip_hours) || 24) * 3600e3;
}

export function renderLastCall(email, vip) {
  const link = vip || `${SITE}/drop001?utm_source=email&utm_medium=ultimo-aviso&utm_campaign=isolation`;
  const html = layout({
    subject: LAST_SUBJECT,
    preheader: 'Camisetas a 19,99 € y sudadera a 31,99 € hasta las 20:00',
    kicker: 'Drop 001 · Lista prioritaria',
    title: 'Hasta las 20:00.',
    unsub: email,
    footer: 'Envío gratis en Santander · Diseñado en Santander',
    body:
      p(`Tu ${b('−20% de la lista')} acaba hoy a las 20:00. Después, el drop vuelve a su precio.`) +
      p(`Camisetas <s style="color:#7a766f;">24,99&nbsp;€</s> ${b('19,99&nbsp;€')}<br>Sudadera <s style="color:#7a766f;">39,99&nbsp;€</s> ${b('31,99&nbsp;€')}`) +
      dropImage(link) +
      button('Entrar con mi precio', link),
  });
  const text = `Hasta las 20:00. — Drop 001 de ISO
Tu −20% de la lista acaba hoy a las 20:00. Después, el drop vuelve a su precio.
Camisetas a 19,99 € (24,99 €) y sudadera a 31,99 € (39,99 €).

Entrar con mi precio: ${link}

Envío gratis en Santander.`;
  return { subject: LAST_SUBJECT, html, text };
}

export async function sendLastCallOne(email) {
  const { subject, html, text } = renderLastCall(email, await vipLink(email).catch(() => null));
  await sendEmail({ to: email, subject, html, text, unsub: email, tags: ['ultimo-aviso-isolation'] });
}

// Apuntados (sin baja) que no tienen ningún pedido válido
export async function lastCallTargets() {
  const { url, headers } = sb();
  const [w, o] = await Promise.all([
    fetch(`${url}/rest/v1/waitlist?select=email&unsubscribed=is.false&limit=5000`, { headers }),
    fetch(`${url}/rest/v1/orders?select=email,status&limit=5000`, { headers }),
  ]);
  if (!w.ok) throw new Error(`waitlist ${w.status}: ${await w.text()}`);
  if (!o.ok) throw new Error(`orders ${o.status}: ${await o.text()}`);
  const norm = (e) => String(e || '').trim().toLowerCase();
  const bought = new Set((await o.json()).filter((r) => r.status !== 'cancelado').map((r) => norm(r.email)));
  const all = [...new Set((await w.json()).map((r) => norm(r.email)))].filter((e) => e && !e.endsWith('@invitado.isowear.es'));
  return { total: all.length, targets: all.filter((e) => !bought.has(e)) };
}

export async function sendLastCall({ concurrency = 8, deadlineMs = 22000 } = {}) {
  const started = Date.now();
  const { targets } = await lastCallTargets();
  let i = 0, sent = 0;
  const failed = [];
  async function worker() {
    while (i < targets.length && Date.now() - started < deadlineMs) {
      const email = targets[i++];
      try { await sendLastCallOne(email); sent++; } catch (e) { failed.push(String(e.message || e)); }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  if (failed.length) console.error('Último aviso: fallos', failed.slice(0, 10));
  return { candidates: targets.length, sent, failed: failed.length, left: targets.length - i };
}
