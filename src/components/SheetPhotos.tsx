// Fotos reales de la prenda dentro de la ficha (colección, perchero y preventa).
// Modo prueba: solo aparecen si el navegador ha abierto la web con ?fotos (ver Layout.astro).
import { useEffect, useState } from "react";
import { FOTOS, type Foto } from "../data/fotos";
import "./sheet-photos.css";

const KEY = "iso-preview";
export function previewOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
export function usePreview() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(previewOn()), []);
  return on;
}

// idx = foto que se está viendo (null = la prenda delante/detrás). Al cambiar de prenda vuelve a la prenda.
export function useSheetPhotos(id: string | undefined) {
  const on = usePreview();
  const list: Foto[] = on && id ? FOTOS[id] ?? [] : [];
  const [sel, setSel] = useState<{ id: string; i: number } | null>(null);
  const idx = sel && sel.id === id && sel.i < list.length ? sel.i : null;
  return {
    list,
    idx,
    show: (i: number) => id && setSel({ id, i }),
    clear: () => setSel(null),
    // tocar la foto: pasa a la siguiente; después de la última, vuelve a la prenda
    next: () => id && idx != null && setSel(idx + 1 < list.length ? { id, i: idx + 1 } : null),
  };
}

export function PhotoLayer({ foto, alt }: { foto: Foto; alt: string }) {
  return (
    <img
      key={foto.src}
      className={`ps-photo${foto.wide ? " wide" : ""}`}
      src={foto.src}
      alt={alt}
      style={foto.pos ? { objectPosition: foto.pos } : undefined}
      draggable={false}
    />
  );
}

export function PhotoThumbs({ list, idx, onPick, name }: { list: Foto[]; idx: number | null; onPick: (i: number) => void; name: string }) {
  return (
    <>
      {list.map((p, i) => (
        <button
          key={p.src}
          type="button"
          className={`ps-tog-ph${idx === i ? " on" : ""}`}
          aria-pressed={idx === i}
          aria-label={`${name}, foto ${i + 1}`}
          onClick={() => onPick(i)}
        >
          <img src={p.thumb} alt="" draggable={false} />
        </button>
      ))}
    </>
  );
}
