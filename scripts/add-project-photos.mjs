// Client photos (Dec 2026): Aramex building, Jotun pylon install, MAI lettering, Aramex vans, Jetour truck.
//  - Home, Vision / Mission / Core Values cards: the three building photos (no vehicles there).
//  - Home, projects slider: the Aramex vans as a new slide.
//  - Projects page: all five first in the gallery.
// Usage: node scripts/add-project-photos.mjs home <home.json> <out.json>
//        node scripts/add-project-photos.mjs projects <projects.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const dir = '/assets/img/cameo/client-projects/';
const photos = {
  aramex: ['aramex-exterior-signage.jpeg', 'Aramex building signage', 'Outdoor signage'],
  jotun: ['jotun-sign-installation.jpeg', 'Jotun pylon sign installation', 'Outdoor signage'],
  mai: ['mai-facade-lettering.jpeg', 'MAI facade lettering installation', 'Outdoor signage'],
  vans: ['aramex-van-branding.jpeg', 'Aramex van branding', 'Vehicle branding'],
  jetour: ['jetour-vehicle-branding.jpeg', 'Jetour truck branding', 'Vehicle branding'],
};

const [mode, input, output] = process.argv.slice(2);
if (!['home', 'projects'].includes(mode) || !input || !output) throw new Error('Usage: node scripts/add-project-photos.mjs home|projects <in.json> <out.json>');
const page = JSON.parse(await readFile(input, 'utf8'));
const edit = (match, fn) => { const s = page.sections.find(match); if (!s) throw new Error('Section not found'); const $ = load(s.html, null, false); fn($); s.html = $.html(); };

if (mode === 'home') {
  edit(s => s.id === 'index-skin2-1', $ => {
    const pick = { Vision: photos.aramex, Mission: photos.jotun, 'Core Values': photos.mai };
    let done = 0;
    $('.service-categories-grid').each((_, card) => {
      const p = pick[$(card).find('h2.title').text().trim()]; if (!p) return;
      $(card).find('.service-categories-overlay img').attr({ src: dir + p[0], alt: p[1] }); done++;
    });
    if (done !== 3) throw new Error(`Vision cards updated: ${done}`);
  });
  edit(s => s.id === 'index-skin2-8', $ => {
    const [file, alt] = photos.vans;
    if ($(`img[src="${dir + file}"]`).length) return;
    const first = $('.slide-list .experience-item-one').first();
    if (!first.length) throw new Error('No slider items');
    const item = first.clone();
    item.find('img').attr({ src: dir + file, alt });
    item.find('a').attr({ href: dir + file, 'aria-label': `View ${alt}` });
    $('.slide-list').append('\n                    ', item);
  });
} else {
  // String edit: cheerio drops <template> contents when it serialises.
  const s = page.sections.find(x => x.html.includes('<template id="project-cards">'));
  if (!s) throw new Error('No project-cards template');
  const before = (s.html.match(/data-category=/g) || []).length;
  const cards = Object.values(photos).filter(([file]) => !s.html.includes(`src="${dir + file}"`)).map(([file, alt, cat]) =>
    `
                    <div class="col-lg-4 col-md-6" data-category="${cat}"><article class="service-categories-grid h-100" aria-label="${alt}"><div class="service-categories-overlay"><img src="${dir + file}" alt="${alt}" class="img-fluid" width="600" height="500" loading="lazy" decoding="async" /><a href="${dir + file}" class="arrow-btn image-popup" data-gallery="cameo-projects" aria-label="View ${alt}"><i class="ti ti-arrow-up-right" aria-hidden="true"></i></a></div></article></div>`).join('');
  s.html = s.html.replace('<template id="project-cards">', '<template id="project-cards">' + cards);
  console.log(`Project cards: ${before} -> ${(s.html.match(/data-category=/g) || []).length}`);
}
const out = cleanPage(page);
await writeFile(output, JSON.stringify(out, null, 1));
console.log(`Wrote ${output}`);
