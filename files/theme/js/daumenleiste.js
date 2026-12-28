/**
 * daumenleiste.js — Steuerung für Mobile Daumenleiste & Menü-Panel
 *
 * - Steuert alle Knöpfe mit [data-nav-toggle] synchron
 * - Setzt `aria-expanded` an allen Knöpfen, `is-open` an `.main-nav`
 *   und `menue-offen` an <html>
 * - Fokus springt beim Öffnen ins Panel, bei Escape zurück zum Auslöser
 * - Klick außerhalb schließt das Panel mobil
 */

const root = document.documentElement;
const nav = document.querySelector('.main-nav');
const toggles = Array.from(document.querySelectorAll('[data-nav-toggle]'));

if (nav && toggles.length > 0) {
  const panel = nav.querySelector('.main-nav__panel') || nav;
  const desktopQuery = window.matchMedia('(min-width: 80rem)');
  let letzterAusloeser = null;

  // aria-controls von vorhandenem Kopf-Knopf an weitere Knöpfe (z. B. Daumenleiste) weitergeben
  const controlsId =
    toggles.map((btn) => btn.getAttribute('aria-controls')).find(Boolean) ||
    panel.id ||
    'main-nav-panel';

  if (!panel.id) {
    panel.id = controlsId;
  }
  for (const btn of toggles) {
    if (!btn.getAttribute('aria-controls')) {
      btn.setAttribute('aria-controls', controlsId);
    }
  }

  const istOffen = () => nav.classList.contains('is-open');

  const setMenu = (offen, ausloeser = null) => {
    nav.classList.toggle('is-open', offen);
    root.classList.toggle('menue-offen', offen);
    for (const btn of toggles) {
      btn.setAttribute('aria-expanded', offen ? 'true' : 'false');
    }

    if (offen) {
      letzterAusloeser = ausloeser || document.activeElement;
      const erstesZiel = panel.querySelector(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (erstesZiel instanceof HTMLElement) {
        erstesZiel.focus();
      }
    } else if (letzterAusloeser instanceof HTMLElement && ausloeser === 'escape') {
      letzterAusloeser.focus();
      letzterAusloeser = null;
    }
  };

  for (const btn of toggles) {
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      setMenu(!istOffen(), btn);
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && istOffen()) {
      event.preventDefault();
      setMenu(false, 'escape');
    }
  });

  document.addEventListener('click', (event) => {
    if (!istOffen() || desktopQuery.matches) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (panel.contains(target) || toggles.some((btn) => btn.contains(target))) {
      return;
    }
    setMenu(false);
  });

  desktopQuery.addEventListener('change', (event) => {
    if (event.matches && istOffen()) {
      setMenu(false);
    }
  });
}
