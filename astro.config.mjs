// Astro: generación estática del shell de la landing.
// Solo 3 bloques serán islas Preact (Fase 1, ver odd/tasks/astro-migracion.md).
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

export default defineConfig({
  integrations: [preact({ compat: false })],
  build: {
    inlineStylesheets: 'auto',
  },
});
