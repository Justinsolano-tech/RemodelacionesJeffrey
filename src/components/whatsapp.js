import { SITE_CONFIG, buildWhatsAppLink } from '../data/config.js';

/**
 * Gestiona todos los enlaces y formularios que dirigen a WhatsApp utilizando
 * únicamente la variable centralizada SITE_CONFIG.WHATSAPP_NUMBER.
 */
export function initWhatsAppSystem() {
  const modal = document.getElementById('wa-modal');
  const backdrop = document.getElementById('wa-modal-backdrop');
  const closeBtn = document.getElementById('wa-modal-close');
  const okBtn = document.getElementById('wa-modal-ok');
  const copyBtn = document.getElementById('wa-copy-btn');
  const previewEl = document.getElementById('wa-modal-preview');

  let currentPreparedMessage = SITE_CONFIG.defaultWhatsAppMessage;

  function openPendingModal(message) {
    currentPreparedMessage = message;
    if (previewEl) {
      previewEl.textContent = message;
    }
    if (copyBtn) {
      copyBtn.textContent = 'Copiar mensaje';
    }
    if (modal) {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-locked');
      closeBtn?.focus();
    }
  }

  function closePendingModal() {
    if (modal) {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-locked');
    }
  }

  exportOpenWhatsApp = function triggerWhatsApp(customMessage) {
    const { url, isConfigured, message } = buildWhatsAppLink(customMessage);
    if (isConfigured && url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      openPendingModal(message);
    }
  };

  // Actualizar href si el número ya fue configurado
  function syncStaticButtons() {
    const ctas = document.querySelectorAll('.js-whatsapp-cta');
    ctas.forEach((cta) => {
      const customMsg = cta.dataset.waMessage || SITE_CONFIG.defaultWhatsAppMessage;
      const { url, isConfigured } = buildWhatsAppLink(customMsg);
      if (isConfigured && url) {
        cta.setAttribute('href', url);
        cta.setAttribute('target', '_blank');
        cta.setAttribute('rel', 'noopener noreferrer');
      } else {
        cta.setAttribute('href', '#contacto');
      }
    });
  }

  syncStaticButtons();

  // Delegación de eventos para cualquier botón con clase .js-whatsapp-cta
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-whatsapp-cta');
    if (!btn) return;

    const customMsg = btn.dataset.waMessage || SITE_CONFIG.defaultWhatsAppMessage;
    const { url, isConfigured, message } = buildWhatsAppLink(customMsg);

    if (!isConfigured || !url) {
      e.preventDefault();
      openPendingModal(message);
    }
  });

  // Eventos del modal pendiente
  closeBtn?.addEventListener('click', closePendingModal);
  okBtn?.addEventListener('click', closePendingModal);
  backdrop?.addEventListener('click', closePendingModal);

  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentPreparedMessage);
      copyBtn.textContent = 'Mensaje copiado';
    } catch {
      copyBtn.textContent = 'Seleccione y copie el texto';
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('is-open')) {
      closePendingModal();
    }
  });

  // Inicializar formulario de cotización
  initQuoteForm();
}

let exportOpenWhatsApp = () => {};

export function openWhatsAppWithMessage(message) {
  exportOpenWhatsApp(message);
}

function initQuoteForm() {
  const form = document.getElementById('quote-form');
  if (!form) return;

  const fields = {
    name: form.querySelector('#client-name'),
    phone: form.querySelector('#client-phone'),
    workType: form.querySelector('#work-type'),
    description: form.querySelector('#project-desc'),
  };

  const errors = {
    name: document.getElementById('error-name'),
    phone: document.getElementById('error-phone'),
    workType: document.getElementById('error-workType'),
    description: document.getElementById('error-description'),
  };

  function setError(key, msg) {
    const group = fields[key]?.closest('.form-group');
    if (msg) {
      group?.classList.add('has-error');
      if (errors[key]) errors[key].textContent = msg;
    } else {
      group?.classList.remove('has-error');
      if (errors[key]) errors[key].textContent = '';
    }
  }

  Object.keys(fields).forEach((key) => {
    fields[key]?.addEventListener('input', () => setError(key, ''));
    fields[key]?.addEventListener('change', () => setError(key, ''));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const nameVal = fields.name?.value.trim() || '';
    const phoneVal = fields.phone?.value.trim() || '';
    const workVal = fields.workType?.value.trim() || '';
    const descVal = fields.description?.value.trim() || '';

    let valid = true;

    if (nameVal.length < 2) {
      setError('name', 'Por favor ingrese su nombre.');
      valid = false;
    } else {
      setError('name', '');
    }

    if (phoneVal.replace(/[^\d]/g, '').length < 8) {
      setError('phone', 'Ingrese un número de teléfono válido.');
      valid = false;
    } else {
      setError('phone', '');
    }

    if (!workVal) {
      setError('workType', 'Seleccione el tipo de trabajo.');
      valid = false;
    } else {
      setError('workType', '');
    }

    if (descVal.length < 8) {
      setError('description', 'Describa brevemente el trabajo que desea realizar.');
      valid = false;
    } else {
      setError('description', '');
    }

    if (!valid) return;

    const composedMessage = [
      'Hola, encontré Remodelaciones Jefrrey en su página web y me gustaría solicitar una cotización:',
      '',
      `• Nombre: ${nameVal}`,
      `• Teléfono: ${phoneVal}`,
      `• Tipo de trabajo: ${workVal}`,
      `• Detalles del proyecto: ${descVal}`,
    ].join('\n');

    openWhatsAppWithMessage(composedMessage);
  });
}
