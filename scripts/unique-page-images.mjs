// One photo, one place (Dec 2026). Pages had reused the same photo in several sections (Home showed Alhind in
// four, each service page used one photo for both its banner and its intro, and some "different" files were
// the same picture). This swaps the repeats for new photos from the company folders, so no page shows a photo
// twice and each service page's banner, intro and gallery are all different.
// The new photos: assets/img/cameo/{outdoor-signage,indoor-signage,wayfinding-signage,graphics,vehicle-branding,led-screens}/
// Usage: node scripts/unique-page-images.mjs <slug> <page.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const cp = '/assets/img/cameo/client-projects/';
const img = '/assets/img/cameo/';

// [section id, old photo, new photo, new alt (omit to keep the alt)]: every use of the old path in that section
// (src, href, background url) becomes the new one.
const swaps = {
  home: [
    // Vision: the Jotun installation photo is also the hero image
    ['index-skin2-1', `${cp}jotun-sign-installation.jpeg`, `${img}outdoor-signage/cladding-installation.jpg`, 'Installer fixing cladding panels from scaffolding'],
    // What We Offer: each card had a photo shown again further down the page
    ['index-skin2-2', `${cp}mango-rooftop-signage.jpeg`, `${img}outdoor-signage/jotun-building-signage.jpg`, 'Jotun rooftop signage on an office building'],
    ['index-skin2-2', `${cp}alhind-dimensional-signage.jpeg`, `${img}indoor-signage/mtree-consulting-logo.jpg`, 'Mtree Consulting illuminated reception logo'],
    ['index-skin2-2', `${cp}fresh-produce-indoor-signage.jpeg`, `${img}wayfinding-signage/wasl-51-more-parking.jpg`, 'wasl 51 parking totem'],
    ['index-skin2-2', `${cp}etihad-optical-digital-display.jpeg`, `${img}led-screens/jollibee-menu-screens.jpg`, 'Digital menu screens at Jollibee'],
    ['index-skin2-2', `${cp}jotun-truck-branding.jpeg`, `${img}vehicle-branding/acme-max-van.jpg`, 'Acme Max van branding'],
    // Signature services
    ['index-skin2-6', `${cp}fresh-produce-indoor-signage.jpeg`, `${img}wayfinding-signage/retail-entrance-car-park-sign.jpg`],
    ['index-skin2-6', `${cp}nexus-reception-lettering.jpeg`, `${img}indoor-signage/reception-palm-logo.jpg`],
    ['index-skin2-6', `${cp}nexus-display-branding.jpeg`, `${img}graphics/palmon-group-hoarding.jpg`],
    ['index-skin2-6', `${cp}etihad-optical-digital-display.jpeg`, `${img}led-screens/al-reem-plaza-ajman.jpg`],
    ['index-skin2-6', `${cp}jotun-truck-branding.jpeg`, `${img}vehicle-branding/mawja-van.jpg`],
    // FAQ, blog cards and the locations photo
    ['index-skin2-11', `${cp}alhind-dimensional-signage.jpeg`, `${img}outdoor-signage/westland-auto-spare-parts.jpg`, 'Westland Auto Spare Parts facade signage'],
    ['index-skin2-15', `${cp}al-madina-storefront.jpeg`, `${img}outdoor-signage/panoor-restaurant.jpg`, 'Panoor Restaurant shop front signage'],
    ['index-skin2-15', `${cp}alhind-dimensional-signage.jpeg`, `${img}outdoor-signage/burjeel-hospital-night.jpg`, 'Burjeel Specialty Hospital signage lit at night'],
    ['index-skin2-15', `${cp}nexus-reception-lettering.jpeg`, `${img}outdoor-signage/samana-facade-lettering.jpg`, 'Samana 3D lettering on a building facade'],
    ['index-skin2-16', `${cp}acacia-entrance-signage.jpeg`, `${img}outdoor-signage/pasons-shopping-centre.jpg`, 'Pasons Shopping Centre signage by Cameo'],
  ],
  'about-us': [
    ['about-us-1', `${cp}emirates-city-mall.jpeg`, `${img}outdoor-signage/amber-market-building.jpg`, 'Amber Market building signage'],
    ['about-us-1', `${cp}nexus-reception-lettering.jpeg`, `${img}indoor-signage/wasl-fit-wall-logo.jpg`, 'wasl FIT logo on a reception wall'],
  ],
  // Service cards show each service page's banner photo
  services: [
    ['services-1', `${cp}fresh-produce-indoor-signage.jpeg`, `${img}wayfinding-signage/car-park-direction-signs.jpg`],
    ['services-1', `${cp}nexus-display-branding.jpeg`, `${img}graphics/allday-hoarding.jpg`],
  ],
  // Service pages: banner and intro had the same photo
  'service-outdoor-signage': [
    ['service-outdoor-signage-1', `${cp}shaklan-illuminated-signage.jpeg`, `${img}outdoor-signage/burjeel-specialty-hospital.jpg`],
  ],
  'service-indoor-signage': [
    ['service-indoor-signage-1', `${cp}nexus-reception-lettering.jpeg`, `${img}indoor-signage/skyline-lettering.jpg`],
  ],
  'service-wayfinding-signage': [
    ['service-wayfinding-signage-0', `${cp}fresh-produce-indoor-signage.jpeg`, `${img}wayfinding-signage/car-park-direction-signs.jpg`],
    ['service-wayfinding-signage-1', `${cp}fresh-produce-indoor-signage.jpeg`, `${img}wayfinding-signage/retail-entrance-1-sign.jpg`],
  ],
  'service-graphics': [
    ['service-graphics-0', `${cp}nexus-display-branding.jpeg`, `${img}graphics/allday-hoarding.jpg`],
    ['service-graphics-1', `${cp}nexus-display-branding.jpeg`, `${img}graphics/aramex-office-graphics.jpg`],
  ],
  'service-led-screen': [
    ['service-led-screen-1', `${cp}etihad-optical-digital-display.jpeg`, `${img}led-screens/cinema-menu-screens.jpg`],
  ],
  'service-vehicle-branding': [
    ['service-vehicle-branding-1', `${cp}jotun-truck-branding.jpeg`, `${img}vehicle-branding/aramex-van.jpg`],
  ],
  // The hero photo and jotun-sign-installation are the same picture
  'project-details': [
    ['project-details-1', `${cp}jotun-sign-installation.jpeg`, `${img}outdoor-signage/jotun-pylon-installation.jpg`],
  ],
};

// Home projects slider: drop slides whose photo is used elsewhere on Home (or is nearly the same as the hero's
// Al Madina photos) and add a few of the new photos.
const sliderOut = ['emirates-city-mall.jpeg', 'shaklan-illuminated-signage.jpeg', 'nexus-reception-lettering.jpeg', 'al-madina-storefront.jpeg', 'al-madina-exterior.jpeg'].map(f => cp + f);
const sliderIn = [
  [`${img}graphics/allday-hoarding-wide.jpg`, 'Allday Market opening soon hoarding'],
  [`${img}wayfinding-signage/wasl-51-totem-night.jpg`, 'wasl 51 wayfinding totem lit at night'],
  [`${img}outdoor-signage/urban-fitness-cart-store.jpg`, 'Urban Fitness Cart shop front signage'],
  [`${img}outdoor-signage/al-ghurair-residence-facade.jpg`, 'Al Ghurair Residence 5 facade lettering'],
  [`${img}outdoor-signage/autoland-night.jpg`, 'Autoland illuminated shop front at night'],
];

const [slug, input, output] = process.argv.slice(2);
if (!swaps[slug] || !input || !output) throw new Error(`Usage: node scripts/unique-page-images.mjs <${Object.keys(swaps).join('|')}> <page.json> <out.json>`);
const page = JSON.parse(await readFile(input, 'utf8'));
const section = id => { const s = page.sections.find(x => x.id === id); if (!s) throw new Error(`Section ${id} not found`); return s; };

for (const [id, from, to, alt] of swaps[slug]) {
  const s = section(id);
  if (!s.html.includes(from)) { if (s.html.includes(to)) continue; throw new Error(`${id}: ${from} not found`); }
  if (alt) s.html = s.html.replace(new RegExp(`(<img[^>]*src="${from.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}"[^>]*alt=")[^"]*(")`, 'g'), `$1${alt}$2`)
    .replace(new RegExp(`(<img[^>]*alt=")[^"]*("[^>]*src="${from.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}")`, 'g'), `$1${alt}$2`);
  s.html = s.html.split(from).join(to);
}

// Project details: the hero photo was also the first gallery photo
if (slug === 'project-details') {
  const s = section('project-details-1');
  const $ = load(s.html, null, false);
  const from = '/assets/img/cameo/projects/project-02.jpg', to = `${img}outdoor-signage/jotun-pylon-night.jpg`, alt = 'Jotun pylon sign lit at night';
  $(`.ca-detail-gallery a[href="${from}"]`).attr({ href: to, 'aria-label': `View ${alt}` }).find('img').attr({ src: to, alt });
  s.html = $.html();
}

if (slug === 'home') {
  const s = section('index-skin2-8');
  const $ = load(s.html, null, false);
  for (const src of sliderOut) $(`.slide-list .experience-item-one:has(img[src="${src}"])`).remove();
  const first = $('.slide-list .experience-item-one').first();
  for (const [src, alt] of sliderIn) {
    if ($(`img[src="${src}"]`).length) continue;
    const item = first.clone();
    item.find('img').attr({ src, alt });
    item.find('a').attr({ href: src, 'aria-label': `View ${alt}` });
    $('.slide-list').append('\n                    ', item);
  }
  s.html = $.html();
}

await writeFile(output, JSON.stringify(cleanPage(page), null, 1));
console.log(`Wrote ${output}`);
