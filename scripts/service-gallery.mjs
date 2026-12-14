// Photo galleries for service pages (Dec 2026), plus a few of the photos as Home slider slides.
//  - Service page: a gallery section of all the photos, after "What we can create for you".
//    Thumbnails (800x600) in the grid, the 1600px photo in the lightbox.
//  - Home, projects slider: a few of them as new slides.
// Images: assets/img/cameo/<folder>/<name>.jpg and thumb/<name>.jpg.
// Styles: assets/scss/cameo/_services-gallery.scss.
// Usage: node scripts/service-gallery.mjs <vehicle|led> service <service-page.json> <out.json>
//        node scripts/service-gallery.mjs <vehicle|led> home <home.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Each photo: [file name, alt text, lightbox details (optional)]
const galleries = {
  vehicle: {
    folder: 'vehicle-branding',
    after: 'service-vehicle-branding-2',
    id: 'service-vehicle-branding-gallery',
    anchor: 'vehicle-projects',
    name: 'Vehicles we have branded',
    eyebrow: 'OUR WORK ON THE ROAD',
    title: 'Vehicles we have branded.',
    intro: 'Vans, trucks, pickups and recovery vehicles wrapped and lettered for brands across the UAE, from single vehicles to full fleets.',
    label: 'Vehicle branding projects',
    home: ['coolline-fleet', 'jubily-van-side', 'imc-tow-truck', 'al-madeena-van-side'],
    // Strongest fleet shots first, then each client's set together.
    photos: [
      ['coolline-fleet', 'Coolline fleet van branding'],
      ['jotun-greensteps-truck', 'Jotun GreenSteps truck branding'],
      ['jetour-truck-side', 'Jetour truck branding outside the Cameo workshop'],
      ['imc-tow-truck', 'IMC tow truck branding'],
      ['jubily-van-side', 'Jubily Wholesale van branding'],
      ['al-madeena-van-side', 'Al Madeena Touch Catering van branding'],
      ['capital-flour-mill-van', 'Capital Spices Flour Mill van branding'],
      ['urban-fitness-cart-van', 'Urban Fitness Cart van branding'],
      ['stars-printing-van', 'Star Printing and Packaging van branding'],
      ['platinum-properties-pickup', 'Platinum Middle East Properties pickup branding'],
      ['gallega-logistics-truck', 'Gallega Global Logistics truck branding'],
      ['jetour-truck-front', 'Jetour truck front branding'],
      ['jetour-truck-street', 'Jetour truck branding on the road'],
      ['jetour-box-graphics', 'Jetour truck box graphics'],
      ['jetour-truck-side-2', 'Jetour truck side graphics'],
      ['jetour-truck-front-view', 'Jetour truck cab branding, front view'],
      ['jetour-tractor-head', 'Jetour tractor head branding'],
      ['jubily-van-side-2', 'Jubily Wholesale van, side view'],
      ['jubily-van-rear', 'Jubily Wholesale van rear graphics'],
      ['jubily-van-front', 'Jubily Wholesale van, front view'],
      ['al-madeena-van', 'Al Madeena Touch Catering van on the move'],
      ['al-madeena-van-left', 'Al Madeena Touch Catering van, left side'],
      ['al-madeena-van-left-2', 'Al Madeena Touch Catering van, full side wrap'],
      ['al-madeena-van-rear', 'Al Madeena Touch Catering van rear graphics'],
      ['al-madeena-van-front', 'Al Madeena Touch Catering van bonnet logo'],
      ['imc-tow-truck-side', 'IMC recovery truck branding'],
      ['imc-tow-truck-right', 'IMC recovery truck, right side'],
      ['imc-tow-truck-front', 'IMC recovery truck cab branding'],
      ['imc-tow-truck-rear', 'IMC recovery truck rear graphics'],
      ['tow-truck-before-side', 'Recovery truck before branding, side'],
      ['tow-truck-before-front', 'Recovery truck before branding, front'],
      ['tow-truck-before-rear', 'Recovery truck before branding, rear'],
    ],
  },
  led: {
    folder: 'led-screens',
    after: 'service-led-screen-2',
    id: 'service-led-screen-gallery',
    anchor: 'led-projects',
    name: 'Screens we have installed',
    eyebrow: 'OUR SCREENS ON SITE',
    title: 'Screens we have installed.',
    intro: 'Indoor and outdoor LED screens and LCD displays for malls, shops, hotels and hypermarkets across the UAE, from P1.8 fine pitch to P4 outdoor.',
    label: 'LED screen projects',
    home: ['grand-city-mall-al-quoz', 'mercure-jebel-hafeet', 'sacoor-brothers-dfc-mall', 'al-madina-hypermarket-screen-on'],
    // Details come from the caption bars on the client's photos (cropped off the images).
    photos: [
      ['grand-city-mall-al-quoz', 'Indoor LED screen at Grand City Mall, Al Quoz, Dubai', 'LED screen, indoor · 488 × 192 cm · P2.5'],
      ['mercure-jebel-hafeet', 'Outdoor LED screen at Mercure Grand Hotel Jebel Hafeet, Al Ain', 'LED screen, outdoor · 416 × 304 cm · P4'],
      ['sacoor-brothers-dfc-mall', 'Indoor LED screen above the Sacoor Brothers store entrance, Dubai Festival City Mall', 'LED screen, indoor · 320 × 128 cm · P2.5'],
      ['al-madina-hypermarket-screen-on', 'Outdoor LED screen on the Al Madina Hypermarket facade'],
      ['al-madina-hypermarket-screen-off', 'Al Madina Hypermarket facade with the LED screen switched off'],
      ['al-reem-plaza-ajman', 'Outdoor LED screen at Al Reem Plaza, Ajman', 'LED screen, outdoor · 352 × 240 cm · P4'],
      ['sacoor-brothers-mall-of-the-emirates', 'Tall indoor LED screens in the Sacoor Brothers store, Mall of the Emirates', 'LED screen, indoor · 96 × 320 cm · P1.8'],
      ['mega-star-jewellers-sharjah', 'Indoor LED screen at Mega Star Jewellers, Sharjah', 'LED screen, indoor · 96 × 160 cm · P2.5'],
      ['souq-al-jubail-sharjah', 'Standing indoor LED screens at Souq Al Jubail, Sharjah', 'LED screen, indoor · 96 × 224 cm · P1.86'],
      ['italian-shoe-factory-al-quoz', 'Indoor LED screen at Italian Shoe Factory, Al Quoz, Dubai', 'LED screen, indoor · 488 × 128 cm · P2.5'],
      ['bake-my-day-city-walk', 'LCD screens installed at Bake My Day, City Walk, Dubai', 'LCD TV screens · 65 inch'],
    ],
  },
};

const [key, mode, input, output] = process.argv.slice(2);
const g = galleries[key];
if (!g || !['service', 'home'].includes(mode) || !input || !output) throw new Error('Usage: node scripts/service-gallery.mjs <vehicle|led> service|home <in.json> <out.json>');
const dir = `/assets/img/cameo/${g.folder}/`;
const page = JSON.parse(await readFile(input, 'utf8'));

if (mode === 'service') {
  const items = g.photos.map(([name, alt, details]) => {
    const box = details ? ` data-title="${esc(alt)}" data-description="${esc(details)}"` : ` data-title="${esc(alt)}"`;
    return `\n                    <li><a href="${dir}${name}.jpg" class="image-popup" data-gallery="${g.folder}"${box} aria-label="View ${esc(alt)}"><img src="${dir}thumb/${name}.jpg" alt="${esc(alt)}" width="800" height="600" loading="lazy" decoding="async" /></a></li>`;
  }).join('');
  const section = {
    id: g.id,
    name: g.name,
    html: `<section class="ca-section cs-gallery" id="${g.anchor}" aria-labelledby="${g.anchor}-title">
            <div class="container">
                <div class="cs-gallery-head"><div><span class="ca-eyebrow">${g.eyebrow}</span><h2 id="${g.anchor}-title">${g.title}</h2></div><p>${g.intro}</p></div>
                <ul class="cs-gallery-grid" aria-label="${g.label}">${items}
                </ul>
            </div>
        </section>`,
  };
  const at = page.sections.findIndex(s => s.id === g.id);
  if (at >= 0) page.sections[at] = { ...page.sections[at], ...section };
  else {
    const after = page.sections.findIndex(s => s.id === g.after);
    if (after < 0) throw new Error(`Section ${g.after} not found`);
    page.sections.splice(after + 1, 0, { ...page.sections[after], ...section });
  }
} else {
  const s = page.sections.find(x => x.id === 'index-skin2-8');
  if (!s) throw new Error('Home projects slider not found');
  const $ = load(s.html, null, false);
  const first = $('.slide-list .experience-item-one').first();
  if (!first.length) throw new Error('No slider items');
  for (const name of g.home) {
    const src = `${dir}${name}.jpg`;
    if ($(`img[src="${src}"]`).length) continue;
    const alt = g.photos.find(p => p[0] === name)[1];
    const item = first.clone();
    item.find('img').attr({ src, alt });
    item.find('a').attr({ href: src, 'aria-label': `View ${alt}` });
    $('.slide-list').append('\n                    ', item);
  }
  s.html = $.html();
}

await writeFile(output, JSON.stringify(cleanPage(page), null, 1));
console.log(`Wrote ${output}`);
