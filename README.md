# Remodelaciones Jeffrey — Sitio Web Comercial

Sitio web comercial desarrollado con **Vite**, **HTML5 semántico**, **CSS3 modular** y **Vanilla JavaScript (ES6+)** para **Remodelaciones Jeffrey** (cobertura exclusiva en la Gran Área Metropolitana — GAM, Costa Rica).

## Estructura principal

- `index.html`: Estructura semántica, metadatos SEO, Open Graph, JSON-LD (`HomeAndConstructionBusiness`) y sprite SVG reutilizable.
- `src/style.css` y `src/styles/`: Sistema de diseño arquitectónico modularizado por dominio (`base.css`, `navigation-hero.css`, `services-ba.css`, `gallery-about.css`, `contact-footer.css`, `modals-animations.css`).
- `src/main.js`: Punto de entrada principal ES6+.
- `src/data/config.js`: Fuente única de verdad para datos del negocio, categorías oficiales, servicios confirmados, opciones del formulario y `WHATSAPP_NUMBER`.
- `src/data/mediaMeta.js`: Dimensiones intrínsecas (`width`/`height`) de originales y miniaturas para `srcset` y prevención de CLS.
- `src/data/projects.js`: Catálogo curado de fotografías reales, parejas verificadas de antes/después y recorridos en video.
- `src/components/`: Módulos de interfaz (`navigation.js`, `services.js`, `beforeAfter.js`, `gallery.js`, `whatsapp.js`).
- `src/utils/dom.js`: Construcción segura de nodos DOM (sin `innerHTML`) y utilidades de accesibilidad modal (`inert`, `trapTabFocus`).
- `public/images/Trabajos/` y `public/images/optimized/thumbs/`: Fotografías, miniaturas optimizadas y videos activos que se incluyen en el build (`dist/`).
- `public/_headers`: Encabezados de seguridad HTTP (CSP, HSTS, `X-Frame-Options`, `Permissions-Policy`, `Referrer-Policy` y `X-Content-Type-Options`).
- `media-archive/`: Respaldo local en el repositorio de las tomas repetidas y videos descartados para conservar el material fuente sin inflar el despliegue en `dist/`.

## Comandos

```bash
# Instalar dependencias
npm install

# Ejecutar servidor de desarrollo
npm run dev

# Generar versión optimizada de producción en dist/
npm run build

# Previsualizar el build de producción localmente
npm run preview
```

## Configuración de WhatsApp y Dominio

- **WhatsApp:** El número oficial (`50684981055`) está configurado en `src/data/config.js` (`SITE_CONFIG.WHATSAPP_NUMBER`) y reflejado en el esquema JSON-LD de `index.html`. Si algún día se cambia, actualice ambos puntos (formato en `config.js`: código de país + número sin `+`, espacios ni guiones).
- **Dominio y HSTS:** Cuando se conecte un dominio propio definitivo, actualice las URLs canónicas/Open Graph en `index.html`, `public/robots.txt` y `public/sitemap.xml`, y evalúe si desea añadir `includeSubDomains; preload` en `Strict-Transport-Security` dentro de `public/_headers`.
