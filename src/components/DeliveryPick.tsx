// Forma de envío según el código postal: Santander gratis (en mano); fuera, punto InPost o domicilio.
import { DELIVERY, eur, isSantander, type Delivery } from "../lib/shop";
import "./delivery.css";

export default function DeliveryPick({ cp, value, onChange }: { cp: string; value: Delivery; onChange: (d: Delivery) => void }) {
  if (cp.trim().length !== 5) return null;
  if (isSantander(cp))
    return (
      <div className="dl-pick dl-free">
        <b>Santander · Gratis</b>
        <span>Te lo llevamos en mano.</span>
      </div>
    );
  return (
    <fieldset className="dl-pick">
      <legend>Envío</legend>
      {(Object.keys(DELIVERY) as Delivery[]).map((k) => (
        <label key={k} className={`dl-opt${value === k ? " on" : ""}`}>
          <input type="radio" name="delivery" checked={value === k} onChange={() => onChange(k)} />
          <span className="dl-txt">
            <b>{DELIVERY[k].title}</b>
            <small>{DELIVERY[k].sub}</small>
          </span>
          <strong>{eur(DELIVERY[k].cents)}</strong>
        </label>
      ))}
    </fieldset>
  );
}
