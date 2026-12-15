// Netlify Scheduled Function: martes 15 dic 2026 a las 19:00 (18:00 UTC) manda
// "Te queda 1 hora" a los apuntados que no han comprado. Cualquier otro día no hace nada.
// Al terminar te manda un resumen a ORDERS_EMAIL (o EMAIL_FROM).

import { sendLastCall, vipEndsAt } from '../lib/presale-mail.js';
import { sendEmail } from '../lib/email.js';

const FROM = Date.parse('2026-12-15T19:00:00+01:00');
const UNTIL = Date.parse('2026-12-15T19:20:00+01:00');

export default async () => {
  const now = Date.now();
  if (now < FROM || now > UNTIL) return new Response('fuera de plazo');
  if (now >= (await vipEndsAt())) return new Response('precio de lista terminado');
  try {
    const r = await sendLastCall();
    console.log('Último aviso:', r);
    const to = process.env.ORDERS_EMAIL || process.env.EMAIL_FROM;
    const msg = `Último aviso enviado a ${r.sent} de ${r.candidates} apuntados sin compra${r.failed ? ` (fallaron ${r.failed})` : ''}${r.left ? `. Faltan ${r.left}` : ''}.`;
    await sendEmail({ to, subject: `Último aviso: ${r.sent} enviados`, html: `<p>${msg}</p>`, text: msg }).catch(() => {});
    return new Response(JSON.stringify(r));
  } catch (e) {
    console.error('Último aviso: error', e);
    return new Response('error', { status: 500 });
  }
};

export const config = { schedule: '0 18 * * *' };
