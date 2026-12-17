import "./delivery.css";
// Línea de tiempo del pedido en el carrito: hoy → preparación → entrega.
// En diciembre (hasta el 20) promete la entrega antes de Navidad; el resto del año, en unos días.
const fmt = (d: Date) => d.toLocaleDateString("es-ES", { day: "numeric", month: "short" }).replace(".", "");

export default function DeliverySteps({ late = false }: { late?: boolean }) {
  const now = new Date();
  const xmas = now.getMonth() === 11 && now.getDate() <= 20;
  const steps = [
    { icon: "bag", when: `Hoy, ${fmt(now)}`, what: "Pedido" },
    { icon: "press", when: "Preparación", what: "" },
    { icon: "box", when: late ? "Sale desde el 28 dic" : xmas ? "Antes del 25 dic" : "En 3–5 días", what: late ? "Sudaderas básicas" : "Entrega" },
  ];
  const ICONS: Record<string, string> = {
    bag: "M6 7h12l-1 13H7L6 7Zm3 0V6a3 3 0 0 1 6 0v1",
    press: "M4 6h16v4H4zM7 10v4h10v-4M5 18h14",
    box: "M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm0 0L12 12l9-4.5M12 12v9",
  };
  return (
    <ol className="dl-steps" aria-label="Cuándo te llega">
      {steps.map((s) => (
        <li key={s.icon}>
          <span className="dl-ic" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
              <path d={ICONS[s.icon]} />
            </svg>
          </span>
          <b>{s.when}</b>
          {s.what && <small>{s.what}</small>}
        </li>
      ))}
    </ol>
  );
}
