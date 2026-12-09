// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://isowear.es',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/validar') && !page.includes('/perchero') && !page.includes('/pedidos') && !page.includes('/test-pedido') && !page.includes('/acceso') && !page.includes('/pago') && !page.includes('/p/') && !page.endsWith('/drop/'),
    }),
    react(),
  ],
  vite: {
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client'],
    },
  },
});
