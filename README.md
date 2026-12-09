# Remodelaciones Jeffrey — Sitio Web Comercial

Sitio web comercial desarrollado con **Vite**, **HTML5 semántico**, **CSS3** y **Vanilla JavaScript (ES6+)** para **Remodelaciones Jeffrey** (cobertura exclusiva en la Gran Área Metropolitana — GAM, Costa Rica).

## Estructura principal

- `index.html`: Estructura semántica, metadatos SEO, Open Graph y JSON-LD (`HomeAndConstructionBusiness`).
- `src/style.css`: Sistema de diseño arquitectónico adaptable (negro carbón, marfil, grises y acentos dorados discretos).
- `src/main.js`: Punto de entrada principal ES6+.
- `src/data/config.js`: Configuración centralizada del negocio, servicios y variable `WHATSAPP_NUMBER`.
- `src/data/projects.js`: Catálogo curado de fotografías reales, parejas verificadas de antes/después y videos en sitio.
- `src/components/`: Módulos reutilizables (`navigation.js`, `services.js`, `beforeAfter.js`, `gallery.js`, `whatsapp.js`).
- `public/images/Trabajos/`: Fotografías y videos originales intactos.
- `public/images/optimized/thumbs/`: Miniaturas optimizadas para carga rápida en la galería.

## Comandos

```bash
# Instalar dependencias (si aún no están instaladas)
npm install

# Ejecutar servidor de desarrollo
npm run dev

# Generar versión optimizada de producción en dist/
npm run build

# Previsualizar el build de producción localmente
npm run preview
```

## Configuración del número de WhatsApp

Edite `src/data/config.js` y asigne el número con código de país (sin `+`, espacios ni guiones) en `WHATSAPP_NUMBER`:

```js
WHATSAPP_NUMBER: '50688888888',
```
