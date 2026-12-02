// Fotos de la sesión de diciembre (máx. 3 por prenda), por id de prenda.
// De momento solo se ven en modo prueba: abre la web con ?fotos (se recuerda en ese navegador; ?fotos=off lo quita).
// Cuando estén aprobadas: quitar la condición de usePreview() en src/components/SheetPhotos.tsx.
export interface Foto {
  src: string;
  thumb: string;
  wide?: boolean; // foto horizontal: se ve entera sobre fondo oscuro
  pos?: string; // object-position si el recorte vertical corta mal
  hover?: boolean; // la que sale al pasar el ratón por la tarjeta (si no, la primera)
}

const f = (name: string, o: Partial<Foto> = {}): Foto => ({ src: `/fotos/${name}.webp`, thumb: `/fotos/${name}-t.webp`, ...o });

export const FOTOS: Record<string, Foto[]> = {
  "iso-classic-tee-black": [f("classic-tee-black-1"), f("classic-tee-black-2")],
  "iso-classic-tee-white": [f("classic-tee-white-1"), f("classic-tee-white-2")],
  "iso-classic-hoodie-black": [f("classic-hoodie-black-1"), f("classic-hoodie-black-2", { hover: true }),f("classic-hoodie-black-3")],
  "isolation-isolate-yourself": [f("isolate-yourself-1"), f("isolate-yourself-2")],
  "isolation-not-like-them": [f("not-like-them-1"), f("not-like-them-2", { hover: true }), f("not-like-them-3", { wide: true })],
  "isolation-if-you-miss-her": [f("if-you-miss-her-1")],
};
