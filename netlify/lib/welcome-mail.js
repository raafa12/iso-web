// Correo de bienvenida al apuntarse (aviso de la preventa o lista prioritaria).

import { SITE, layout, sendEmail, p, b, button, dropImage, esc } from './email.js';
import { PRESALE_REVEAL, PRESALE_OPEN, PRESALE_CLOSE } from './presale-mail.js';

const fmt = (iso) =>
  new Intl.DateTimeFormat('es-ES', {
    day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid',
  }).format(new Date(iso)).replace(',', ' a las');

export function renderWelcome({ email, name = '', source = 'web', productName = '', productId = '', now = Date.now() }) {
  const first = String(name).trim().split(/\s+/)[0];
  const hi = first ? `${esc(first)}, ` : '';
  const open = fmt(PRESALE_OPEN);
  const presaleSoon = now < Date.parse(PRESALE_OPEN);
  const presaleOpen = !presaleSoon && now < Date.parse(PRESALE_CLOSE);
  const link = `${SITE}/drop001?utm_source=email&utm_medium=bienvenida`;

  let subject, kicker, title, body, text;
  let unsub = email;
  const prod = esc(productName);

  if (source === 'stock') {
    // Clásico sin stock: solo se le avisará cuando vuelva esa prenda
    const back = `${SITE}/coleccion?p=${encodeURIComponent(productId)}&utm_source=email&utm_medium=aviso-stock`;
    subject = `Te avisamos cuando vuelva 🏀`;
    kicker = 'Aviso de stock';
    title = 'Apuntado.';
    body =
      p(`En cuanto la ${b(prod)} vuelva a estar disponible, eres de los primeros en saberlo.`) +
      p('Solo ese correo. Nada más.') +
      button('Ver la colección', back) +
      p(b('Call for an ISO.'), 'margin-top:24px;');
    text = `Apuntado.\nEn cuanto la ${productName} vuelva a estar disponible, te escribimos.\n\n${back}\n\nCall for an ISO.`;
    unsub = null;
  } else if (source.startsWith('lista')) {
    // QR de la tarjeta que va dentro de los pedidos: la familia ISO
    subject = 'Bienvenido a la familia 🏀';
    kicker = 'Familia ISO';
    title = 'Bienvenido a la familia.';
    body =
      p('Gracias por estar desde el principio.') +
      p(`Ya formas parte de la ${b('familia de ISO')}: tendrás ${b('acceso prioritario')} a futuros lanzamientos y eventos exclusivos de la marca.`) +
      button('Ver la web', SITE) +
      p(b('Call for an ISO.'), 'margin-top:24px;');
    text = `Bienvenido a la familia.\nGracias por estar desde el principio. Tendrás acceso prioritario a futuros lanzamientos y eventos exclusivos de ISO.\n\n${SITE}\n\nCall for an ISO.`;
  } else if (now < Date.parse(PRESALE_REVEAL)) {
    // Modo incógnita (antes del anuncio): ni fecha, ni nombre del drop, ni modelos
    subject = 'Estás dentro 🏀';
    kicker = 'Próximamente';
    title = 'Estás dentro.';
    body =
      p(`${hi ? `${hi}algo` : 'Algo'} se acerca. Todavía no podemos contar nada, pero vas a ser de los ${b('primeros en saberlo')}.`) +
      p('Te escribimos antes que a nadie.') +
      button('Ver la web', SITE) +
      p(b('Call for an ISO.'), 'margin-top:24px;');
    text = `Estás dentro.\nAlgo se acerca. Todavía no podemos contar nada, pero vas a ser de los primeros en saberlo.\n\n${SITE}\n\nCall for an ISO.`;
  } else if (source.startsWith('preventa') && productName && presaleSoon) {
    // Ha pedido una prenda concreta del drop
    subject = `La ${productName} tiene tu nombre 🏀`;
    kicker = 'Drop 001 · Isolation';
    title = 'Tienes buen ojo.';
    body =
      p(`${hi ? `${hi}te` : 'Te'} guardamos el sitio para la ${b(prod)}.`) +
      p(`El ${b(open)} te llega tu enlace personal con ${b('precio especial')} las primeras 24 h, antes que a nadie. Unidades limitadas: entra pronto.`) +
      button('Ver el drop', link) +
      p(b('Call for an ISO.'), 'margin-top:24px;');
    text = `Tienes buen ojo.\nTe guardamos el sitio para la ${productName}.\nEl ${open} te llega tu enlace personal con precio especial las primeras 24 h, antes que a nadie. Unidades limitadas.\n\n${link}\n\nCall for an ISO.`;
  } else if (source.startsWith('preventa')) {
    // Antes de abrir no se enseñan los diseños (en la web también están tapados)
    subject = 'Estás dentro 🏀';
    kicker = 'Drop 001 · Isolation';
    title = 'Estás dentro.';
    body =
      p(`${hi ? `${hi}tienes` : 'Tienes'} ${b('prioridad')}. El ${b(open)} te llega tu enlace personal con ${b('precio especial')} las primeras 24 h, antes que a nadie.`) +
      p(`4 modelos. Unidades limitadas.`) +
      button('Ver el drop', link) +
      p(b('Call for an ISO.'), 'margin-top:24px;');
    text = `Estás dentro.\nTienes prioridad: el ${open} te llega tu enlace personal con precio especial las primeras 24 h, antes que a nadie.\n4 modelos. Unidades limitadas.\n\n${link}\n\nCall for an ISO.`;
  } else {
    subject = 'Estás dentro · Acceso prioritario ISO';
    kicker = 'Acceso prioritario';
    title = 'Estás dentro.';
    const drop = presaleSoon
      ? p(`El primero es ${b('Isolation')}: sale el ${b(open)} y te avisamos en cuanto esté disponible.`)
      : presaleOpen
        ? p(`Y no tienes que esperar: ${b('Isolation')} ya está disponible, con unidades limitadas.`)
        : '';
    body =
      p(`${hi ? `${hi}gracias` : 'Gracias'} por apuntarte. Te escribimos ${b('antes que a nadie')} cada vez que saquemos algo nuevo: drops y eventos.`) +
      drop +
      (presaleOpen ? dropImage(link) + button('Ver el drop', link) : presaleSoon ? button('Ver el drop', link) : button('Ver la web', SITE));
    text = `Estás dentro.\nTe escribimos antes que a nadie cuando saquemos algo nuevo.\n\n${link}`;
  }

  return { subject, html: layout({ subject, preheader: text.split('\n')[1] || '', kicker, title, body, unsub }), text, unsub };
}

export async function sendWelcome(args) {
  const { subject, html, text, unsub } = renderWelcome(args);
  await sendEmail({ to: args.email, subject, html, text, unsub: unsub || undefined, tags: [args.source === 'stock' ? 'aviso-stock' : 'bienvenida'] });
}
