import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { injectPrerenderedContent } from './src/prerender/renderStaticSections.js';

/**
 * Plugin ligero de pre-renderizado estático en compilación y servidor de desarrollo.
 * Garantiza que el HTML servido contenga desde el primer byte los servicios,
 * comparadores Antes/Después, galería inicial, recorridos en video, opciones del
 * formulario y enlaces reales `wa.me` a partir de la única fuente de verdad (`src/data/`).
 */
function staticContentPrerenderPlugin() {
  return {
    name: 'remodelaciones-jeffrey-prerender',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return injectPrerenderedContent(html);
      },
    },
  };
}

export default defineConfig({
  plugins: [staticContentPrerenderPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        notFound: resolve(import.meta.dirname, '404.html'),
      },
    },
  },
});
