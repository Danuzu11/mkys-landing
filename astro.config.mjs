// Astro: generación estática del shell de la landing.
// Solo 3 bloques son islas Preact (Fase 1, ver odd/tasks/astro-migracion.md).
// Fase 2: adaptador Node en modo standalone — las páginas siguen
// pre-renderizadas y sólo las rutas /api corren en el servidor.
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import node from '@astrojs/node';

export default defineConfig({
  integrations: [preact({ compat: false })],
  adapter: node({ mode: 'standalone' }),
  build: {
    inlineStylesheets: 'auto',
  },
});
