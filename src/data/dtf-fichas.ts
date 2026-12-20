// Ficha DTF de cada prenda: qué piezas lleva, a qué medida (según la talla) y en qué color.
// Es la referencia fija para preparar los pedidos de DTF: no se inventan medidas, se cogen de aquí.
// Tallas: "peq" = XS–S, "gra" = M–2XL (dic 2026). Plancha: 38 × 38 cm.
// Las medidas marcadas con `confirmar` están pendientes del OK de Rafa.

export type Tier = "peq" | "gra";
export const tierOf = (size: string): Tier => (size === "XS" || size === "S" ? "peq" : "gra");

export type Pieza = {
  key: string;            // nombre del archivo/pieza
  nombre: string;         // cómo se llama en el pedido
  donde: string;          // posición en la prenda
  color: string;
  medida: Record<Tier, string>;
  confirmar?: string;     // duda pendiente
};

const pechoISO = (color: string): Pieza => ({
  key: `iso_pecho_9cm_${color === "blanco" ? "blanco" : "negro"}`,
  nombre: "Logo ISO pecho (corazón)",
  donde: "Delante, lado del corazón",
  color: `${color} entero`,
  medida: { peq: "9 cm ancho", gra: "9 cm ancho" },
});

// Drop 001 · Isolation (todo en blanco entero, sin balón azul)
export const FICHAS_DROP: Record<string, Pieza[]> = {
  "isolation-not-like-them": [
    { key: "nlt_texto", nombre: "NOT LIKE THEM", donde: "Delante", color: "blanco entero", medida: { peq: "25 cm ancho", gra: "25 cm ancho" } },
    { key: "nlt_ovejas", nombre: "Ovejas", donde: "Espalda", color: "blanco entero", medida: { peq: "29 × 34,8 cm", gra: "29 × 34,8 cm" } },
    { key: "nlt_logo", nombre: "Logo ISO bajo las ovejas", donde: "Espalda, debajo de las ovejas", color: "blanco entero", medida: { peq: "9 cm ancho", gra: "9 cm ancho" }, confirmar: "¿con la frase BASKETBALL CLOTHING BRAND o solo ISO como el del pecho?" },
  ],
  "isolation-isolate-yourself": [
    pechoISO("blanco"),
    { key: "iso_espalda", nombre: "Isolate Yourself (espalda)", donde: "Espalda", color: "blanco entero", medida: { peq: "1 pieza, 36 cm alto (figura 21 cm)", gra: "2 piezas: texto 27,4 × 14,9 + figura 29,4 cm alto" } },
  ],
  "isolation-if-you-miss-her": [
    { key: "miss_her", nombre: "If you miss her, call for an ISO", donde: "Espalda", color: "blanco entero", medida: { peq: "28 cm ancho", gra: "28 cm ancho" }, confirmar: "¿se queda en 28 cm o la subimos en M–2XL?" },
  ],
  "isolation-drip-hoodie": [
    pechoISO("blanco"),
    { key: "drip", nombre: "ISO goteante", donde: "Espalda", color: "blanco entero", medida: { peq: "30 cm ancho", gra: "36 cm ancho" } },
  ],
};

// Básicos: logo clásico (balón azul) o de un color (-mono). Blanco en prendas negras, negro en blancas y grises.
export function fichaBasico(productId: string): Pieza[] {
  const mono = productId.endsWith("-mono");
  const black = productId.includes("-black");
  const tinta = black ? "blanco" : "negro";
  if (productId.startsWith("iso-classic-hoodie")) {
    return [{ key: `iso_pecho_9cm_${tinta}${mono ? "" : "_azul"}`, nombre: "Logo ISO sudadera básica", donde: "Delante, pecho", color: mono ? `${tinta} entero` : `${tinta} con balón azul`, medida: { peq: "9 cm ancho", gra: "9 cm ancho" }, confirmar: "¿logo de 9 cm en el pecho o grande como la camiseta?" }];
  }
  return [{ key: `clasico_30cm_${tinta}${mono ? "" : "_azul"}`, nombre: "Logo clásico camiseta básica", donde: "Delante, todo el pecho", color: mono ? `${tinta} entero` : `${tinta} con balón azul`, medida: { peq: "30 cm ancho", gra: "30 cm ancho" }, confirmar: "¿en XS–S también 30 cm o algo menos?" }];
}

// Etiqueta de cuello con la talla (todas las prendas): blanca en prendas negras, negra en blancas y grises
export const etiqueta = (productId: string, size: string): Pieza => {
  const black = productId.includes("-black") || productId.startsWith("isolation-");
  return { key: `etiq_${black ? "blanca" : "negra"}_${size === "2XL" ? "XXL" : size}`, nombre: `Etiqueta cuello ${size}`, donde: "Cuello por dentro", color: black ? "blanco" : "negro", medida: { peq: "etiqueta", gra: "etiqueta" } };
};

export const piezasDe = (productId: string, size: string): Pieza[] => [
  ...(FICHAS_DROP[productId] ?? (productId.startsWith("iso-classic") ? fichaBasico(productId) : [])),
  etiqueta(productId, size),
];
