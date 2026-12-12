// Motion for the redesigned Home page (html.cameo-home-v2), loaded only there.
// Three pieces, each with a still state: the hero enters once on load, the About
// statement lights word by word as it crosses the screen, and "How we deliver"
// holds on screen while its four steps open one at a time beside one photograph.
// Nothing else moves on scroll. Reduced motion: everything rests in its final state.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initHomeMotion(root) {
  const mm = gsap.matchMedia();
  let entered = false;

  mm.add({ motion: '(prefers-reduced-motion: no-preference)', desk: '(min-width: 992px)' }, ({ conditions }) => {
    if (!conditions.motion) return;
    const undo = [];
    if (!entered) { entered = true; heroEnter(root); }
    wordHighlight(root, undo);
    if (conditions.desk) pinnedChapters(root, undo);
    return () => undo.splice(0).reverse().forEach(fn => fn());
  });

  // Images load late; keep trigger positions right.
  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener('load', refresh, { once: true });

  return () => {
    window.removeEventListener('load', refresh);
    mm.revert();
  };
}

// Hero: headline lines rise out of a mask, then the lead and the buttons. Once, on load.
function heroEnter(root) {
  const hero = root.querySelector('.cameo-hero-slider .banner-content-one');
  if (!hero) return;
  const lines = hero.querySelectorAll('h1.title > span');
  const rest = hero.querySelectorAll('.cx-hero-lead, .banner-btn > a');
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from(lines, { yPercent: 60, opacity: 0, clipPath: 'inset(0 0 100% 0)', duration: 1, stagger: 0.12, clearProps: 'all' })
    .from(rest, { y: 18, opacity: 0, duration: 0.7, stagger: 0.08, clearProps: 'all' }, '-=0.55');
}

// About: the statement rests at half ink and turns to ink word by word; runs back on the way up.
function wordHighlight(root, undo) {
  const h = root.querySelector('[data-word-highlight]');
  if (!h) return;
  const original = h.innerHTML;
  const words = [];
  const walk = node => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const part of child.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(part); continue; }
          const w = document.createElement('span');
          w.className = 'cx-w';
          w.textContent = part;
          words.push(w);
          frag.append(w);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === 1) walk(child);
    }
  };
  walk(h);
  h.classList.add('is-live');
  const st = ScrollTrigger.create({
    trigger: h,
    start: 'top 80%',
    end: 'bottom 45%',
    onUpdate: self => {
      const lit = Math.round(self.progress * words.length);
      words.forEach((w, i) => w.classList.toggle('is-on', i < lit));
    },
  });
  undo.push(() => { st.kill(); h.classList.remove('is-live'); h.innerHTML = original; });
}

// How we deliver: pinned for one extra screen; each quarter of the scroll opens the next step
// and crossfades the photograph to it. Clicking a step jumps to it.
function pinnedChapters(root, undo) {
  const section = root.querySelector('.cx-process[data-chapters]');
  if (!section) return;
  const steps = Array.from(section.querySelectorAll('.cx-steps > li'));
  const frames = Array.from(section.querySelectorAll('.cx-chapter-frame img'));
  if (steps.length < 2 || frames.length !== steps.length) return;
  let current = -1;
  const show = i => {
    if (i === current) return;
    current = i;
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    frames.forEach((f, k) => f.classList.toggle('is-active', k === i));
  };
  section.classList.add('is-live');
  show(0);
  const st = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: '+=100%',
    pin: true,
    anticipatePin: 1,
    onUpdate: self => show(Math.min(steps.length - 1, Math.floor(self.progress * steps.length))),
  });
  const jump = e => {
    const i = steps.indexOf(e.currentTarget);
    window.scrollTo({ top: st.start + (st.end - st.start) * ((i + 0.5) / steps.length) });
  };
  steps.forEach(s => s.addEventListener('click', jump));
  undo.push(() => {
    steps.forEach(s => s.removeEventListener('click', jump));
    st.kill(true);
    section.classList.remove('is-live');
    steps.forEach((s, k) => s.classList.toggle('is-active', k === 0));
    frames.forEach((f, k) => f.classList.toggle('is-active', k === 0));
  });
}
