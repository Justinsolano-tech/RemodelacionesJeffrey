/**
 * CONFIGURACIÓN CENTRALIZADA - REMODELACIONES JEFFREY
 * ====================================================
 * Para activar el contacto directo por WhatsApp:
 * 1. Coloque el número telefónico completo incluyendo el código de país (506 para Costa Rica),
 *    sin espacios, guiones ni el símbolo "+". Ejemplo: "50688888888"
 * 2. Mientras WHATSAPP_NUMBER esté vacío (""), el sitio mostrará un aviso claro indicando
 *    que el número está pendiente de configuración, sin redirigir a enlaces rotos ni inventar datos.
 */

export const SITE_CONFIG = {
  businessName: 'Remodelaciones Jeffrey',
  shortName: 'Jeffrey',
  location: 'Gran Área Metropolitana (GAM), Costa Rica',

  // =========================================================================
  // PENDIENTE DE CONFIGURAR: Ingrese aquí el número de WhatsApp oficial
  // Ejemplo para Costa Rica: '50688888888'
  // =========================================================================
  WHATSAPP_NUMBER: '50684981055',

  // Mensaje predeterminado para los botones generales de WhatsApp
  defaultWhatsAppMessage:
    'Hola, encontré Remodelaciones Jeffrey en su página web y me gustaría solicitar información sobre un trabajo de remodelación.',

  // Rutas base para las fotografías del portafolio
  paths: {
    originals: '/images/Trabajos',
    thumbnails: '/images/optimized/thumbs',
  },

  // Servicios oficiales confirmados (no agregar servicios no verificados)
  services: [
    {
      id: 'remodelaciones',
      number: '01',
      title: 'Remodelaciones generales',
      shortTitle: 'Remodelaciones',
      description:
        'Renovación integral de espacios residenciales y comerciales, techos, cielorrasos, cerramientos, estructuras y mejoras constructivas con acabados limpios.',
      image: 'IMG-20261126-WA0123.jpg',
      imageAlt: 'Acabado de cielorraso machihembrado en remodelación interior por Remodelaciones Jeffrey',
      filterCategory: 'remodelaciones',
    },
    {
      id: 'pintura',
      number: '02',
      title: 'Pintura',
      shortTitle: 'Pintura',
      description:
        'Preparación profesional de superficies, resane de paredes, empastado y aplicación de pintura interior, exterior y en cubiertas con terminación uniforme.',
      image: 'IMG-20261126-WA0073.jpg',
      imageAlt: 'Fachada residencial renovada con trabajo profesional de pintura exterior',
      filterCategory: 'pintura',
    },
    {
      id: 'pisos',
      number: '03',
      title: 'Pisos',
      shortTitle: 'Pisos',
      description:
        'Instalación y renovación de pisos cerámicos y porcelanato con nivelación precisa, así como conformación de contrapisos y losas de concreto.',
      image: 'IMG-20261126-WA0114.jpg',
      imageAlt: 'Instalación nivelada de piso cerámico de gran formato con espaciadores de precisión',
      filterCategory: 'pisos',
    },
    {
      id: 'banos',
      number: '04',
      title: 'Baños',
      shortTitle: 'Baños',
      description:
        'Remodelación de baños orientada a renovar enchapes, pisos, recubrimientos resistentes a la humedad y acabados funcionales adaptados a cada espacio.',
      image: 'IMG-20261126-WA0132.jpg',
      imageAlt: 'Trabajo de enchape cerámico en pared y acabado limpio de superficies',
      filterCategory: 'enchapes-acabados',
      badge: 'Cotización personalizada',
    },
    {
      id: 'cocinas',
      number: '05',
      title: 'Cocinas',
      shortTitle: 'Cocinas',
      description:
        'Transformación y mejora de áreas de cocina mediante renovación de pisos, enchapes de pared, cielorrasos, iluminación y acabados duraderos.',
      image: 'IMG-20261126-WA0036.jpg',
      imageAlt: 'Instalación de cielorraso en PVC de acabado brillante y fácil limpieza',
      filterCategory: 'remodelaciones',
      badge: 'Cotización personalizada',
    },
  ],
};

/**
 * Construye el enlace oficial wa.me o devuelve null si el número aún está pendiente.
 * @param {string} [customMessage]
 * @returns {{ url: string | null, isConfigured: boolean, message: string }}
 */
export function buildWhatsAppLink(customMessage) {
  const cleanNumber = (SITE_CONFIG.WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');
  const message = (customMessage || SITE_CONFIG.defaultWhatsAppMessage).trim();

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
