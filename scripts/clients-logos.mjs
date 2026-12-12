// Clients page: the client's own logo list, in the order of their two sheets (Dec 2026):
// Azizi takes Al Seeb's place in the first row, Al Seeb moves to the end. The second
// sheet's repeat IMC logo is left out. Every logo is cut from the client's company
// profile PDF (pages 24-25, rendered at 5x) into a 600x350 tile in clients/logos/.
// Usage: node scripts/clients-logos.mjs <clients-page.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const logos = [
  ['dubai-municipality.jpg', 'Dubai Municipality'], ['emaar.jpg', 'Emaar'], ['dubai-safari-park.jpg', 'Dubai Safari Park'], ['azizi.jpg', 'Azizi Developments'], ['deyaar.jpg', 'Deyaar'],
  ['wasl.jpg', 'Wasl'], ['aramex.jpg', 'Aramex'], ['jotun.jpg', 'Jotun'], ['jetour.jpg', 'Jetour'], ['sobha.jpg', 'Sobha'],
  ['dp-world.jpg', 'DP World'], ['ehs.jpg', 'Emirates Health Services'], ['emrill.jpg', 'Emrill'], ['landmark-hospitality.jpg', 'Landmark Hospitality'], ['etihad-airways.jpg', 'Etihad Airways'],
  ['amber-group.jpg', 'Amber Group'], ['elite-group.jpg', 'Elite Group Holding'], ['grand-hyper.jpg', 'Grand Hyper'], ['burjeel.jpg', 'Burjeel'], ['imc.jpg', 'International Motoring Club'],
  ['coops-market.jpg', 'Coops Market'], ['amer-al-ghurair.jpg', 'Amer Al Ghurair'], ['ghassan-aboud.jpg', 'Ghassan Aboud Group'], ['al-madina-group.jpg', 'Al Madina Group'], ['burjeel-holdings.jpg', 'Burjeel Holdings'],
  ['al-ghandi-auto.jpg', 'Al Ghandi Auto'], ['careem.jpg', 'Careem'], ['madinath-group.jpg', 'Madinath Group'], ['jubily.jpg', 'Jubily'], ['kmart.jpg', 'Kmart'],
  ['mango-hypermarket.jpg', 'Mango Hypermarket'], ['shaklan.jpg', 'Shaklan Group'], ['kalba-municipality.jpg', 'Kalba Municipality'], ['pasons.jpg', 'Pasons Group'], ['hotpack.jpg', 'Hotpack'],
  ['alhind.jpg', 'Alhind Gold and Diamonds'], ['arakkal.jpg', 'Arakkal Gold and Diamonds'], ['allday-market.jpg', 'Allday Market'], ['madina-market.jpg', 'Madina Market'], ['redha-al-ansari.jpg', 'Redha Al Ansari Exchange'],
  ['dr-nutrition.jpg', 'Dr. Nutrition'], ['teem.jpg', 'Teem'], ['choithrams.jpg', 'Choithrams'], ['tanseeq.jpg', 'Tanseeq Realty'], ['al-seeb.jpg', 'Al Seeb'],
];

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node scripts/clients-logos.mjs <clients-page.json> <out.json>');
const page = JSON.parse(await readFile(input, 'utf8'));
const section = page.sections.find(s => s.html.includes('class="cc-grid"'));
if (!section) throw new Error('No cc-grid section');
const $ = load(section.html, null, false);
const grid = $('ul.cc-grid');
grid.empty();
for (const [file, name] of logos) grid.append(`\n                    <li class="cc-logo"><img src="/assets/img/cameo/clients/logos/${file}" alt="${name}" width="600" height="350" loading="lazy" decoding="async" /></li>`);
grid.append('\n                ');
section.html = $.html();
const out = cleanPage(page);
await writeFile(output, JSON.stringify(out, null, 1));
console.log(`Wrote ${output}: ${logos.length} client logos.`);
