// Fotos de la sesión de diciembre (máx. 3 por prenda), por id de prenda.
// De momento solo se ven en modo prueba: abre la web con ?fotos (se recuerda en ese navegador; ?fotos=off lo quita).
// Cuando estén aprobadas: quitar la condición de usePreview() en src/components/SheetPhotos.tsx.
export interface Foto {
  src: string;
  thumb: string;
  wide?: boolean; // foto horizontal: se ve entera sobre fondo oscuro
  pos?: string; // object-position si el recorte vertical corta mal
  hover?: boolean; // la que sale al pasar el ratón por la tarjeta (si no, la primera)
  model?: { size: string; height: string; she?: boolean }; // talla que lleva el modelo y lo que mide (se ve sobre la foto)
}

const f = (name: string, o: Partial<Foto> = {}): Foto => ({ src: `/fotos/${name}.webp`, thumb: `/fotos/${name}-t.webp`, ...o });

// Modelos: talla que llevan y altura
const chicaBlanca = { size: "S", height: "1,70", she: true };
const chicaNegra = { size: "S", height: "1,73", she: true };
const sudadera = { size: "XL", height: "1,84" };
const notLike = { size: "M", height: "1,84" };
const missHer = { size: "M", height: "1,90" };
const isolate = { size: "L", height: "1,88" };

export const FOTOS: Record<string, Foto[]> = {
  "iso-classic-tee-black": [f("classic-tee-black-1", { model: chicaNegra }), f("classic-tee-black-2", { model: chicaNegra })],
  "iso-classic-tee-white": [f("classic-tee-white-1", { model: chicaBlanca }), f("classic-tee-white-2", { model: chicaBlanca })],
  "iso-classic-hoodie-black": [f("classic-hoodie-black-1", { hover: true, model: sudadera }), f("classic-hoodie-black-2", { model: sudadera }), f("classic-hoodie-black-3", { model: sudadera })],
  "isolation-isolate-yourself": [f("isolate-yourself-1", { model: isolate }), f("isolate-yourself-2", { model: isolate })],
  "isolation-not-like-them": [f("not-like-them-1", { model: notLike }), f("not-like-them-2", { hover: true, model: notLike }), f("not-like-them-3", { wide: true, model: notLike })],
  "isolation-if-you-miss-her": [f("if-you-miss-her-1", { model: missHer })],
};
