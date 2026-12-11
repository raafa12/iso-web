// Fotos de la sesión de diciembre (máx. 3 por prenda), por id de prenda.
// Básicos: visibles para todos. Drop: se ven cuando abre el drop (antes la prenda va velada);
// en modo prueba (?fotos, o isowear.es/prueba) se ven ya.
export interface Foto {
  src: string;
  thumb: string;
  wide?: boolean; // foto horizontal: se ve entera sobre fondo oscuro
  pos?: string; // object-position si el recorte vertical corta mal
  hover?: boolean; // la que sale al pasar el ratón por la tarjeta (si no, la primera)
  cover?: boolean; // portada de la tarjeta (al pasar el ratón sale la prenda de delante)
  model?: { size: string; height: string; she?: boolean }; // talla que lleva el modelo y lo que mide (se ve sobre la foto)
}

const f = (name: string, o: Partial<Foto> = {}): Foto => ({ src: `/fotos/${name}.webp?v=4`, thumb: `/fotos/${name}-t.webp?v=4`, ...o });

// Modelos: talla que llevan y altura
const chicaBlanca = { size: "S", height: "1,70", she: true };
const chicaNegra = { size: "S", height: "1,73", she: true };
const sudadera = { size: "XL", height: "1,84" };
const notLike = { size: "M", height: "1,84" };
const missHer = { size: "M", height: "1,90" };
const isolate = { size: "L", height: "1,88" };
const drip = { size: "L", height: "1,84" };

export const FOTOS: Record<string, Foto[]> = {
  "iso-classic-tee-black": [f("classic-tee-black-1", { model: chicaNegra }), f("classic-tee-black-2")],
  "iso-classic-tee-white": [f("classic-tee-white-1", { cover: true, model: chicaBlanca }), f("classic-tee-white-2")],
  "iso-classic-hoodie-black": [f("classic-hoodie-black-1", { cover: true, model: sudadera }), f("classic-hoodie-black-3", { model: sudadera })],
  "isolation-isolate-yourself": [f("isolate-yourself-1", { model: isolate }), f("isolate-yourself-2", { model: isolate })],
  "isolation-not-like-them": [f("not-like-them-1", { model: notLike }), f("not-like-them-2", { cover: true, model: notLike })],
  "isolation-if-you-miss-her": [f("if-you-miss-her-1", { cover: true, model: missHer })],
  // Sudadera gris: portada la prenda sola; al pasar el ratón, el modelo de lado; última, el detalle de la manga
  "iso-classic-hoodie-grey": [f("classic-hoodie-grey-lado", { hover: true }), f("classic-hoodie-grey-detalle")],
  // Camiseta gris: portada la prenda sola; al pasar el ratón, el modelo de cerca; última, de cuerpo entero
  "iso-classic-tee-grey": [f("classic-tee-grey-cerca", { hover: true }), f("classic-tee-grey-cuerpo")],
  // Drip Hoodie: en la tarjeta, la prenda sola por delante; al pasar el ratón, el modelo de espaldas
  "isolation-drip-hoodie": [f("drip-hoodie-espalda", { hover: true, model: drip }), f("drip-hoodie-delante", { model: drip })],
};
