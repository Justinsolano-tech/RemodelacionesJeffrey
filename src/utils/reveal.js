/**
 * OBSERVADOR COMPARTIDO DE ANIMACIONES DE APARICIÓN (.reveal)
 * ===========================================================
 * Singleton desacoplado de la navegación para que cualquier módulo o
 * contenido pre-renderizado registre sus tarjetas sin dependencias circulares.
 */

let revealObserver = null;

/**
 * Registra elementos `.reveal` pendientes de observar dentro de `root`.
 * @param {ParentNode} [root=document]
 */
export function observeRevealElements(root = document) {
  const revealEls = root.querySelectorAll('.reveal:not(.is-visible)');
  if (!revealEls.length) return;

  if (
    typeof window === 'undefined' ||
    !('IntersectionObserver' in window) ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
    );
  }

  revealEls.forEach((el) => revealObserver.observe(el));
}
