// Home page, original layout kept: same 17 sections and markup. Applies only
//  - content fixes the client asked for (stats strip, Vision / Mission / Core Values, "Signage"),
//  - the type and motion layer: Montserrat (the brand font) + assets/scss/cameo/_home-enh.scss, compiled into
//    style.css and active under html.cameo-home-enh,
//    with GSAP motion from web/src/home-motion.js.
// Usage: node scripts/home-enhance.mjs <published-home.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node scripts/home-enhance.mjs <published-home.json> <out.json>');
const page = JSON.parse(await readFile(input, 'utf8'));
const section = id => { const s = page.sections.find(x => x.id === id); if (!s) throw new Error(`Missing section ${id}`); return s; };
const edit = (id, fn) => { const s = section(id); const $ = load(s.html, null, false); fn($); s.html = $.html(); };

// 1. Stats strip: founded 2022, so 4 years, with the client's note that every team member has 10+ years' experience.
edit('index-skin2-9', $ => {
  const stats = [['4', '', 'Years in Business'], ['500', '+', 'Projects Completed'], ['200', '+', 'Happy Clients'], ['50', '+', 'Team Members']];
  const items = $('.stat-item-one');
  if (items.length !== 4) throw new Error('Expected 4 stat items');
  items.each((i, el) => { const [n, suffix, label] = stats[i]; $(el).find('h3').html(` <span class="counter">${n}</span>${suffix}`); $(el).find('p').first().text(label); $(el).find('p.stat-note').remove(); if (i === 0) $(el).append('<p class="stat-note mb-0">Every team member brings 10+ years’ experience</p>'); });
});
section('index-skin2-9').name = 'Key figures';

// 2. Vision / Mission / Core Values cards: the client's wording.
const vmv = {
  Vision: 'To be a trusted leader in signage and wayfinding solutions, creating impactful visual experiences through innovation, quality craftsmanship and thoughtful design.',
  Mission: 'To deliver complete signage solutions from concept and design to fabrication and installation, combining technical expertise, quality materials and efficient project execution to exceed client expectations.',
  'Core Values': 'Quality, integrity and commitment define everything we do. We believe in transparent communication, honest pricing, attention to detail and building lasting relationships through reliable service and exceptional workmanship.',
};
edit('index-skin2-1', $ => {
  let done = 0;
  $('h2.title').each((_, h) => { const text = vmv[$(h).text().trim()]; if (!text) return; $(h).parent().find('p').first().text(text); done++; });
  if (done !== 3) throw new Error(`Updated ${done} of 3 Vision/Mission/Core Values cards`);
});

// 3. Terminology: "Signages" -> "Signage" in every text node of the page.
const fixText = html => { const $ = load(html, null, false); $('*').contents().each((_, n) => { if (n.type === 'text') n.data = n.data.replace(/Signages/g, 'Signage'); }); return $.html(); };
for (const s of page.sections) s.html = fixText(s.html);
page.footer = fixText(page.footer);

// 4. Type and motion layer.
page.styles = [
  ...page.styles.filter(s => !s.includes('family=Montserrat') && !s.includes('family=Host+Grotesk') && !s.endsWith('/cameo-home-enh.css')),
  'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap',
];
if (!page.htmlClass.includes('cameo-home-enh')) page.htmlClass += ' cameo-home-enh';

const out = cleanPage(page);
await writeFile(output, JSON.stringify(out, null, 1));
console.log(`Wrote ${output}: ${out.sections.length} sections (layout unchanged).`);
