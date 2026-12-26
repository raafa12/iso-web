// Comprar desde la ficha de la prenda, sin pasar por el carrito. Orden de los pagos:
//   - "Añadir al carrito" arriba, para quien quiera llevarse varias cosas
//   - Apple Pay / Google Pay (Stripe): abre el monedero directamente
//   - Bizum: abre la hoja de Bizum
//   - Contrarreembolso y tarjeta: lo meten en el carrito y abren el formulario con ese pago ya elegido
import { rememberPurchase } from "../lib/track";
import { useState } from "react";
import ExpressPay from "./ExpressPay";
import BizumSheet from "./BizumSheet";
import "./buy-now.css";
import PayButtons, { ApplePayPreview, type PickMethod } from "./PayButtons";
import { STRIPE_ENABLED, eur, isDemo, packDiscount } from "../lib/shop";

export type BuyLine = { id: string; name: string; size: string; price: number; was?: number; image: string };

export default function BuyNow({
  line,
  qty,
  close,
  onAddToCart,
  added = false,
}: {
  line: BuyLine;
  qty: number;
  close: () => void;
  onAddToCart: () => void;
  added?: boolean;
}) {
  const total = eur(line.price * qty - packDiscount([{ id: line.id, price: line.price, qty }]));
  const [bizum, setBizum] = useState(false);
  const demo = isDemo(); // vista de prueba (?demo): se ven todos los pagos aunque Stripe no esté activado
  const card = STRIPE_ENABLED || demo;
  const checkout = (pay: PickMethod) => {
    window.ISOCart?.add(line, qty);
    close();
    window.setTimeout(() => window.ISOCart?.checkout?.(pay), 50);
  };
  return (
    <div className="buy-now">
      <button type="button" className="buy-cart" onClick={onAddToCart} disabled={added}>
        {added ? "Añadido ✓" : `Añadir al carrito · ${total}`}
      </button>
      <PayButtons
        card={card}
        wallet={
          STRIPE_ENABLED ? (
            <ExpressPay
              cart={[{ ...line, qty }]}
              orText={null}
              onPaid={(code) => {
                rememberPurchase({ code, ids: [line.id], value_cents: line.price * qty - packDiscount([{ id: line.id, price: line.price, qty }]), num: qty });
                location.href = `/pago?estado=ok&code=${code}`;
              }}
            />
          ) : demo ? <ApplePayPreview /> : null
        }
        onPick={(m) => (m === "bizum" ? setBizum(true) : checkout(m))}
      />
      {bizum && <BizumSheet line={line} qty={qty} onClose={() => setBizum(false)} />}
    </div>
  );
}
