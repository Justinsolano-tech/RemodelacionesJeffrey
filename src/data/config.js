import { IMAGE_DIMENSIONS } from './mediaMeta.js';

/**
 * CONFIGURACIÓN CENTRALIZADA - REMODELACIONES JEFFREY
 * ====================================================
 * Fuente única de verdad para datos del negocio, dominio actual, número oficial
 * de WhatsApp, categorías válidas, escenas del Hero, servicios confirmados y
 * opciones del formulario de cotización.
 *
 * Formato de WHATSAPP_NUMBER:
 * - Código de país (506 para Costa Rica) + número, sin espacios, guiones ni "+".
 *   Ejemplo: '50684981055'.
 * - Si se deja vacío (''), el sitio activa automáticamente un diálogo informativo
 *   con vista previa para copiar el mensaje sin generar enlaces rotos.
 */

export const CATEGORY_DEFINITIONS = Object.freeze({
  remodelaciones: Object.freeze({ id: 'remodelaciones', label: 'Remodelaciones generales' }),
  pintura: Object.freeze({ id: 'pintura', label: 'Pintura' }),
  pisos: Object.freeze({ id: 'pisos', label: 'Pisos' }),
  banos: Object.freeze({ id: 'banos', label: 'Baños' }),
  cocinas: Object.freeze({ id: 'cocinas', label: 'Cocinas' }),
});

export const STAGE_DEFINITIONS = Object.freeze({
  despues: Object.freeze({ id: 'despues', label: 'Acabado final' }),
  antes: Object.freeze({ id: 'antes', label: 'Antes / Proceso' }),
  proceso: Object.freeze({ id: 'proceso', label: 'En ejecución' }),
});

const PRIMARY_WHATSAPP_NUMBER = '50684981055';
const CLEAN_PRIMARY_PHONE = PRIMARY_WHATSAPP_NUMBER.replace(/[^\d]/g, '');

export const SITE_CONFIG = Object.freeze({
  businessName: 'Remodelaciones Jeffrey',
  shortName: 'Jeffrey',
  siteUrl: 'https://remodelacionesjeffrey.sronnyjose979.workers.dev',
  sitemapLastMod: '2026-12-08',
  location: 'Gran Área Metropolitana (GAM), Costa Rica',

  // Número oficial de WhatsApp y teléfono derivados de una sola constante para evitar desincronización
  WHATSAPP_NUMBER: CLEAN_PRIMARY_PHONE,
  phoneE164: CLEAN_PRIMARY_PHONE ? `+${CLEAN_PRIMARY_PHONE}` : '',
  phoneDisplay: '+506 8498-1055',
  phoneHref: CLEAN_PRIMARY_PHONE ? `tel:+${CLEAN_PRIMARY_PHONE}` : '#contacto',

  // Límite seguro para la URL wa.me y los campos del formulario
  maxWhatsAppMessageLength: 1500,
  formLimits: Object.freeze({
    nameMin: 2,
    nameMax: 80,
    phoneMinDigits: 8,
    phoneMaxDigits: 15,
    phoneMaxChars: 25,
    descriptionMin: 8,
    descriptionMax: 700,
  }),

  // Mensaje predeterminado para los botones generales de WhatsApp
  defaultWhatsAppMessage:
    'Hola, encontré Remodelaciones Jeffrey en su página web y me gustaría solicitar información sobre un trabajo de remodelación.',

  // Rutas base para las fotografías del portafolio
  paths: Object.freeze({
    originals: '/images/Trabajos',
    thumbnails: '/images/optimized/thumbs',
  }),

  // Escenas reales para el selector interactivo de la portada (Hero)
  heroSlides: Object.freeze([
    Object.freeze({
      file: 'remodelaciones/remodelaciones-05-cielorraso-decorativo-acabado-madera.jpg',
      caption: 'Cielorraso acabado madera',
      thumbAlt: 'Miniatura de cielorraso madera',
      heroAlt:
        'Trabajo real de remodelación interior y cielorraso machihembrado por Remodelaciones Jeffrey',
    }),
    Object.freeze({
      file: 'remodelaciones/remodelaciones-01-remodelacion-integral-sala-reuniones-corporativa.jpg',
      caption: 'Remodelación de oficinas y gypsum',
      thumbAlt: 'Miniatura de sala corporativa remodelada',
      heroAlt:
        'Remodelación de sala corporativa con cenefa curva en gypsum, cielo acústico e iluminación LED',
    }),
    Object.freeze({
      file: 'pisos/pisos-02-instalacion-piso-ceramico-gran-formato.jpg',
      caption: 'Instalación nivelada de pisos',
      thumbAlt: 'Miniatura de instalación de piso',
      heroAlt: 'Instalación nivelada de piso cerámico de gran formato por Remodelaciones Jeffrey',
    }),
    Object.freeze({
      file: 'pintura/pintura-01-renovacion-integral-fachada-residencial.jpg',
      caption: 'Renovación de pintura exterior',
      thumbAlt: 'Miniatura de fachada pintada',
      heroAlt: 'Renovación integral de pintura exterior en fachada residencial',
    }),
  ]),

  // Servicios oficiales confirmados (no agregar servicios no verificados)
  services: Object.freeze([
    Object.freeze({
      id: 'remodelaciones',
      number: '01',
      title: 'Remodelaciones generales',
      shortTitle: 'Remodelaciones',
      formOptionLabel: 'Remodelaciones generales',
      description:
        'Renovación integral de espacios residenciales y comerciales, techos, cielorrasos, cerramientos, estructuras y mejoras constructivas con acabados limpios.',
      image: 'remodelaciones/remodelaciones-05-cielorraso-decorativo-acabado-madera.jpg',
      imageAlt:
        'Acabado de cielorraso machihembrado en remodelación interior por Remodelaciones Jeffrey',
      filterCategory: 'remodelaciones',
    }),
    Object.freeze({
      id: 'pintura',
      number: '02',
      title: 'Pintura',
      shortTitle: 'Pintura',
      formOptionLabel: 'Pintura',
      description:
        'Preparación profesional de superficies, resane de paredes, empastado y aplicación de pintura interior, exterior y en cubiertas con terminación uniforme.',
      image: 'pintura/pintura-01-renovacion-integral-fachada-residencial.jpg',
      imageAlt: 'Fachada residencial renovada con trabajo profesional de pintura exterior',
      filterCategory: 'pintura',
    }),
    Object.freeze({
      id: 'pisos',
      number: '03',
      title: 'Pisos',
      shortTitle: 'Pisos',
      formOptionLabel: 'Instalación o renovación de pisos',
      description:
        'Instalación y renovación de pisos cerámicos y porcelanato con nivelación precisa, así como conformación de contrapisos y losas de concreto.',
      image: 'pisos/pisos-02-instalacion-piso-ceramico-gran-formato.jpg',
      imageAlt:
        'Instalación nivelada de piso cerámico de gran formato con espaciadores de precisión',
      filterCategory: 'pisos',
    }),
    Object.freeze({
      id: 'banos',
      number: '04',
      title: 'Baños',
      shortTitle: 'Baños',
      formOptionLabel: 'Remodelación de baño',
      description:
        'Remodelación de baños orientada a renovar enchapes, pisos, recubrimientos resistentes a la humedad y acabados funcionales adaptados a cada espacio.',
      image: 'remodelaciones/remodelaciones-06-enchape-decorativo-pared-piso-ceramico.jpg',
      imageAlt: 'Trabajo de enchape cerámico en pared y acabado limpio de superficies',
      filterCategory: 'remodelaciones',
      badge: 'Cotización personalizada',
    }),
    Object.freeze({
      id: 'cocinas',
      number: '05',
      title: 'Cocinas',
      shortTitle: 'Cocinas',
      formOptionLabel: 'Remodelación de cocina',
      description:
        'Transformación y mejora de áreas de cocina mediante renovación de pisos, enchapes de pared, cielorrasos, iluminación y acabados duraderos.',
      image: 'remodelaciones/remodelaciones-16-cielorraso-tablilla-pvc-alto-brillo.jpg',
      imageAlt: 'Instalación de cielorraso en PVC de acabado brillante y fácil limpieza',
      filterCategory: 'remodelaciones',
      badge: 'Cotización personalizada',
    }),
  ]),

  // Opciones adicionales del selector de tipo de trabajo
  extraWorkTypeOptions: Object.freeze([
    Object.freeze({
      id: 'combinados',
      label: 'Varios servicios combinados',
    }),
  ]),
});

/**
 * Devuelve la lista completa y estable de opciones para el selector del formulario,
 * asociando cada `service.id` con su etiqueta comercial exacta.
 */
export function getWorkTypeOptions() {
  const serviceOptions = SITE_CONFIG.services.map((service) => ({
    id: service.id,
    label: service.formOptionLabel || service.title,
  }));
  return [...serviceOptions, ...SITE_CONFIG.extraWorkTypeOptions];
}

/**
 * Resuelve rutas y dimensiones intrínsecas de una fotografía del portafolio.
 * @param {string} file
 */
export function resolveImageAsset(file) {
  const dims = IMAGE_DIMENSIONS[file];
  const orig = `${SITE_CONFIG.paths.originals}/${file}`;
  const thumb = `${SITE_CONFIG.paths.thumbnails}/${file}`;
  const origWidth = dims?.orig.w || 1196;
  const origHeight = dims?.orig.h || 897;
  const thumbWidth = dims?.thumb.w || 680;
  const thumbHeight = dims?.thumb.h || 510;

  return {
    file,
    src: orig,
    thumb,
    width: origWidth,
    height: origHeight,
    thumbWidth,
    thumbHeight,
    srcset: `${thumb} ${thumbWidth}w, ${orig} ${origWidth}w`,
  };
}

/**
 * Construye el mensaje predeterminado o contextualizado para enlaces generales de WhatsApp.
 * @param {string} [context]
 * @returns {string}
 */
export function buildContextualWhatsAppMessage(context) {
  const cleanContext = (context || '').trim();
  if (!cleanContext) {
    return SITE_CONFIG.defaultWhatsAppMessage;
  }
  return `Hola, encontré Remodelaciones Jeffrey en su página web (${cleanContext}) y me gustaría solicitar información sobre un trabajo de remodelación.`;
}

/**
 * Construye el enlace oficial wa.me o devuelve null si el número no está configurado.
 * Trunca de forma segura mensajes excesivamente largos para evitar URLs inválidas.
 * @param {string} [customMessage]
 * @returns {{ url: string | null, isConfigured: boolean, message: string }}
 */
export function buildWhatsAppLink(customMessage) {
  const cleanNumber = (SITE_CONFIG.WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');
  const rawMessage = (customMessage || SITE_CONFIG.defaultWhatsAppMessage).trim();
  const message =
    rawMessage.length > SITE_CONFIG.maxWhatsAppMessageLength
      ? `${rawMessage.slice(0, SITE_CONFIG.maxWhatsAppMessageLength - 1)}…`
      : rawMessage;

  if (!cleanNumber) {
    return {
      url: null,
      isConfigured: false,
      message,
    };
  }

  const encoded = encodeURIComponent(message);
  return {
    url: `https://wa.me/${cleanNumber}?text=${encoded}`,
    isConfigured: true,
    message,
  };
}
