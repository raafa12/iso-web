// Netlify Function: /api/admin/pedidos  (panel privado /pedidos)
// Cabecera x-staff-passcode: ADMIN_KEY o STAFF_PASSCODE
//   GET                                   -> pedidos + stock de la preventa
//   POST { code, status: "pagado" }       -> marca pagado y manda "Pago recibido"
//   POST { code, status: "enviado", tracking? } -> marca enviado y manda "En camino"
//   POST { code, status: "entregado" }    -> marca entregado y manda "Entregado"
//   POST { code, status: "cancelado" }    -> cancela, devuelve el stock y manda "Cancelado"
//   POST { code, status: "recordatorio" } -> manda otra vez el recordatorio de pago
//   POST { ..., silent: true }            -> cambia el estado sin mandar correo
//   POST { code, action: "borrar" }      -> borra para siempre un pedido ya cancelado
//   POST { action: "vaciar", confirm: "BORRAR" } -> borra TODOS los pedidos y deja el stock de la preventa como al principio
//   POST { action: "vip-link", name }     -> enlace con el precio de la lista prioritaria para un invitado
//   POST { action: "ultimo-aviso" }               -> cuántos apuntados sin compra lo recibirían
//   POST { action: "ultimo-aviso", test: email }  -> prueba a ese correo
//   POST { action: "ultimo-aviso", send: true }   -> lo manda a todos ellos

import { sb } from '../lib/email.js';
import { sendStatusEmail } from '../lib/order-mail.js';
import { sendStockAlerts } from '../lib/stock-mail.js';
import { vipLink, vipShort, vipEndsAt, lastCallTargets, sendLastCallOne, sendLastCall } from '../lib/presale-mail.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

// Stripe real: saldo (disponible + entrante) y, de todos los movimientos, comisiones, devoluciones y lo pagado al banco
async function stripeSummary() {
  const k = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!k) return null;
  const get = (path) => fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${k}` } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`stripe ${r.status}`))));
  try {
    const bal = await get('balance');
    const eurSum = (l) => (l || []).filter((x) => x.currency === 'eur').reduce((s, x) => s + x.amount, 0);
    const out = { available: eurSum(bal.available), pending: eurSum(bal.pending), fees: 0, refunds: 0, payouts: 0, charges: 0 };
    let after = null;
    for (let page = 0; page < 20; page++) {
      const r = await get(`balance_transactions?limit=100${after ? `&starting_after=${after}` : ''}`);
      for (const t of r.data) {
        if (t.currency !== 'eur') continue;
        out.fees += t.fee;
        if (t.type === 'charge' || t.type === 'payment') out.charges += t.amount;
        else if (t.type === 'refund' || t.type === 'payment_refund') out.refunds += -t.amount;
        else if (t.type === 'payout') out.payouts += -t.amount;
      }
      if (!r.has_more || !r.data.length) break;
      after = r.data[r.data.length - 1].id;
    }
    return out;
  } catch (e) {
    console.error('stripeSummary', e);
    return null;
  }
}

const STATUSES = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'];

export default async (req) => {
  const keys = [process.env.ADMIN_KEY, process.env.STAFF_PASSCODE].map((k) => (k || '').trim()).filter(Boolean);
  const given = (req.headers.get('x-staff-passcode') || '').trim();
  if (!keys.length || !keys.includes(given)) return json({ error: 'PIN incorrecto' }, 401);

  const { url, headers } = sb();

  try {
    if (req.method === 'GET') {
      const [o, s, a, c, m, st] = await Promise.all([
        fetch(`${url}/rest/v1/orders?select=*&order=created_at.desc&limit=1000`, { headers }),
        fetch(`${url}/rest/v1/presale_stock?select=product_id,name,initial,stock&order=product_id`, { headers }),
        fetch(`${url}/rest/v1/stock_alerts?select=product_id,product_name,kind,notified_at&limit=5000`, { headers }).catch(() => null),
        fetch(`${url}/rest/v1/classic_stock?select=item,size,stock`, { headers }).catch(() => null),
        fetch(`${url}/rest/v1/cash_moves?select=id,day,concept,who,source,amount_cents&order=day.asc,id.asc`, { headers }).catch(() => null),
        stripeSummary(),
      ]);
      if (!o.ok) throw new Error(`orders ${o.status}: ${await o.text()}`);
      return json({ orders: await o.json(), stock: s.ok ? await s.json() : [], alerts: a && a.ok ? await a.json() : [], classicStock: c && c.ok ? await c.json() : null, cash: m && m.ok ? await m.json() : null, stripe: st });
    }

    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    const body = await req.json().catch(() => ({}));

    // Enlace de invitado: mismo precio que la lista prioritaria (misma firma, mismas 24 h)
    if (body.action === 'vip-link') {
      const slug = String(body.name || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
      if (!slug) return json({ error: 'Pon un nombre' }, 400);
      const link = await vipLink(`${slug}@invitado.isowear.es`);
      if (!link) return json({ error: 'Falta la clave de la lista prioritaria en Supabase' }, 500);
      const short = await vipShort(slug);
      return json({ ok: true, short, link: link.replace(/&utm_source=.*$/, `&utm_source=invitacion&utm_campaign=isolation&utm_content=${slug}`) });
    }

    // Stock de básicos: unidades de una prenda/talla (stock null = sin límite)
    if (body.action === 'classic-stock') {
      const item = String(body.item || '');
      const size = String(body.size || '');
      const n = body.stock === null || body.stock === '' ? null : Number(body.stock);
      if (!/^(tee|hoodie)-(black|white|grey)$/.test(item) || !['XS', 'S', 'M', 'L', 'XL', '2XL'].includes(size)) return json({ error: 'Prenda o talla no válida' }, 400);
      if (n !== null && (!Number.isInteger(n) || n < 0 || n > 9999)) return json({ error: 'Unidades no válidas' }, 400);
      const r = await fetch(`${url}/rest/v1/classic_stock?on_conflict=item,size`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({ item, size, stock: n, updated_at: new Date().toISOString() }),
      });
      if (!r.ok) throw new Error(`classic_stock ${r.status}: ${await r.text()}`);
      return json({ ok: true, row: (await r.json())[0] });
    }

    // Caja: apuntar o borrar lo que os habéis cobrado
    if (body.action === 'cash-add') {
      const concept = String(body.concept || '').trim().slice(0, 120);
      const who = String(body.who || '').trim().slice(0, 40) || null;
      const cents = Math.round(Number(String(body.amount).replace(',', '.')) * 100);
      const day = /^\d{4}-\d{2}-\d{2}$/.test(String(body.day || '')) ? body.day : new Date().toISOString().slice(0, 10);
      const source = ['bizum', 'tarjeta', 'contrarreembolso', 'otro'].includes(body.source) ? body.source : 'otro';
      if (!concept) return json({ error: 'Pon un concepto' }, 400);
      if (!Number.isFinite(cents) || cents <= 0 || cents > 10_000_000) return json({ error: 'Importe no válido' }, 400);
      const r = await fetch(`${url}/rest/v1/cash_moves`, { method: 'POST', headers: { ...headers, Prefer: 'return=representation' }, body: JSON.stringify({ day, concept, who, source, amount_cents: cents }) });
      if (!r.ok) throw new Error(`cash_moves ${r.status}: ${await r.text()}`);
      return json({ ok: true, row: (await r.json())[0] });
    }
    if (body.action === 'cash-del') {
      const id = Number(body.id);
      if (!Number.isInteger(id)) return json({ error: 'Movimiento no válido' }, 400);
      const r = await fetch(`${url}/rest/v1/cash_moves?id=eq.${id}`, { method: 'DELETE', headers });
      if (!r.ok) throw new Error(`cash_moves ${r.status}: ${await r.text()}`);
      return json({ ok: true });
    }

    // Unidades del drop que quedan (p. ej. una venta fuera de la web)
    if (body.action === 'drop-stock') {
      const pid = String(body.product_id || '');
      const n = Number(body.stock);
      if (!/^isolation-[a-z0-9-]+$/.test(pid)) return json({ error: 'Prenda no válida' }, 400);
      if (!Number.isInteger(n) || n < 0 || n > 999) return json({ error: 'Unidades no válidas' }, 400);
      const r = await fetch(`${url}/rest/v1/presale_stock?product_id=eq.${encodeURIComponent(pid)}`, {
        method: 'PATCH', headers: { ...headers, Prefer: 'return=representation' }, body: JSON.stringify({ stock: n }),
      });
      if (!r.ok) throw new Error(`presale_stock ${r.status}: ${await r.text()}`);
      const [row] = await r.json();
      if (!row) return json({ error: 'No existe esa prenda' }, 404);
      return json({ ok: true, row });
    }

    // Último aviso a la lista: "tu precio acaba hoy a las 20:00"
    if (body.action === 'ultimo-aviso') {
      const ends = await vipEndsAt();
      if (body.test) {
        const email = String(body.test).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Email no válido' }, 400);
        await sendLastCallOne(email);
        return json({ ok: true, test: email });
      }
      if (body.send === true) {
        if (Date.now() >= ends) return json({ error: 'El precio de lista ya ha terminado' }, 400);
        return json({ ok: true, ...(await sendLastCall()) });
      }
      const { total, targets } = await lastCallTargets();
      return json({ ok: true, total, pending: targets.length, ends: new Date(ends).toISOString() });
    }

    // Avisar a quien esperaba stock de una prenda
    if (body.action === 'avisar-stock') {
      const pid = String(body.product_id || '').trim();
      if (!pid) return json({ error: 'Falta la prenda' }, 400);
      return json({ ok: true, ...(await sendStockAlerts(pid)) });
    }

    // Empezar de cero (para quitar los pedidos de prueba antes de abrir)
    if (body.action === 'vaciar') {
      if (body.confirm !== 'BORRAR') return json({ error: 'Falta la confirmación' }, 400);
      const d = await fetch(`${url}/rest/v1/orders?code=like.ISO-*`, { method: 'DELETE', headers });
      if (!d.ok) throw new Error(`orders ${d.status}: ${await d.text()}`);
      const s = await fetch(`${url}/rest/v1/presale_stock?select=product_id,initial`, { headers });
      for (const row of s.ok ? await s.json() : []) {
        await fetch(`${url}/rest/v1/presale_stock?product_id=eq.${encodeURIComponent(row.product_id)}`, {
          method: 'PATCH', headers, body: JSON.stringify({ stock: row.initial }),
        });
      }
      return json({ ok: true, emptied: true });
    }

    const code = String(body.code || '').trim().toUpperCase();
    const status = String(body.status || '');
    if (!/^ISO-[0-9A-F]{5}$/.test(code)) return json({ error: 'Código no válido' }, 400);

    const get = async () => {
      const r = await fetch(`${url}/rest/v1/orders?code=eq.${code}&select=*`, { headers });
      const [row] = await r.json();
      return row;
    };
    let order = await get();
    if (!order) return json({ error: 'No existe ese pedido' }, 404);

    if (body.action === 'borrar') {
      if (order.status !== 'cancelado') return json({ error: 'Solo se pueden borrar pedidos cancelados' }, 409);
      const r = await fetch(`${url}/rest/v1/orders?code=eq.${code}&status=eq.cancelado`, { method: 'DELETE', headers });
      if (!r.ok) throw new Error(`orders ${r.status}: ${await r.text()}`);
      return json({ ok: true, deleted: code });
    }

    if (status === 'recordatorio') {
      await sendStatusEmail(order, 'recordatorio');
      return json({ ok: true, order, email: 'enviado' });
    }
    if (!STATUSES.includes(status)) return json({ error: 'Estado no válido' }, 400);
    if (order.status === 'cancelado') return json({ error: 'Ese pedido ya está cancelado' }, 409);

    if (status === 'cancelado') {
      // La función de la base de datos devuelve las unidades de preventa al stock
      const r = await fetch(`${url}/rest/v1/rpc/cancel_order`, { method: 'POST', headers, body: JSON.stringify({ p_code: code }) });
      if (!r.ok) throw new Error(`cancel_order ${r.status}: ${await r.text()}`);
    } else {
      const patch = { status };
      const now = new Date().toISOString();
      if (status === 'pagado') patch.paid_at = now;
      if (status === 'enviado') {
        patch.shipped_at = now;
        if (typeof body.tracking === 'string') patch.tracking = body.tracking.trim() || null;
      }
      let r = await fetch(`${url}/rest/v1/orders?code=eq.${code}`, { method: 'PATCH', headers, body: JSON.stringify(patch) });
      if (!r.ok) {
        // Si aún no existen las columnas nuevas, al menos cambia el estado
        r = await fetch(`${url}/rest/v1/orders?code=eq.${code}`, { method: 'PATCH', headers, body: JSON.stringify({ status }) });
        if (!r.ok) throw new Error(`orders ${r.status}: ${await r.text()}`);
      }
    }

    order = await get();
    let email = 'no';
    if (!body.silent && ['pagado', 'enviado', 'entregado', 'cancelado'].includes(status)) {
      try {
        email = await sendStatusEmail(order, status);
      } catch (e) {
        console.error('Panel: fallo al mandar correo', code, e);
        email = 'error';
      }
    }
    return json({ ok: true, order, email });
  } catch (e) {
    console.error('Panel pedidos: error', e);
    return json({ error: String(e.message || e) }, 502);
  }
};
