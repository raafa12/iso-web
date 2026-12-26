// Desplegable "Detalles" en la ficha de la prenda: tejido, acabados y cuidados.
//   Camiseta: oversize de algodón de punto liso, cuello canalé 1x1 con elastano y cubrecosturas, costuras laterales
//   Sudadera: Gildan Heavy Blend 18500 (50/50 algodón/poliéster, 271 g/m²)
// Antes de que abra la preventa, las prendas del drop salen con interrogaciones.
import "./size-guide.css";
import { ETA_MIN, ETA_MAX } from "../lib/eta";

type Kind = "tee" | "hoodie";

const kindOf = (id: string): Kind => (/hoodie|sudadera/i.test(id) ? "hoodie" : "tee");

function rows(id: string): [string, string][] {
  if (kindOf(id) === "hoodie")
    return [
      ["Tejido", "50% algodón, 50% poliéster. Felpa perchada por dentro, 271 g/m²"],
      ["Cuidados", "Lavar del revés a 30 °C. Sin secadora. Planchar del revés"],
    ];
  return [
    ["Tejido", "100% algodón de punto liso, 200 g/m²"],
    ["Cuidados", "Lavar del revés a 30 °C. Sin secadora. Planchar del revés"],
  ];
}

import { track } from "../lib/track";
import { useEffect as useEffectTrack } from "react";

export default function ProductDetails({ id, veiled = false }: { id: string; veiled?: boolean }) {
  useEffectTrack(() => { if (id) track("ViewContent", { ids: [id] }); }, [id]);
  const list = rows(id);
  return (
    <details className="sg-acc pd-acc">
      <summary>
        <span>Detalles</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      <dl className="pdd">
        {list.map(([k, v]) => (
          <div key={k}>
            <dt>{veiled ? "???" : k}</dt>
            <dd className={veiled ? "qq" : ""}>{veiled ? v.replace(/[^\s.,]/g, "?") : v}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

// Desplegables "Envíos" y "Devoluciones" debajo de Detalles
export function ShippingReturns(_: { presale?: boolean; id?: string }) {
  const chevron = (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
  );
  return (
    <>
      <details className="sg-acc pd-acc pd-acc-next">
        <summary><span>Envíos</span>{chevron}</summary>
        <div className="pd-text">
          <p><b>Envío gratis en Santander.</b> Resto de España: gratis si lo recoges en Santander, 3,99 € en punto de recogida InPost o 4,99 € a domicilio.</p>
          <p>Lo preparamos bajo pedido y sale por Correos: te llega en <b>{ETA_MIN}–{ETA_MAX} días laborables</b> desde que haces el pedido. Cuando sale te mandamos un correo con la fecha de entrega.</p>
        </div>
      </details>
      <details className="sg-acc pd-acc pd-acc-next">
        <summary><span>Devoluciones</span>{chevron}</summary>
        <div className="pd-text">
          <p>Tienes <b>14 días</b> desde que te llega el pedido para devolverlo.</p>
          <p>Escríbenos por <a href="https://wa.me/34690342138" target="_blank" rel="noopener noreferrer">WhatsApp</a> o a <a href="mailto:hola@isowear.es">hola@isowear.es</a> con tu número de pedido y te guiamos en el proceso.</p>
        </div>
      </details>
    </>
  );
}
