// Fotos reales de las prendas (colección, perchero y drop):
//  - tarjeta: al pasar el ratón sale la foto puesta en vez de la espalda
//  - ficha: cuadrícula tipo tienda (delante y detrás arriba, las fotos debajo); en el móvil, tira deslizable
// Modo prueba: solo aparecen si el navegador ha abierto la web con ?fotos (ver Layout.astro).
// Para publicarlas para todos: que usePreview() devuelva siempre true (o quitar la condición).
import { useEffect, useRef, useState } from "react";
import { FOTOS, type Foto } from "../data/fotos";
import "./sheet-photos.css";

const KEY = "iso-preview";
function previewOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
// Se lee después de montar para que el HTML del servidor y el del navegador coincidan
export function usePreview() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(previewOn() || document.documentElement.classList.contains("preview")), []);
  return on;
}

// Públicas para todos. Las del drop no se ven mientras la prenda esté velada (hasta que abra el drop),
// salvo en modo prueba (?fotos), que quita el velo.
export function usePhotos(id: string | undefined): Foto[] {
  return id ? FOTOS[id] ?? [] : [];
}

// Foto de modelo como portada de la tarjeta (si la prenda tiene una marcada)
export function useCoverPhoto(id: string): string | null {
  return usePhotos(id).find((p) => p.cover)?.src ?? null;
}

export function useCardPhoto(id: string): string | null {
  const list = usePhotos(id);
  return (list.find((p) => p.hover) ?? list[0])?.src ?? null;
}

const mobileOrder = (i: number, _packs: number) => i; // mismo orden que en el ordenador

export function Gallery({
  shots,
  photos,
  name,
  badge = null,
  className = "",
  labels = ["delante", "detrás"],
  start = null,
}: {
  shots: string[]; // fotos de producto (delante, detrás)
  labels?: string[];
  start?: string | null; // foto con la que se abre (la de portada); si no, la primera
  photos: Foto[];
  name: string;
  badge?: string | null;
  className?: string;
}) {
  const items = [
    ...shots.map((src, i) => ({ src, kind: "pack", alt: `${name}, ${labels[i] ?? ""}`, model: undefined as Foto["model"] })),
    ...photos.map((p, i) => ({ src: p.src, kind: "photo", alt: `${name}, foto ${i + 1}`, model: p.model })),
  ];
  // La talla y altura del modelo solo debajo de la primera foto en la que sale
  const firstModel = items.findIndex((it) => it.model);
  items.forEach((it, i) => { if (i !== firstModel) it.model = undefined; });
  // Móvil: carrusel (foto grande que se desliza) + miniaturas debajo, en el orden del carrusel
  const order = items.map((_, i) => i).sort((x, y) => mobileOrder(x, shots.length) - mobileOrder(y, shots.length));
  const strip = useRef<HTMLDivElement>(null);
  const figs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const key = items.map((it) => it.src).join("|");
  // Al abrir siempre en la primera foto. En iPhone el carrusel a veces se recoloca al cargar las fotos,
  // así que se vuelve a poner al principio un par de veces mientras no lo hayas tocado.
  const touched = useRef(false);
  useEffect(() => {
    touched.current = false;
    const s = Math.max(0, start ? items.findIndex((it) => it.src === start) : 0);
    setActive(Math.max(0, order.indexOf(s)));
    const reset = () => { if (!touched.current) strip.current?.scrollTo({ left: s ? figs.current[s]?.offsetLeft ?? 0 : 0 }); };
    reset();
    const t1 = setTimeout(reset, 120), t2 = setTimeout(reset, 450);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [key, start]);
  function onScroll() {
    const el = strip.current;
    if (!el) return;
    // la foto activa es la que está pegada a la izquierda (la última, si ya no se puede deslizar más)
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    let best = atEnd ? order.length - 1 : 0, bestD = Infinity;
    if (!atEnd) order.forEach((i, v) => {
      const f = figs.current[i];
      if (!f) return;
      const d = Math.abs(f.offsetLeft - el.scrollLeft);
      if (d < bestD) { bestD = d; best = v; }
    });
    if (best !== active) setActive(best);
  }
  function go(v: number) {
    touched.current = true;
    const f = figs.current[order[v]], el = strip.current;
    if (!f || !el) return;
    el.scrollTo({ left: f.offsetLeft, behavior: "smooth" });
    setActive(v);
  }
  return (
    <div className={`ps-gallery-wrap ${className}`}>
      <div className="ps-gallery" ref={strip} onScroll={onScroll} onTouchStart={() => { touched.current = true; }} onPointerDown={() => { touched.current = true; }}>
        {badge && <span className={`ps-badge big${badge === "New" ? " new" : ""}`}>{badge}</span>}
        {items.map((it, i) => (
          // Mismo orden en móvil y ordenador: producto primero y luego las fotos
          <figure
            key={it.src}
            ref={(el) => { figs.current[i] = el; }}
            className={`ps-g ps-g-${it.kind}`}
            style={{ ["--m" as string]: mobileOrder(i, shots.length) }}
          >
            <div className="ps-g-img">
              <img src={it.src} alt={it.alt} loading={i <= shots.length ? "eager" : "lazy"} draggable={false} />
            </div>
            {it.model && (
              <figcaption className="ps-g-model">
                {it.model.she ? "La modelo" : "El modelo"} lleva una {it.model.size} y mide {it.model.height} m
              </figcaption>
            )}
          </figure>
        ))}
      </div>
      {items.length > 1 && (
        <div className="ps-thumbs" role="tablist" aria-label={`Fotos de ${name}`}>
          {order.map((i, v) => (
            <button
              key={items[i].src}
              type="button"
              role="tab"
              aria-selected={v === active}
              aria-label={items[i].alt}
              className={`ps-thumb-btn ps-g-${items[i].kind}${v === active ? " on" : ""}`}
              onClick={() => go(v)}
            >
              <img src={items[i].src} alt="" loading="lazy" draggable={false} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
