// Enlace corto de invitación: isowear.es/i/<grupo>-<código>
// Devuelve una página con la vista previa del drop (para WhatsApp) que lleva al enlace largo con el −20%.
// Si el código no es válido, lleva al drop normal (sin descuento).
import { SITE } from '../lib/email.js';
import { vipFromCode } from '../lib/presale-mail.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export default async (req) => {
  const code = decodeURIComponent(new URL(req.url).pathname.replace(/^\/i\//, '').replace(/\/$/, ''));
  let to = `${SITE}/drop001`;
  try {
    to = (await vipFromCode(code)) || to;
  } catch {}
  const title = 'ISO · Drop 001 · Isolation';
  const img = `${SITE}/og/drop-001.jpg?v=2`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<meta name="robots" content="noindex">
<link rel="icon" type="image/png" sizes="32x32" href="${SITE}/favicon-32-v10.png"><link rel="icon" type="image/png" sizes="192x192" href="${SITE}/favicon-192-v10.png"><link rel="apple-touch-icon" sizes="180x180" href="${SITE}/favicon-180-v10.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="ISO">
<meta property="og:title" content="${title}"><meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:url" content="${esc(req.url)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${img}">
<meta http-equiv="refresh" content="0; url=${esc(to)}">
<script>location.replace(${JSON.stringify(to)});</script>
<style>body{margin:0;background:#070707;color:#f2ede5;font-family:Helvetica,Arial,sans-serif;display:grid;place-items:center;min-height:100vh}a{color:#7ec8e3}</style>
</head><body><a href="${esc(to)}">Entrar al drop</a></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
};

export const config = { path: '/i/*' };
