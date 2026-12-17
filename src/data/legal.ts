// Datos del vendedor para las páginas legales (aviso legal, privacidad, condiciones, cookies)
export const SELLER = {
  name: "Isowear S.L.",
  // CIF de la sociedad (B…). Mientras esté vacío no se muestra. La LSSI pide NIF/CIF y los datos del Registro Mercantil.
  nif: "",
  // Falta la dirección postal completa (calle, número, CP). La LSSI pide el domicilio del titular.
  address: "Santander (Cantabria), España",
  email: "hola@isowear.es",
  supportEmail: "hola@isowear.es",
  whatsapp: "https://wa.me/34690342138",
  brand: "ISO",
  web: "isowear.es",
};

export const LEGAL_UPDATED = "4 de diciembre de 2026";

export const LEGAL_LINKS = [
  { href: "/aviso-legal", label: "Aviso legal" },
  { href: "/privacidad", label: "Privacidad" },
  { href: "/envios", label: "Envíos" },
  { href: "/condiciones", label: "Condiciones de venta" },
  { href: "/cookies", label: "Cookies" },
];
