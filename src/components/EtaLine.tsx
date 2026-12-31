import { useEffect, useState } from "react";
import { arrivesBeforeReyes, ETA_REYES, ETA_NORMAL, ETA_FUERA } from "../lib/eta";
import "./delivery.css";
// Ficha: plazo solo cuando ya hay talla elegida (el color va en el id de la prenda).
// Carrito (compact): antes de Reyes solo si todo lo que lleva llega antes de Reyes.
// La fecha se mira en el navegador, no en el build.
export default function EtaLine({ id, size, items, compact = false }: { id?: string; size?: string | null; items?: { id: string; size: string }[]; compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const list = items ?? (id && size ? [{ id, size }] : []);
  if (!list.length || now == null) return null;
  const reyes = list.every((it) => arrivesBeforeReyes(it.id, it.size, now));
  return (
    <p className={`eta-line${compact ? " compact" : ""}${reyes ? " reyes" : ""}`} aria-live="polite">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm0 0L12 12l9-4.5M12 12v9" />
      </svg>
      <span>
        <b>{reyes ? ETA_REYES : ETA_NORMAL}</b>
        {reyes && <small>{ETA_FUERA}</small>}
        {compact && <em>Envío gratis en Santander</em>}
      </span>
    </p>
  );
}
