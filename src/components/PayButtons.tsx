// Botones de pago con el color y el logo de cada método, en este orden (ficha y carrito):
//   1. Apple Pay / Google Pay (lo pinta ExpressPay con Stripe; se pasa como `wallet`)
//   2. Bizum
//   3. Contrarreembolso
//   4. Tarjeta
// Apple Pay y tarjeta solo salen con Stripe activado (o en la vista de prueba ?demo).
import type { ReactNode } from "react";
import "./pay-buttons.css";

export type PickMethod = "bizum" | "contrarreembolso" | "tarjeta";

// Logo de Apple: Simple Icons (CC0, simpleicons.org)
export const APPLE =
  "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701";

// En la vista de prueba no hay monedero de verdad: se enseña cómo queda el botón
export function ApplePayPreview() {
  return (
    <button type="button" className="pb pb-apple" aria-label="Apple Pay (vista de prueba)" title="Vista de prueba: aquí sale el botón de Apple Pay">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="pb-apple-ico"><path d={APPLE} fill="currentColor" /></svg>
      <span>Pay</span>
    </button>
  );
}

export default function PayButtons({
  onPick,
  card = true,
  wallet = null,
}: {
  onPick: (m: PickMethod) => void;
  card?: boolean;
  wallet?: ReactNode;
}) {
  return (
    <div className="pb-list">
      {wallet}

      <button type="button" className="pb pb-bizum" onClick={() => onPick("bizum")} aria-label="Pagar con Bizum">
        <span className="pb-bizum-pre">Pagar con</span>
        <span className="pb-bizum-logo">bizum</span>
      </button>

      <button type="button" className="pb pb-cod" onClick={() => onPick("contrarreembolso")} aria-label="Pagar contrarreembolso">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="pb-card-ico" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2.5" y="6" width="19" height="12" rx="2" />
          <circle cx="12" cy="12" r="2.6" />
          <path d="M6 9.5v5M18 9.5v5" />
        </svg>
        <span>Contrarreembolso</span>
        <span className="pb-sub">pagas al recibirlo</span>
      </button>

      {card && (
        <button type="button" className="pb pb-card" onClick={() => onPick("tarjeta")} aria-label="Pagar con tarjeta">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="pb-card-ico" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2.5" y="5" width="19" height="14" rx="2" />
            <path d="M2.5 9.5h19M6 15h4" />
          </svg>
          <span>Tarjeta</span>
          <span className="pb-marks" aria-hidden="true">
            <span className="pb-visa">VISA</span>
            <span className="pb-mc"><i /><i /></span>
          </span>
        </button>
      )}
    </div>
  );
}
