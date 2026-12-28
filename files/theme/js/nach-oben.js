/**
 * nach-oben.js — Barrierearmer „Nach oben“-Knopf (ohne Abhängigkeiten)
 *
 * - Sichtbar ab 1,2 Bildschirmhöhen Scrollweg (Klasse `nach-oben-sichtbar` an <html>)
 * - Scroll-Listener passive + requestAnimationFrame
 * - Klick: smooth (oder auto bei prefers-reduced-motion), Fokus auf #seitenanfang,
 *   URL bleibt ohne Hash.
 */

const root = document.documentElement;
const knopf = document.querySelector('.nach-oben');
const ziel = document.getElementById('seitenanfang');

if (knopf && ziel) {
  let ticking = false;

  const aktualisiere = () => {
    ticking = false;
    const sichtbar = window.scrollY > window.innerHeight * 1.2;
    root.classList.toggle('nach-oben-sichtbar', sichtbar);
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(aktualisiere);
      }
    },
    { passive: true }
  );

  aktualisiere();

  knopf.addEventListener('click', (event) => {
    event.preventDefault();
    const reduziert = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: reduziert ? 'auto' : 'smooth',
    });
    ziel.focus({ preventScroll: true });
  });
}
