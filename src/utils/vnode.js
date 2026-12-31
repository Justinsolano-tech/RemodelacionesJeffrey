import { createEl, createSvgIcon, isSafeAttributeUrl } from './dom.js';

/**
 * MODELO DECLARATIVO LIGERO (VNODE) ISOMÓRFICO (BUILD SSR + CLIENTE DOM)
 * ======================================================================
 * Permite definir cada plantilla de interfaz una sola vez y convertirla:
 * 1. En Node/Vite (tiempo de compilación) a HTML estático escapado (`vnodeToHtml`).
 * 2. En el navegador a nodos DOM reales seguros (`vnodeToDom`) usando `createEl` y
 *    `createSvgIcon` sin `innerHTML`.
 */

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const URL_ATTRIBUTES = new Set(['href', 'src', 'poster', 'action', 'formaction']);

/**
 * Escapa texto plano y valores de atributo HTML de forma segura.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Convierte camelCase de `dataset` a kebab-case `data-*` (igual que `HTMLElement.dataset`).
 * @param {string} key
 * @returns {string}
 */
function datasetKeyToAttr(key) {
  return `data-${key.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`)}`;
}

/**
 * Crea un descriptor declarativo de elemento HTML.
 * @param {string} tag
 * @param {Record<string, any>} [props]
 * @param {Array<any>} [children]
 */
export function h(tag, props = {}, children = []) {
  return { kind: 'el', tag, props, children };
}

/**
 * Crea un descriptor declarativo de icono SVG compuesto por rutas `<path>`.
 * @param {Record<string, string | number>} attrs
 * @param {Array<Record<string, string | number>>} paths
 */
export function svg(attrs = {}, paths = []) {
  return { kind: 'svg', attrs, paths };
}

/**
 * Materializa un descriptor virtual en un nodo DOM real seguro en el navegador
 * usando exclusivamente `createEl` y `createSvgIcon` (cero `innerHTML`).
 *
 * @param {any} node
 * @returns {Node | null}
 */
export function vnodeToDom(node) {
  if (node === null || node === undefined || node === false) {
    return null;
  }

  if (typeof node === 'string' || typeof node === 'number') {
    return document.createTextNode(String(node));
  }

  if (node.kind === 'svg') {
    return createSvgIcon(node.attrs, node.paths);
  }

  if (node.kind === 'el') {
    const domChildren = (node.children || [])
      .map((child) => vnodeToDom(child))
      .filter((child) => child !== null);
    return createEl(node.tag, node.props, domChildren);
  }

  return null;
}

/**
 * Serializa los atributos de un descriptor `h()` a HTML seguro aplicando las mismas
 * reglas defensivas que `createEl()` (bloqueo de `on*`, validación de esquemas URL
 * y restricción de `styleProps` a custom properties `--*`).
 *
 * @param {Record<string, any>} props
 * @returns {{ attrsStr: string, textProp: string | null }}
 */
function serializePropsToHtml(props = {}) {
  const parts = [];
  let textProp = null;

  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (/^on/i.test(key)) continue;

    if (key === 'text') {
      textProp = String(value);
      continue;
    }

    if (key === 'className') {
      const cls = String(value);
      if (cls) {
        parts.push(`class="${escapeHtml(cls)}"`);
      }
      continue;
    }

    if (key === 'dataset' && typeof value === 'object') {
      for (const [dKey, dVal] of Object.entries(value)) {
        if (dVal === undefined || dVal === null) continue;
        const attrName = datasetKeyToAttr(dKey);
        const strVal = String(dVal);
        parts.push(`${attrName}="${escapeHtml(strVal)}"`);
      }
      continue;
    }

    if (key === 'styleProps' && typeof value === 'object') {
      const styleRules = [];
      for (const [propName, propVal] of Object.entries(value)) {
        if (propName.startsWith('--') && propVal !== undefined && propVal !== null) {
          styleRules.push(`${escapeHtml(propName)}: ${escapeHtml(propVal)};`);
        }
      }
      if (styleRules.length > 0) {
        parts.push(`style="${styleRules.join(' ')}"`);
      }
      continue;
    }

    if (typeof value === 'boolean') {
      if (value) {
        parts.push(escapeHtml(key));
      }
      continue;
    }

    const attrName = key.toLowerCase();
    const strVal = String(value);
    if (URL_ATTRIBUTES.has(attrName) && !isSafeAttributeUrl(strVal)) {
      continue;
    }
    parts.push(`${escapeHtml(key)}="${escapeHtml(strVal)}"`);
  }

  return {
    attrsStr: parts.length > 0 ? ` ${parts.join(' ')}` : '',
    textProp,
  };
}

/**
 * Serializa un descriptor virtual a cadena HTML escapada (solo para SSR/build en Node
 * o pruebas de equivalencia; nunca se inyecta con `innerHTML` en cliente).
 *
 * @param {any} node
 * @returns {string}
 */
export function vnodeToHtml(node) {
  if (node === null || node === undefined || node === false) {
    return '';
  }

  if (typeof node === 'string' || typeof node === 'number') {
    return escapeHtml(node);
  }

  if (node.kind === 'svg') {
    const svgAttrs = Object.entries(node.attrs || {})
      .filter(([k, v]) => !/^on/i.test(k) && v !== undefined && v !== null)
      .map(([k, v]) => `${escapeHtml(k)}="${escapeHtml(v)}"`)
      .join(' ');
    const pathsHtml = (node.paths || [])
      .map((pathAttrs) => {
        const pAttrs = Object.entries(pathAttrs)
          .filter(([k, v]) => !/^on/i.test(k) && v !== undefined && v !== null)
          .map(([k, v]) => `${escapeHtml(k)}="${escapeHtml(v)}"`)
          .join(' ');
        return `<path${pAttrs ? ` ${pAttrs}` : ''}></path>`;
      })
      .join('');
    return `<svg${svgAttrs ? ` ${svgAttrs}` : ''}>${pathsHtml}</svg>`;
  }

  if (node.kind === 'el') {
    const tag = node.tag;
    const { attrsStr, textProp } = serializePropsToHtml(node.props);

    if (VOID_TAGS.has(tag.toLowerCase())) {
      return `<${tag}${attrsStr} />`;
    }

    const innerParts = [];
    if (textProp !== null) {
      innerParts.push(escapeHtml(textProp));
    }
    for (const child of node.children || []) {
      const rendered = vnodeToHtml(child);
      if (rendered) innerParts.push(rendered);
    }

    return `<${tag}${attrsStr}>${innerParts.join('')}</${tag}>`;
  }

  return '';
}
