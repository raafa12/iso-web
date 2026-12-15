// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://isowear.es',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/validar') && !page.includes('/perchero') && !page.includes('/pedidos') && !page.includes('/test-pedido') && !page.includes('/pago') && !page.includes('/p/') && !page.endsWith('/drop/'),
    }),
    react(),
  ],
  vite: {
    // hora del build: la primera pintura en el navegador coincide con el HTML generado (sin saltos al hidratar)
    define: { __BUILD_TIME__: JSON.stringify(Date.now()) },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client'],
    },
  },
});
