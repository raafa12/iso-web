// Botón del carrito dentro de la ficha de una prenda (la ficha tapa el carrito de arriba).
// El número lo mantiene al día el carrito (data-cart-count); al montar lo lee del carrito guardado.
import { useEffect, useRef } from "react";

const count = () => {
  try {
    const all = window.ISOCart?.getAll?.() ?? JSON.parse(localStorage.getItem("iso_cart") || "[]");
    return (all as { qty: number }[]).reduce((s, i) => s + (Number(i.qty) || 0), 0);
  } catch {
    return 0;
  }
};

// El carrito se abre por encima de la ficha: al cerrarlo, sigues en la prenda
export default function SheetCart() {
  const badge = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const n = count();
    if (badge.current) {
      badge.current.textContent = String(n);
      badge.current.style.display = n > 0 ? "flex" : "none";
    }
  }, []);
  return (
    <button
      type="button"
      className="ps-cartbtn"
      aria-label="Ver carrito"
      onClick={() => window.ISOCart?.open()}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="18" cy="20" r="1.4" />
        <path d="M2.5 3.5h2.6l2.3 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2l1.6-7.3H6" />
      </svg>
      <span className="ps-cartbtn-n" ref={badge} data-cart-count style={{ display: "none" }}>0</span>
    </button>
  );
}
