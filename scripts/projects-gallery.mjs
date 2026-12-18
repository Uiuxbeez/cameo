// Projects page gallery (Dec 2026): exactly the photos in the client's photo folders 02-10 as they sent them on
// 17 Dec 2026, and nothing else. One card per photo; no photo appears twice. Repeats in the folders (the same
// picture saved under several names, or in two folders) were found by look and shown once.
// Categories are the client's own folders, in their order and file order; the page opens on the first one.
// Photos: assets/img/cameo/<folder>/<name>.jpg; cards show thumb/<name>.jpg (800x600).
// Behaviour: web/src/runtime.js (#project-cards: filters, 12 cards at a time, more on scroll).
// Usage: node scripts/projects-gallery.mjs <projects.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const img = '/assets/img/cameo/';

// [category, folder it came from, photos as [path under assets/img/cameo/, alt]]
const categories = [
  ['Building & rooftop', '02 Building & Rooftop Signages', [
    ['outdoor-signage/aramex-red-building.jpg', 'Aramex lettering on a red logistics building'],
    ['client-projects/aramex-exterior-signage.jpeg', 'Aramex building signage'],
    ['outdoor-signage/samana-facade-lettering.jpg', 'Samana lettering on a residential building facade'],
    ['outdoor-signage/jotun-building-signage.jpg', 'Jotun rooftop signage above a palm-lined office building'],
    ['projects/project-16.jpg', 'Grand Hyper building signage'],
    ['outdoor-signage/westland-auto-spare-parts.jpg', 'Westland Auto Spare Parts facade signage'],
    ['outdoor-signage/amber-market-building.jpg', 'Amber Market building signage'],
    ['outdoor-signage/al-ghurair-residence-facade.jpg', 'Al Ghurair Residence 5 facade lettering'],
    ['outdoor-signage/pasons-shopping-centre.jpg', 'Pasons Shopping Centre building signage'],
    ['outdoor-signage/acacia-garden-centre-night.jpg', 'Acacia Garden Centre entrance signage at night'],
    ['outdoor-signage/al-madina-supermarket-night.jpg', 'Al Madina Supermarket illuminated facade at night'],
    ['outdoor-signage/mango-market-corner.jpg', 'Mango Market rooftop letters below city towers'],
    ['outdoor-signage/mango-market-towers.jpg', 'Mango Market rooftop signage with tower blocks behind'],
    ['outdoor-signage/burjeel-specialty-hospital.jpg', 'Burjeel Specialty Hospital building signage'],
  ]],
  ['Shop fronts', '03 Shop Front Signages', [
    ['outdoor-signage/alhind-gold-diamonds.jpg', 'Alhind Gold & Diamonds shop front signage'],
    ['outdoor-signage/shaklan-hypermarket-street.jpg', 'Shaklan Hypermarket street facade signage'],
    ['outdoor-signage/amber-market-corner-store.jpg', 'Amber Market corner store signage'],
    ['outdoor-signage/autoland-night.jpg', 'Autoland illuminated shop front at night'],
    ['indoor-signage/jollibee-store.jpg', 'Jollibee mall shop front with menu screens'],
    ['outdoor-signage/urban-fitness-cart-store.jpg', 'Urban Fitness Cart shop front'],
    ['indoor-signage/mango-market-entrance.jpg', 'Mango Market illuminated entrance'],
    ['client-projects/etihad-digital-signage.jpeg', 'Etihad Optical illuminated signage and digital display'],
    ['outdoor-signage/my-porter-cargo.jpg', 'My Porter Cargo Services shop front'],
    ['indoor-signage/jungle-juice-kiosk.jpg', 'Jungle Juice kiosk signage in a mall'],
    ['indoor-signage/texas-chicken.jpg', 'Texas Chicken counter signage'],
    ['outdoor-signage/mango-market-store.jpg', 'Mango Market store front signage'],
    ['outdoor-signage/panoor-restaurant.jpg', 'Panoor Restaurant shop front signage'],
    ['outdoor-signage/wasl-fit-cladding-logo.jpg', 'wasl FIT logo on green wall cladding'],
    ['indoor-signage/meeon-pharmacy.jpg', 'Meeon Pharmacy signage'],
    ['outdoor-signage/madinath-market-night.jpg', 'Madinath Market illuminated shop front at night'],
    ['indoor-signage/go-greek.jpg', 'Go Greek shop front in a mall'],
    ['outdoor-signage/panoor-restaurant-street.jpg', 'Panoor Restaurant signage on a busy street'],
    ['outdoor-signage/mango-hypermarket.jpg', 'Mango Hypermarket front signage'],
    ['outdoor-signage/aramex-canopy.jpg', 'Aramex canopy signage'],
    ['outdoor-signage/burger-king-building.jpg', 'Burger King building signage'],
    ['outdoor-signage/burger-king-wall-logo.jpg', 'Burger King illuminated logo on a building wall'],
    ['outdoor-signage/allday-minimart.jpg', 'Allday Minimart signage with opening soon window graphics'],
    ['outdoor-signage/malabar-ruchi-laundry.jpg', 'Malabar Ruchi Restaurant and laundry shop fronts'],
    ['outdoor-signage/al-ghurair-residence-entrance.jpg', 'Al Ghurair Residence 5 entrance lettering at night'],
  ]],
  ['Structure & cladding', '04 Structure & Cladding Work', [
    ['outdoor-signage/jotun-pylon-installation.jpg', 'Boom lifts installing the Jotun pylon sign'],
    ['outdoor-signage/steel-structure-frame.jpg', 'Steel frame structure built for signage'],
    ['outdoor-signage/jotun-pylon-structure.jpg', 'Jotun pylon sign frame during installation'],
    ['outdoor-signage/jotun-pylon-boom-lift.jpg', 'Installing the Jotun pylon sign from a boom lift'],
    ['outdoor-signage/shop-cladding-work.jpg', 'ACP cladding work on a shop front'],
    ['outdoor-signage/cladding-installation.jpg', 'Installer fixing cladding panels from scaffolding'],
  ]],
  ['Wayfinding & totems', '05 Wayfinding & Totem Signage', [
    ['wayfinding-signage/burger-king-drive-thru-totem.jpg', 'Burger King drive-thru totem'],
    ['wayfinding-signage/aramex-pharma-totem.jpg', 'Aramex Pharma office directional totem'],
    ['wayfinding-signage/retail-access-sign.jpg', 'Retail Access projecting sign'],
    ['wayfinding-signage/villa-directional-post.jpg', 'Villa directional post with exit and block signs'],
    ['wayfinding-signage/wasl-51-more-parking.jpg', 'wasl 51 More Parking totem'],
    ['wayfinding-signage/gold-indoor-totem.jpg', 'Black and gold indoor directory totem'],
    ['wayfinding-signage/car-park-direction-signs.jpg', 'Illuminated more parking and exit signs in a basement car park'],
    ['wayfinding-signage/retail-access-sign-night.jpg', 'Retail Access sign lit at night'],
    ['wayfinding-signage/street-directional-post.jpg', 'Directional post to the villas and community centre'],
    ['wayfinding-signage/wasl-51-basement-parking.jpg', 'wasl 51 basement parking totem'],
    ['wayfinding-signage/apartment-number-sign.jpg', 'Apartment block number signage'],
    ['wayfinding-signage/washroom-sign.jpg', 'Washroom projecting sign'],
    ['wayfinding-signage/wasl-51-totem-night.jpg', 'wasl 51 totem lit at night'],
    ['wayfinding-signage/crossing-sign-shaded-parking.jpg', 'Pedestrian crossing sign in a shaded car park'],
    ['wayfinding-signage/speed-limit-sign.jpg', '20 km/h speed limit sign'],
    ['outdoor-signage/jotun-pylon-night.jpg', 'Jotun pylon sign lit at night'],
  ]],
  ['Reception', '06 Reception Signage', [
    ['indoor-signage/fresh-is-good-counter.jpg', 'Fresh is good illuminated counter lettering in a mall'],
    ['indoor-signage/mtree-consulting-logo.jpg', 'Mtree Consulting illuminated logo on a dark wall'],
    ['indoor-signage/wasl-fit-wall-logo.jpg', 'wasl FIT logo on a reception wall'],
    ['indoor-signage/reception-palm-logo.jpg', 'Palm logo and Arabic lettering on a reception wall'],
    ['indoor-signage/skyline-lettering.jpg', 'Skyline brushed metal 3D lettering on a stone wall'],
    ['client-projects/wellington-illuminated-lettering.jpeg', 'Wellington illuminated lettering'],
    ['client-projects/nexus-branded-display.jpeg', 'Nexus branded display'],
    ['indoor-signage/gym-weight-training.jpg', 'Weight Training wall lettering in a gym'],
    ['indoor-signage/gym-wall-graphics.jpg', 'Fitness Just Got Serious lit wall in a gym'],
    ['indoor-signage/jollibee-neon-figures.jpg', 'Neon line figures on a Jollibee wall'],
  ]],
  ['Internal ID signs', '07 Internal ID & Wayfinding Signage', [
    ['wayfinding-signage/braille-room-sign.jpg', 'Brushed metal room sign with braille'],
    ['wayfinding-signage/room-sign-samples.jpg', 'Room number and stair sign plates'],
    ['wayfinding-signage/door-number-plate.jpg', 'Door number plate'],
  ]],
  ['Vehicle graphics', '08 Vehicle Graphics', [
    ['vehicle-branding/stars-printing-van.jpg', 'Star Printing and Packaging van branding'],
    ['vehicle-branding/capital-flour-mill-van.jpg', 'Capital Spices Flour Mill van branding'],
    ['vehicle-branding/urban-fitness-cart-van.jpg', 'Urban Fitness Cart van branding'],
    ['vehicle-branding/platinum-properties-pickup.jpg', 'Platinum Middle East Properties pickup branding'],
    ['vehicle-branding/aramex-van.jpg', 'Aramex van with a full vehicle wrap'],
    ['vehicle-branding/jetour-truck-side.jpg', 'Jetour truck branding outside the Cameo workshop'],
    ['vehicle-branding/coolline-car.jpg', 'Coolline car branding'],
    ['vehicle-branding/acme-max-van.jpg', 'Acme Max van branding'],
    ['vehicle-branding/coolline-fleet.jpg', 'Coolline fleet van branding'],
    ['vehicle-branding/mawja-van.jpg', 'Mawja soda van wrap'],
    ['vehicle-branding/imc-tow-truck.jpg', 'IMC tow truck branding'],
    ['vehicle-branding/gallega-logistics-truck.jpg', 'Gallega Global Logistics truck branding'],
    ['vehicle-branding/jotun-greensteps-truck.jpg', 'Jotun GreenSteps truck branding'],
    ['vehicle-branding/jetour-truck-front.jpg', 'Jetour truck front branding'],
    ['vehicle-branding/jetour-tractor-head.jpg', 'Jetour tractor head branding'],
    ['vehicle-branding/al-madeena-van.jpg', 'Al Madeena Touch Catering van on the move'],
    ['vehicle-branding/jubily-van-side.jpg', 'Jubily Wholesale van branding'],
  ]],
  ['Media & graphics', '09 Media & Graphics', [
    ['graphics/grocery-wall-graphic.jpg', 'Grocery delivery wall graphic with QR code'],
    ['graphics/allday-hoarding.jpg', 'allday market opening soon hoarding graphics'],
    ['graphics/site-hoardings.jpg', 'Construction site hoardings for several developers'],
    ['graphics/green-wall-graphics.jpg', 'Green wall graphics at a building entrance'],
    ['graphics/car-park-hoarding.jpg', 'Branded hoarding along a car park wall'],
    ['graphics/allday-hoarding-street.jpg', 'allday opening soon hoarding seen from the street'],
    ['graphics/allday-hoarding-wide.jpg', 'Allday Market opening soon hoarding along a store front'],
    ['graphics/palmon-group-hoarding-panels.jpg', 'Palmon Group site hoarding panels'],
    ['graphics/aramex-office-graphics.jpg', 'Aramex office reception wall graphics'],
  ]],
  ['LED screens', '10 Digital LED Screens', [
    ['led-screens/al-reem-plaza-ajman.jpg', 'Outdoor LED screen at Al Reem Plaza, Ajman'],
    ['led-screens/bake-my-day-city-walk.jpg', 'LCD screens installed at Bake My Day, City Walk, Dubai'],
    ['led-screens/cinema-menu-screens.jpg', 'Digital menu screens above a cinema snack counter'],
    ['led-screens/digital-standee.jpg', 'Freestanding digital standee screens'],
    ['led-screens/grand-city-mall-al-quoz.jpg', 'Indoor LED screen at Grand City Mall, Al Quoz, Dubai'],
    ['led-screens/italian-shoe-factory-al-quoz.jpg', 'Indoor LED screen at Italian Shoe Factory, Al Quoz, Dubai'],
    ['led-screens/mega-star-jewellers-sharjah.jpg', 'Indoor LED screen at Mega Star Jewellers, Sharjah'],
    ['led-screens/mercure-jebel-hafeet.jpg', 'Outdoor LED screen at Mercure Grand Hotel Jebel Hafeet, Al Ain'],
    ['led-screens/sacoor-brothers-dfc-mall.jpg', 'Indoor LED screen above the Sacoor Brothers store entrance, Dubai Festival City Mall'],
    ['led-screens/sacoor-brothers-mall-of-the-emirates.jpg', 'Tall indoor LED screens in the Sacoor Brothers store, Mall of the Emirates'],
    ['led-screens/souq-al-jubail-sharjah.jpg', 'Standing indoor LED screens at Souq Al Jubail, Sharjah'],
    ['led-screens/al-madina-hypermarket-screen-on.jpg', 'Al Madina Hypermarket facade LED screen'],
  ]],
];

const thumb = p => p.replace(/\/([^/]+)\.jpe?g$/, '/thumb/$1.jpg');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
for (const [, , photos] of categories) for (const [p] of photos) {
  for (const f of [p, thumb(p)]) if (!existsSync(`assets/img/cameo/${f}`)) throw new Error(`Missing photo: assets/img/cameo/${f}`);
}

// No "All" view (client, 17 Dec 2026): the page opens on the first category, Building & rooftop
const all = categories.flatMap(([label, , photos]) => photos.map(ph => [label, ...ph]));

const card = ([label, p, alt]) => `
                    <div class="col-lg-4 col-md-6" data-category="${esc(label)}"><article class="service-categories-grid h-100" aria-label="${esc(alt)}"><div class="service-categories-overlay"><img src="${img}${thumb(p)}" alt="${esc(alt)}" class="img-fluid" width="600" height="500" loading="lazy" decoding="async" /><a href="${img}${p}" class="arrow-btn image-popup" data-gallery="cameo-projects" data-title="${esc(alt)}" data-description="${esc(label)}" aria-label="View ${esc(alt)}"><i class="ti ti-arrow-up-right" aria-hidden="true"></i></a></div></article></div>`;
const chip = (label, n, on) => `<button type="button" data-filter="${esc(label)}" aria-pressed="${on}" aria-controls="project-results">${esc(label)} <span class="ca-filter-count">${n}</span></button>`;

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node scripts/projects-gallery.mjs <projects.json> <out.json>');
const page = JSON.parse(await readFile(input, 'utf8'));
const section = page.sections.find(s => s.id === 'projects-1');
if (!section) throw new Error('Section projects-1 not found');
const $ = load(section.html, null, false);

$('.ca-project-intro .ca-eyebrow').text('OUR PROJECT GALLERY');
$('.ca-project-intro p').text(`Browse ${all.length} photos of our work across the UAE, from building and shop front signs to wayfinding, vehicle graphics and LED screens. Pick a category to see one kind of work.`);
$('.ca-project-filters').html(categories.map(([label, , photos], i) => chip(label, photos.length, i === 0)).join(''));
$('#project-results').attr('data-batch', '12');
$('#load-projects').text('Load more photos');
// cheerio cannot set a <template>'s content, so the cards go in as text
const cards = all.map(card).join('') + '\n                ';
section.html = $.html().replace(/(<template id="project-cards">)[\s\S]*?(<\/template>)/, (m, open, close) => open + cards + close);
if (!section.html.includes(cards)) throw new Error('Project cards template not found');

await writeFile(output, JSON.stringify(cleanPage(page), null, 1));
console.log(`Wrote ${output}: ${all.length} photos in ${categories.length} categories`);
