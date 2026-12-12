// Motion for the Home page in its original layout (html.cameo-home-enh), loaded only there.
//  - Hero: the three headline lines rise in, then the subtitle and buttons. Once, on load.
//  - Sections: the elements the original design marked for animation (.wow, fadeInUp) rise in
//    once as they reach the screen, in small staggered groups.
//  - Figures: every .counter counts up from 0 to its number once it is on screen.
// Reduced motion: nothing moves and everything shows in its final state.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initHomeMotion(root) {
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    document.documentElement.classList.add('enh-motion');
    const undo = [heroEnter(root), reveal(root), counters(root)];
    return () => {
      undo.forEach(fn => fn?.());
      document.documentElement.classList.remove('enh-motion');
    };
  });

  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener('load', refresh, { once: true });
  return () => { window.removeEventListener('load', refresh); mm.revert(); };
}

function heroEnter(root) {
  const hero = root.querySelector('.cameo-hero-slider .banner-content-one');
  if (!hero) return;
  const lines = hero.querySelectorAll('h1.title > span');
  const rest = hero.querySelectorAll('h4, .cx-hero-lead, .banner-btn > a');
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from(lines, { yPercent: 60, opacity: 0, clipPath: 'inset(0 0 100% 0)', duration: 1, stagger: 0.12, clearProps: 'transform,opacity,clipPath' })
    .from(rest, { y: 18, opacity: 0, duration: 0.7, stagger: 0.08, clearProps: 'transform,opacity' }, '-=0.55');
  return () => tl.revert();
}

function reveal(root) {
  const els = Array.from(root.querySelectorAll('.wow')).filter(el => !el.closest('.cameo-hero-slider'));
  if (!els.length) return;
  els.forEach(el => el.classList.add('enh-reveal'));
  gsap.set(els, { opacity: 0, y: 32 });
  const triggers = ScrollTrigger.batch(els, {
    start: 'top 90%',
    once: true,
    onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, overwrite: true, clearProps: 'transform,opacity' }),
  });
  return () => {
    triggers.forEach(t => t.kill());
    gsap.set(els, { clearProps: 'transform,opacity' });
    els.forEach(el => el.classList.remove('enh-reveal'));
  };
}

function counters(root) {
  const items = Array.from(root.querySelectorAll('.counter'));
  const triggers = [];
  const tweens = [];
  for (const el of items) {
    const final = el.textContent.trim();
    const target = Number.parseFloat(final.replace(/,/g, ''));
    if (!Number.isFinite(target)) continue;
    const state = { n: 0 };
    el.textContent = '0';
    triggers.push(ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () => tweens.push(gsap.to(state, {
        n: target,
        duration: Math.min(2, 0.9 + target / 600),
        ease: 'power2.out',
        onUpdate: () => { el.textContent = String(Math.round(state.n)); },
        onComplete: () => { el.textContent = final; },
      })),
    }));
    el.dataset.enhFinal = final;
  }
  return () => {
    triggers.forEach(t => t.kill());
    tweens.forEach(t => t.kill());
    items.forEach(el => { if (el.dataset.enhFinal) { el.textContent = el.dataset.enhFinal; delete el.dataset.enhFinal; } });
  };
}
