// Genera los títulos y botones de los correos como imágenes con las fuentes de la web
// (Gmail y Outlook no cargan fuentes propias). Salida: public/email/t/*.png y netlify/lib/email-images.js
// Uso: node scripts/email-images.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FONTS = path.join(ROOT, 'public/fonts');
const OUT = path.join(ROOT, 'public/email/t');

const TITLES = ['Estás dentro.', 'Apuntado.', 'Tienes buen ojo.', 'Isolation.', 'Pagado.', 'En camino.', 'Cancelado.', 'Falta el pago.', 'Ha vuelto.', 'Te queda 1 hora.', 'Entregado.'];
const BUTTONS = ['Ver el drop', 'Entrar con mi precio', 'Ver la web', 'Ver la cuenta atrás', 'Ver la colección', 'Comprar ahora'];

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const css = `
@font-face { font-family: BC; src: url(file://${FONTS}/barlow-condensed-latin-900-italic.woff2); font-weight: 900; font-style: italic; }
* { margin: 0; padding: 0; }
body { background: #0a0a0a; display: inline-block; }
.t { display: inline-block; font-family: BC; font-weight: 900; font-style: italic; font-size: 56px; line-height: 1; text-transform: uppercase;
     color: #f2ede5; letter-spacing: -0.5px; padding: 4px 10px 6px 0; background: #0a0a0a; white-space: nowrap; }
.b { display: inline-block; font-family: BC; font-weight: 900; font-style: italic; font-size: 15px; line-height: 1; text-transform: uppercase;
     letter-spacing: 2px; color: #0a0a0a; background: #7ec8e3; padding: 17px 30px 16px; white-space: nowrap; }
.b svg { width: 14px; height: 10px; margin-left: 8px; vertical-align: 1px; }
`;
const arrow = '<svg viewBox="0 0 14 10"><path d="M0 5h12M8 1l4 4-4 4" fill="none" stroke="#0a0a0a" stroke-width="2.2"/></svg>';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2 });
  const map = { titles: {}, buttons: {} };
  for (const [kind, list] of [['titles', TITLES], ['buttons', BUTTONS]]) {
    for (const text of list) {
      const inner = kind === 'titles' ? `<span class="t">${text}</span>` : `<span class="b">${text}${arrow}</span>`;
      // se abre como archivo para que pueda cargar las fuentes locales
      const tmp = path.join(OUT, '_tmp.html');
      fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${inner}</body></html>`);
      await p.goto('file://' + tmp);
      await p.evaluate(() => document.fonts.ready);
      if (!(await p.evaluate(() => document.fonts.check('900 italic 56px BC')))) throw new Error('No ha cargado la fuente');
      const el = await p.$(kind === 'titles' ? '.t' : '.b');
      const box = await el.boundingBox();
      const name = `${kind === 'titles' ? 't' : 'b'}-${slug(text)}.png`;
      await el.screenshot({ path: path.join(OUT, name) });
      map[kind][text] = { src: `/email/t/${name}`, w: Math.round(box.width), h: Math.round(box.height) };
    }
  }
  await b.close();
  fs.rmSync(path.join(OUT, '_tmp.html'), { force: true });
  fs.writeFileSync(path.join(ROOT, 'netlify/lib/email-images.js'),
    `// Generado por scripts/email-images.cjs: títulos y botones de los correos en imagen (con las fuentes de la web)\nexport const EMAIL_IMAGES = ${JSON.stringify(map, null, 2)};\n`);
  console.log(Object.keys(map.titles).length, 'títulos,', Object.keys(map.buttons).length, 'botones');
})();
