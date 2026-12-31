// Correos de pedido: confirmación al cliente y aviso para ISO.

import { SITE, WHATSAPP, BIZUM_PHONE, PAYPAL_URL, C, F, layout, sendEmail, p, b, box, esc, eur, prettyPhone, env } from './email.js';

// Navidad 2026: el drop y las camisetas básicas llegan antes del 25 (fuera de Santander, si se pide antes del 21;
// en Santander, hasta el 23). Las sudaderas básicas, menos la gris M/L/XL y la negra M/L, salen a partir del 28.
// (Mismo dato en src/lib/shop.ts → classicBeforeXmas)
const XMAS_OUT = Date.parse('2026-12-21T00:00:00+01:00');
const XMAS_SANT = Date.parse('2026-12-24T00:00:00+01:00');
// Tallas en stock que llegan antes de Navidad (mismo dato que XMAS_EARLY_SIZES en src/lib/shop.ts)
const XMAS_EARLY = {
  'tee-black': ['XS', 'S', 'M', 'L', 'XL'], 'tee-white': ['S', 'M', 'L', 'XL'], 'tee-grey': ['M', 'L'],
  'hoodie-grey': ['M', 'L', 'XL'], 'hoodie-black': ['M', 'L'],
};
const classicEarly = (id = '', size = '') =>
  (XMAS_EARLY[id.replace('iso-classic-', '').replace(/-mono$/, '')] || []).includes(size);
// Misma tabla que src/lib/eta.ts
const REYES_UNTIL = Date.parse('2027-01-05T00:00:00+01:00');
const SL = ['S', 'M', 'L', 'XL'];
const REYES = { drop: SL, 'iso-classic-tee-black': SL, 'iso-classic-tee-white': SL, 'iso-classic-tee-grey': ['M'], 'iso-classic-hoodie-black': SL, 'iso-classic-hoodie-grey': ['M', 'L', 'XL'] };
function beforeReyes(id = '', size = '', now = Date.now()) {
  if (now >= REYES_UNTIL) return false;
  const b = String(id).replace(/-mono$/, '');
  return (REYES[b.startsWith('isolation-') ? 'drop' : b] || []).includes(size);
}

export function etaText(order, now = Date.now()) {
  const items = order.items || [];
  const sant = deliveryOf(order) === 'mano' || deliveryOf(order) === 'recogida';
  const inTime = now < (sant ? XMAS_SANT : XMAS_OUT);
  const drop = items.some((it) => it.presale);
  const cl = items.filter((it) => !it.presale);
  // "early" lo decide place_order con el stock real (classic_stock); pedidos antiguos: tabla fija
  const late = cl.filter((it) => (typeof it.early === 'boolean' ? !it.early : !classicEarly(it.product_id, it.size)));
  const early = cl.length - late.length;
  // 23 dic 2026: el drop deja de prometer Navidad; sus prendas van como los básicos bajo pedido ("en unos días")
  // Desde el 31 dic 2026: igual que la web (src/lib/eta.ts): antes de Reyes si todo lo del pedido llega antes; si no, 5 a 7 días
  if (now >= Date.parse('2026-12-24T00:00:00+01:00')) {
    const reyes = items.length && items.every((it) => beforeReyes(it.product_id, it.size, now));
    if (sant) return reyes ? 'Te llega antes de Reyes, antes del miércoles 6 de enero.' : 'Lo preparamos bajo pedido y te llega de 5 a 7 días.';
    return reyes ? 'Lo preparamos para que salga antes de Reyes.' : 'Lo preparamos bajo pedido y te llega en unos 5 a 7 días.';
  }
  if (!inTime || !early) return late.length ? 'Lo preparamos y sale a partir del 28 de diciembre.' : 'Lo preparamos y te llega en unos días.';
  const parts = [];
  parts.push(late.length || drop ? 'Las básicas en stock te llegan antes de Navidad.' : 'Tu pedido te llega antes de Navidad.');
  if (drop && !late.length) parts.push('Las del drop, en unos días.');
  if (late.length) parts.unshift(`${late.length === cl.length && !drop ? 'Tu pedido sale' : (late.every((it) => (it.product_id || '').includes('hoodie')) ? 'Las sudaderas básicas salen' : late.length === 1 ? 'La prenda que no está en stock sale' : 'Las prendas que no están en stock salen')} a partir del 28 de diciembre.`);
  return parts.join(' ');
}

const PAY = { bizum: 'Bizum', paypal: 'PayPal', contrarreembolso: 'Contrarreembolso', tarjeta: 'Tarjeta / Apple Pay' };
// Forma de envío (pedidos antiguos sin "delivery": se deduce del importe)
const DLV = { mano: 'Santander', recogida: 'Recogida en Santander', punto: 'Punto de recogida InPost', domicilio: 'A domicilio' };
export const deliveryOf = (o) => o.delivery || (!o.shipping_cents ? 'mano' : o.shipping_cents === 399 ? 'punto' : 'domicilio');
const dlvLabel = (o) => DLV[deliveryOf(o)];

function itemsTable(order) {
  const rows = (order.items || [])
    .map(
      (it) => `<tr>
<td style="padding:10px 0;border-bottom:1px solid ${C.line};font-family:${F.body};font-size:15px;color:${C.text};">
  ${esc(it.name)}<br><span style="font-size:13px;color:${C.dim};">Talla ${esc(it.size)} · x${it.qty}${it.presale && !/Drop 001/.test(it.name) ? ' · Drop 001' : ''}</span></td>
<td align="right" style="padding:10px 0;border-bottom:1px solid ${C.line};font-family:${F.body};font-size:15px;color:${C.text};white-space:nowrap;">${eur(it.price_cents * it.qty)}</td>
</tr>`
    )
    .join('');
  const line = (label, value, strong = false) => `<tr>
<td style="padding:${strong ? '14px' : '8px'} 0 0;font-family:${strong ? F.display : F.body};font-size:${strong ? 18 : 14}px;${strong ? 'font-style:italic;text-transform:uppercase;' : ''}color:${strong ? C.text : C.soft};">${label}</td>
<td align="right" style="padding:${strong ? '14px' : '8px'} 0 0;font-family:${strong ? F.display : F.body};font-size:${strong ? 18 : 14}px;color:${strong ? C.text : C.soft};">${value}</td></tr>`;
  const subtotal = order.total_cents - order.shipping_cents;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px;">${rows}
${line('Subtotal', eur(subtotal))}${line(`Envío · ${dlvLabel(order)}`, order.shipping_cents ? eur(order.shipping_cents) : 'Gratis')}${line('Total', eur(order.total_cents), true)}</table>`;
}

function howToPay(order) {
  const total = eur(order.total_cents);
  if (order.payment === 'bizum') {
    return BIZUM_PHONE
      ? `Haz un ${b(`Bizum de ${total}`)} al ${b(prettyPhone(BIZUM_PHONE))} con el concepto ${b(order.code)}. Tu pedido queda reservado 24 horas mientras se completa el pago.`
      : `En breve te mandamos el número para hacer el ${b(`Bizum de ${total}`)} con el concepto ${b(order.code)}. Tu pedido queda reservado 24 horas mientras se completa el pago.`;
  }
  if (order.payment === 'paypal') {
    return `Paga ${b(total)} en nuestro <a href="${PAYPAL_URL}" style="color:${C.accent};font-weight:bold;">PayPal (paypal.biz/isoweares)</a> y pon ${b(order.code)} en la nota del pago. Tu pedido queda reservado 24 horas mientras se completa el pago.`;
  }
  if (order.payment === 'tarjeta') return `${b(`Pagado: ${total}`)} con tarjeta.`;
  return `Pagas ${b(total)} en efectivo cuando te llegue el pedido.`;
}

export function renderCustomer(order) {
  const first = String(order.name || '').trim().split(/\s+/)[0];
  const paid = order.status === 'pagado';
  const subject = `Pedido ${order.code} ${paid ? 'confirmado' : 'recibido'}`;
  const presale =
    p(`${etaText(order)} Te avisamos por correo cuando salga.`);
  const body =
    p(`${first ? `${esc(first)}, gracias` : 'Gracias'} por tu pedido. Aquí tienes el resumen.`) +
    itemsTable(order) +
    box(`<span style="font-family:${F.body};font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${C.accent};font-weight:bold;">Pago · ${PAY[order.payment] || order.payment}</span><br><br>${howToPay(order)}`) +
    box(`<span style="font-family:${F.body};font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${C.accent};font-weight:bold;">Envío · ${dlvLabel(order)}</span><br><br>${deliveryOf(order) === 'punto' ? `Lo recoges en un punto InPost cerca de tu dirección. Cuando salga te llega un aviso de InPost con el punto y el código.<br><br>` : deliveryOf(order) === 'recogida' ? `Lo recoges gratis en Santander. Te contactamos cuando esté listo para decirte cómo.<br><br>` : ''}
${esc(order.name)}<br>${esc(order.address)}<br>${esc(order.postal_code)} ${esc(order.city)}${order.notes ? `<br><span style="color:${C.dim};">${esc(order.notes)}</span>` : ''}`) +
    presale;

  const text = [
    `Pedido ${order.code} recibido`,
    '',
    ...(order.items || []).map((it) => `- ${it.name} · talla ${it.size} · x${it.qty} · ${eur(it.price_cents * it.qty)}`),
    `Envío (${dlvLabel(order)}): ${order.shipping_cents ? eur(order.shipping_cents) : 'gratis'}`,
    `Total: ${eur(order.total_cents)}`,
    '',
    `Pago: ${PAY[order.payment] || order.payment}`,
    howToPay(order).replace(/<[^>]+>/g, ''),
    '',
    `Envío a: ${order.name}, ${order.address}, ${order.postal_code} ${order.city}`,
    '',
    etaText(order),
  ].join('\n');

  return {
    subject,
    text,
    html: layout({ subject, preheader: `Total ${eur(order.total_cents)} · ${PAY[order.payment] || ''}`, kicker: paid ? 'Pedido confirmado' : 'Pedido recibido', title: esc(order.code), body }),
  };
}

export function renderOwner(order) {
  const subject = `Nuevo pedido ${order.code} · ${eur(order.total_cents)} · ${PAY[order.payment] || order.payment}`;
  const wa = order.phone ? `https://wa.me/${String(order.phone).replace(/\D/g, '').replace(/^(?!34)(\d{9})$/, '34$1')}` : null;
  const body =
    itemsTable(order) +
    box(`${b(esc(order.name))}<br>${esc(order.email)}${order.phone ? `<br>${esc(order.phone)}` : ''}<br><br>
${esc(order.address)}<br>${esc(order.postal_code)} ${esc(order.city)}${order.notes ? `<br><br>Notas: ${esc(order.notes)}` : ''}`) +
    p(`Pago: ${b(PAY[order.payment] || order.payment)} · Estado: ${b(order.status || 'pendiente')}${order.has_presale ? ' · Incluye drop' : ''}`) +
    (wa ? p(`<a href="${wa}" style="color:${C.accent};">Escribirle por WhatsApp</a>`) : '') +
    p(`Para marcarlo como pagado: Supabase → Table Editor → orders → ${esc(order.code)} → status = pagado.`, `font-size:13px;color:${C.dim};`);
  const text = `${subject}\n${order.name} · ${order.email} · ${order.phone || ''}\n${order.address}, ${order.postal_code} ${order.city}\n` +
    (order.items || []).map((it) => `- ${it.name} · ${it.size} · x${it.qty}`).join('\n');
  return { subject, text, html: layout({ subject, kicker: 'Nuevo pedido', title: esc(order.code), body, footer: `Pedido hecho en ${SITE}` }) };
}

export async function sendOrderEmails(order) {
  const c = renderCustomer(order);
  const o = renderOwner(order);
  const results = await Promise.allSettled([
    sendEmail({ to: order.email, subject: c.subject, html: c.html, text: c.text, tags: ['pedido'] }),
    sendEmail({ to: env('ORDERS_EMAIL', process.env.EMAIL_FROM), subject: o.subject, html: o.html, text: o.text, replyTo: order.email, tags: ['pedido-aviso'] }),
  ]);
  return { customer: results[0].status, owner: results[1].status, errors: results.filter((r) => r.status === 'rejected').map((r) => String(r.reason)) };
}

export { WHATSAPP };

// ---------- Cambios de estado (los manda el panel /pedidos) ----------

const STATUS_MAIL = {
  pagado: (o) => ({
    subject: `Pago recibido · ${o.code}`,
    kicker: 'Pago recibido',
    title: 'Pagado.',
    body:
      p(`${hi(o)}hemos recibido tu pago de ${b(eur(o.total_cents))}. Tu pedido ${b(o.code)} está confirmado.`) +
      p(`${etaText(o)} Te escribimos cuando salga.`),
  }),
  enviado: (o) => ({
    subject: `Tu pedido ${o.code} va en camino`,
    kicker: 'Pedido enviado',
    title: 'En camino.',
    body:
      (handSlot(o)
        ? p(`${hi(o)}tu pedido ${b(o.code)} ya ha salido hacia ${b(`${esc(o.address)}, ${esc(o.postal_code)} ${esc(o.city)}`)}.`) +
          p(`Entrega prevista: ${b(`mañana, ${nextDay(o.shipped_at)}, ${handSlot(o)}`)}.`) +
          p(`¿No vas a estar en casa a esa hora? <a href="${notHomeLink(o)}" style="color:${C.accent};font-weight:bold;">Avísanos por WhatsApp</a> y lo cuadramos.`)
        : p(`${hi(o)}tu pedido ${b(o.code)} ya va en camino. Te llega en ${b('2 días laborables')} a la dirección que nos indicaste: ${b(`${esc(o.address)}, ${esc(o.postal_code)} ${esc(o.city)}`)}.`) +
          p(`Entrega prevista: ${b(workDays(o.shipped_at, 2))}.`)) +
      (o.tracking
        ? box(`<span style="font-family:${F.body};font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${C.accent};font-weight:bold;">Seguimiento</span><br><br>${
            /^https?:\/\//.test(o.tracking) ? `<a href="${esc(o.tracking)}" style="color:${C.text};">${esc(o.tracking)}</a>` : b(esc(o.tracking))
          }`)
        : '') +
      (o.payment === 'contrarreembolso' ? p(`Recuerda tener ${b(eur(o.total_cents))} en efectivo para cuando llegue.`) : '') +
      p('Gracias por apoyar a ISO. Si lo subes a redes, etiquétanos en @isowear_.'),
  }),
  entregado: (o) => ({
    subject: `Tu pedido ${o.code} ya es tuyo`,
    kicker: 'Pedido entregado',
    title: 'Entregado.',
    body:
      p(`${hi(o)}tu pedido ${b(o.code)} ya está en tus manos. Esperamos que lo disfrutes.`) +
      p('Si algo no te queda bien, tienes 14 días para cambiarlo o devolverlo: responde a este correo y lo vemos.') +
      p('Gracias por apoyar a ISO. Si lo subes a redes, etiquétanos en @isowear_.'),
  }),
  cancelado: (o) => ({
    subject: `Pedido ${o.code} cancelado`,
    kicker: 'Pedido cancelado',
    title: 'Cancelado.',
    body:
      p(`${hi(o)}hemos cancelado tu pedido ${b(o.code)}${o.payment !== 'contrarreembolso' ? ' porque no nos ha llegado el pago' : ''}.`) +
      p('Si crees que es un error o ya habías pagado, responde a este correo y lo arreglamos.'),
  }),
  recordatorio: (o) => ({
    subject: `Tu pedido ${o.code} está pendiente de pago`,
    kicker: 'Pendiente de pago',
    title: 'Falta el pago.',
    body:
      p(`${hi(o)}tu pedido ${b(o.code)} sigue reservado, pero aún no nos ha llegado el pago. Si no lo recibimos en las próximas horas, se cancela y las unidades vuelven a estar disponibles.`) +
      box(howToPay(o)),
  }),
};

// Entrega prevista = el día siguiente a marcarlo como enviado (hora de Madrid): "miércoles 23 de diciembre"
function nextDay(from) {
  const d = new Date(from ? Date.parse(from) : Date.now());
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).replace(',', '');
}

// Entrega prevista a N días laborables (sin fines de semana ni festivos nacionales), hora de Madrid
const HOLIDAYS = ['12-25', '01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08'];
function workDays(from, n) {
  const d = new Date(from ? Date.parse(from) : Date.now());
  const ymd = (x) => x.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
  while (n > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = new Date(ymd(d) + 'T12:00:00Z').getUTCDay();
    if (wd === 0 || wd === 6 || HOLIDAYS.includes(ymd(d).slice(5))) continue;
    n--;
  }
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).replace(',', '');
}

// Reparto en mano en Santander: franja horaria según el día en que se marca como enviado (hora de Madrid)
const HAND_SLOTS = { '2026-12-22': 'entre las 9:00 y las 11:00' };
function handSlot(o) {
  if (deliveryOf(o) !== 'mano') return null;
  const day = new Date(o.shipped_at ? Date.parse(o.shipped_at) : Date.now()).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
  return HAND_SLOTS[day] || null;
}
const notHomeLink = (o) =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola! Soy ${String(o.name || '').trim().split(/\s+/)[0] || ''} (pedido ${o.code}). Mañana entre las 9:00 y las 11:00 no voy a estar en casa, ¿lo podemos cuadrar?`)}`;

function hi(o) {
  const first = String(o.name || '').trim().split(/\s+/)[0];
  return first ? `${esc(first)}, ` : '';
}

export function renderStatusEmail(order, kind) {
  const make = STATUS_MAIL[kind];
  if (!make) return null;
  const m = make(order);
  const body = m.body.replace(/(<p[^>]*>)([a-záéíóú])/, (_, tag, ch) => (hi(order) ? tag + ch : tag + ch.toUpperCase()));
  return { ...m, html: layout({ subject: m.subject, preheader: m.subject, kicker: m.kicker, title: m.title, body }) };
}

export async function sendStatusEmail(order, kind) {
  const make = STATUS_MAIL[kind];
  if (!make) return 'sin-correo';
  const m = make(order);
  // "hi" va en minúscula tras el nombre; sin nombre, primera letra en mayúscula
  const body = m.body.replace(/(<p[^>]*>)([a-záéíóú])/, (_, tag, ch) => (hi(order) ? tag + ch : tag + ch.toUpperCase()));
  const html = layout({ subject: m.subject, preheader: m.subject, kicker: m.kicker, title: m.title, body });
  const text = `${m.subject}\n\n${body.replace(/<[^>]+>/g, '').replace(/\s+\n/g, '\n')}`;
  await sendEmail({ to: order.email, subject: m.subject, html, text, tags: [`pedido-${kind}`] });
  return 'enviado';
}
