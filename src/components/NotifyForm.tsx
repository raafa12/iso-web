// Formulario "Avísame": deja el correo en /api/waitlist.
//   - Preventa (página): aviso general de cuando abre
//   - Prenda del drop: además guarda qué prenda quiere (correo "te avisamos por la X")
//   - Clásico sin stock (source "stock"): solo aviso de cuando vuelva esa prenda
import ShareWhatsApp from "./ShareWhatsApp";
import { useRef, useState } from "react";
import "./presale.css";

export default function NotifyForm({
  compact = false,
  featured = false,
  source = "preventa-isolation",
  productId,
  productName,
  title = "Avísame cuando abra",
  hint,
  label = "Avísame",
  okText = "Hecho. Te avisamos por correo en cuanto salga el drop.",
}: {
  compact?: boolean;
  featured?: boolean;
  source?: string;
  productId?: string;
  productName?: string;
  title?: string;
  hint?: string;
  label?: string;
  okText?: string;
}) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");
  const hp = useRef<HTMLInputElement>(null);
  const idBase = `ps-mail-${productId ?? (compact ? "c" : "p")}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setState("error");
      setMsg("Revisa el correo");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          source,
          product_id: productId,
          product_name: productName,
          website: hp.current?.value ?? "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se ha podido guardar");
      // Diagnóstico: con ?debugmail en la URL se ve qué ha pasado con el correo
      if (/[?&]debugmail/.test(location.search)) alert(`Correo: ${data.mail ?? "sin dato"}${data.already ? " (ya estaba apuntado)" : ""}`);
      setState("ok");
    } catch (err) {
      setState("error");
      setMsg(err instanceof Error ? err.message : "No se ha podido guardar");
    }
  }

  if (state === "ok")
    return featured ? (
      <div className="ps-notify featured ok">
        <p className="ps-pri-kicker">● Estás dentro</p>
        <p className="ps-pri-sub"><b>14.12 · 20:00</b>. No llegues tarde.</p>
        <p className="ps-pri-share">Pásaselo a quien no se lo deba perder.</p>
        <ShareWhatsApp
          link="/drop001?utm_source=whatsapp&utm_medium=share&utm_campaign=lista"
          text={"Drop 001 de ISO. Lunes 14 a las 20:00.\nApúntate al acceso prioritario 👇"}
        />
      </div>
    ) : (
      <p className={`ps-notify ok${compact ? " compact" : ""}`}>{okText}</p>
    );
  return (
    <form className={`ps-notify${compact ? " compact" : ""}${featured ? " featured" : ""}`} onSubmit={submit} noValidate>
      {featured && (
        <>
          <p className="ps-pri-kicker">● Lista prioritaria</p>
          <p className="ps-pri-sub">No es para todos. Solo para los de la lista.</p>
        </>
      )}
      {!compact && !featured && (
        <p className="ps-notify-t">
          <b>{title}</b>
        </p>
      )}
      {hint && <p className="ps-notify-hint">{hint}</p>}
      <input ref={hp} type="text" name="website" tabIndex={-1} autoComplete="off" className="ps-hp" aria-hidden="true" />
      <div className="ps-notify-row">
        <label className="sr-only" htmlFor={idBase}>Tu correo</label>
        <input
          id={idBase}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="tu@correo.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state === "error") setState("idle");
          }}
          required
        />
        <button type="submit" disabled={state === "sending"}>{state === "sending" ? "…" : label}</button>
      </div>
      {state === "error" && <p className="ps-notify-err">{msg}</p>}
      <p className="legal-note">Te mandaremos los avisos del drop. Te puedes dar de baja cuando quieras. <a href="/privacidad" target="_blank">Privacidad</a>.</p>
    </form>
  );
}
