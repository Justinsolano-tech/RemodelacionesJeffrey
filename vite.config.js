import fs from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import {
  injectPrerenderedContent,
  renderRobotsTxt,
  renderSitemapXml,
} from './src/prerender/renderStaticSections.js';

/**
 * Sincroniza `public/robots.txt` y `public/sitemap.xml` con `SITE_CONFIG.siteUrl`
 * solo cuando cambia su contenido, manteniéndolos alineados en `dev` y `build`.
 */
function syncPublicSeoFiles(rootDir) {
  const targets = [
    { path: resolve(rootDir, 'public/robots.txt'), content: renderRobotsTxt() },
    { path: resolve(rootDir, 'public/sitemap.xml'), content: renderSitemapXml() },
  ];

  for (const target of targets) {
    const current = fs.existsSync(target.path) ? fs.readFileSync(target.path, 'utf8') : null;
    if (current !== target.content) {
      fs.writeFileSync(target.path, target.content, 'utf8');
    }
  }
}

/**
 * Plugin ligero de pre-renderizado estático en compilación y servidor de desarrollo.
 * Garantiza que `index.html`, `404.html`, `robots.txt` y `sitemap.xml` consuman
 * `SITE_CONFIG` y `src/data/` como única fuente de verdad.
 */
function staticContentPrerenderPlugin() {
  const rootDir = import.meta.dirname;

  return {
    name: 'remodelaciones-jeffrey-prerender',
    buildStart() {
      syncPublicSeoFiles(rootDir);
    },
    configureServer() {
      syncPublicSeoFiles(rootDir);
    },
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
