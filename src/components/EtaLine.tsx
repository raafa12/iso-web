import { useEffect, useState } from "react";
import { etaRange, ETA_MIN, ETA_MAX } from "../lib/eta";
import "./delivery.css";
// "Si lo pides hoy, te llega entre el mar 30 dic y el lun 4 ene" (ficha y carrito).
// La fecha se calcula en el navegador (en el HTML estático saldría la del día del build).
export default function EtaLine({ compact = false }: { compact?: boolean }) {
  const [txt, setTxt] = useState<string | null>(null);
  useEffect(() => setTxt(etaRange().text), []);
  return (
    <p className={`eta-line${compact ? " compact" : ""}`} aria-live="polite">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm0 0L12 12l9-4.5M12 12v9" />
      </svg>
      <span>
        {compact ? "Te llega " : "Si lo pides hoy, te llega "}
        <b>{txt ?? `en ${ETA_MIN}–${ETA_MAX} días laborables`}</b>
        {compact ? <><em>Envío gratis en Santander</em></> : <small>Lo preparamos bajo pedido y te lo enviamos por Correos.</small>}
      </span>
    </p>
  );
}
