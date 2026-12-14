// Isolation drop: catálogo para el perchero y la tienda mientras no esté en Supabase.
// Las imágenes se rellenan cuando estén las fotos de cada prenda (delante / detrás, fondo transparente).
export interface DropProduct {
  id: string;
  name: string;
  category: string;
  price_cents: number;
  tag?: string;
  sizes: string[];
  description: string;
  image_url: string;
  image_back_url?: string | null;
  image_mono_url?: string | null; // delante con el logo de un solo color (sin el balón azul)
  image_side_url?: string | null; // foto real de lado en la percha (perchero de la home)
  color?: string | null;
}

const SIZES = ["S", "M", "L", "XL", "2XL"]; // sudaderas: la Gildan 18500 de adulto no tiene XS; sí 2XL
const TEE_SIZES = ["XS", "S", "M", "L", "XL"];

// Versión de las fotos del drop: súbela al cambiar una imagen para que nadie vea la antigua guardada
const VD = "?v=6";

export const ISOLATION_DROP: DropProduct[] = [
  {
    id: "isolation-drip-hoodie",
    name: "ISO Drip Hoodie",
    category: "Sudadera · Isolation drop",
    price_cents: 3999,
    tag: "Drop 001",
    sizes: SIZES,
    description: "Sudadera con el logo de ISO goteando en la espalda y el logo en el centro del pecho por delante. Corte hoodie, fit regular.",
    image_url: `/drop/drip-hoodie-front.webp${VD}`,
    image_back_url: `/drop/drip-hoodie-back.webp${VD}`,
    color: "Black",
  },
  {
    id: "isolation-isolate-yourself",
    name: "Isolate Yourself Tee",
    category: "Camiseta · Isolation drop",
    price_cents: 2499,
    tag: "Drop 001",
    sizes: TEE_SIZES,
    description: "Isolate Yourself y Kobe con el brazo escayolado, en la espalda. 100% algodón 200gsm. Fit: Oversize.",
    image_url: `/drop/isolate-yourself-front.webp${VD}`,
    image_back_url: `/drop/isolate-yourself-back.webp${VD}`,
    color: "Black",
  },
  {
    id: "isolation-not-like-them",
    name: "Not Like Them Tee",
    category: "Camiseta · Isolation drop",
    price_cents: 2499,
    tag: "Drop 001",
    sizes: TEE_SIZES,
    description: "Not like them delante y el rebaño con la oveja negra en la espalda. 100% algodón 200gsm. Fit: Oversize.",
    image_url: `/drop/not-like-them-front.webp${VD}`,
    image_back_url: `/drop/not-like-them-back.webp${VD}`,
    color: "Black",
  },
  {
    id: "isolation-if-you-miss-her",
    name: "If You Miss Her Tee",
    category: "Camiseta · Isolation drop",
    price_cents: 2499,
    tag: "Drop 001",
    sizes: TEE_SIZES,
    description: "If you miss her, call... for an ISO. Estampado delantero. 100% algodón 200gsm. Fit: Oversize.",
    image_url: `/drop/if-you-miss-her-front.webp${VD}`,
    color: "Black",
  },
];

// Versión de las fotos de los básicos: súbela al cambiar una imagen para que nadie vea la antigua guardada
const V = "?v=10";
// Siempre a la venta (perchero de la home y /collection). Precios y tallas tienen que coincidir con supabase/tienda.sql
const classicTee = (color: string, slug: string, sizes: string[] = TEE_SIZES): DropProduct => ({
  id: `iso-classic-tee-${slug}`,
  name: "ISO Classic Tee",
  category: "Camiseta · Siempre disponible",
  price_cents: 1999,
  sizes,
  description: "Basic, con el logo de ISO en el pecho, para la calle o la pista. 100% algodón 200gsm. Fit: Oversize.",
  image_url: `/rack/classic-tee-${slug}-front.webp${V}`,
  image_mono_url: `/rack/classic-tee-${slug}-front-mono.webp${V}`,
  image_side_url: `/rack/classic-tee-${slug}-side.webp${V}`,
  image_back_url: `/rack/classic-tee-${slug}-back.webp${V}`,
  color,
});
const classicHoodie = (color: string, slug: string): DropProduct => ({
  id: `iso-classic-hoodie-${slug}`,
  name: "ISO Classic Hoodie",
  category: "Sudadera · Siempre disponible",
  price_cents: 3499,
  sizes: SIZES,
  description: "Corte hoodie, fit regular. Básico imprescindible de ISO.",
  image_url: `/rack/classic-hoodie-${slug}-front.webp${V}`,
  image_mono_url: `/rack/classic-hoodie-${slug}-front-mono.webp${V}`,
  image_side_url: `/rack/classic-hoodie-${slug}-side.webp${V}`,
  image_back_url: `/rack/classic-hoodie-${slug}-back.webp${V}`,
  color,
});

export const ISO_CLASSICS: DropProduct[] = [
  classicTee("Black", "black"),
  classicTee("White", "white"),
  classicTee("Grey", "grey"),
  classicHoodie("Black", "black"),
  classicHoodie("Sport Grey", "grey"),
];

export const PRESALE = {
  // Hasta esta hora la web va en "modo incógnita": sin fecha, sin nombre del drop y sin modelos.
  // Pruebas: ?teaser en la URL fuerza el modo incógnita; ?reveal enseña la web ya destapada.
  reveal: "2026-12-08T17:45:00+01:00",
  show: "2026-12-14T15:00:00+01:00", // desde aquí se ven las prendas (fotos y diseños), pero sin precio hasta "open"
  open: "2026-12-14T20:00:00+01:00",
  close: "2027-12-31T23:59:59+01:00", // sin cierre: se vende hasta que se acaben las unidades
  shipping: "Envío gratis en Santander",
  // ⬇︎ Único dato que falta: el teléfono del Bizum (9 cifras, con o sin espacios). Vacío = "te lo enviamos por WhatsApp".
  bizumPhone: "601105483",
  shippingCents: 499, // fuera de Santander, a domicilio
  pickupCents: 399, // fuera de Santander, punto de recogida InPost
  unitsPerItem: 25, // unidades por prenda (tiene que coincidir con supabase/preventa-isolation.sql)
};
