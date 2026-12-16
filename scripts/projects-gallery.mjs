// Projects page gallery (Dec 2026): every distinct photo from the client's photo folders 02-10, plus the
// company-profile project photos that were on the page before. One card per photo; no photo appears twice.
// Repeats across the folders, the same picture saved under several names, were found by look and dropped.
// Categories are the client's own folders. "All" mixes them in turn so the first rows show each kind of work.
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
    ['outdoor-signage/samana-facade-lettering.jpg', 'Samana lettering on a residential building facade'],
    ['outdoor-signage/jotun-building-signage.jpg', 'Jotun rooftop signage above a palm-lined office building'],
    ['outdoor-signage/westland-auto-spare-parts.jpg', 'Westland Auto Spare Parts facade signage'],
    ['outdoor-signage/amber-market-building.jpg', 'Amber Market building signage'],
    ['outdoor-signage/al-ghurair-residence-facade.jpg', 'Al Ghurair Residence 5 facade lettering'],
    ['outdoor-signage/pasons-shopping-centre.jpg', 'Pasons Shopping Centre building signage'],
    ['outdoor-signage/acacia-garden-centre-night.jpg', 'Acacia Garden Centre entrance signage at night'],
    ['outdoor-signage/al-madina-supermarket-night.jpg', 'Al Madina Supermarket illuminated facade at night'],
    ['outdoor-signage/mango-market-facade.jpg', 'Mango Market facade letters and logo'],
    ['outdoor-signage/mango-market-front.jpg', 'Mango Market building with rooftop signage'],
    ['outdoor-signage/mango-market-corner.jpg', 'Mango Market rooftop letters below city towers'],
    ['outdoor-signage/burjeel-specialty-hospital.jpg', 'Burjeel Specialty Hospital building signage'],
    ['outdoor-signage/burjeel-hospital-entrance.jpg', 'Burjeel Specialty Hospital entrance facade'],
    ['outdoor-signage/burjeel-hospital-corner.jpg', 'Burjeel Specialty Hospital corner lettering'],
    ['outdoor-signage/amber-market-opening.jpg', 'Amber Market rooftop signage with opening soon graphics'],
    ['outdoor-signage/burjeel-hospital-night.jpg', 'Burjeel Specialty Hospital signage lit at night'],
    ['outdoor-signage/mango-market-towers.jpg', 'Mango Market rooftop signage with tower blocks behind'],
    ['outdoor-signage/mango-market-rooftop-letters.jpg', 'Mango Market rooftop letters on the building parapet'],
    ['outdoor-signage/mango-market-car-park-view.jpg', 'Mango Market rooftop signage seen across the car park'],
    ['outdoor-signage/burjeel-specialty-hospital-front.jpg', 'Burjeel Specialty Hospital facade signage'],
    ['outdoor-signage/amber-market-rooftop-lettering.jpg', 'Amber Market rooftop lettering beside a minaret'],
    ['client-projects/aramex-exterior-signage.jpeg', 'Aramex building signage'],
    ['projects/project-16.jpg', 'Grand Hyper building signage'],
    ['client-projects/mai-facade-lettering.jpeg', 'MAI facade lettering installation'],
    ['projects/project-02.jpg', 'Jotun Paints building signage'],
    ['projects/project-03.jpg', 'Emirates City Mall rooftop signage'],
    ['projects/project-04.jpg', 'Acacia Garden Center entrance signage'],
    ['projects/project-09.jpg', 'Al Madina Market building signage'],
    ['projects/project-10.jpg', 'Ledge Lounger 3D facade lettering'],
    ['projects/project-11.jpg', 'Mango Market rooftop signage'],
    ['projects/project-12.jpg', 'Shaklan Hypermarket facade signage'],
    ['projects/project-13.jpg', 'Rotopak building signage'],
  ]],
  ['Shop fronts', '03 Shop Front Signages', [
    ['outdoor-signage/alhind-gold-diamonds.jpg', 'Alhind Gold & Diamonds shop front signage'],
    ['outdoor-signage/shaklan-hypermarket-street.jpg', 'Shaklan Hypermarket street facade signage'],
    ['outdoor-signage/amber-market-corner-store.jpg', 'Amber Market corner store signage'],
    ['outdoor-signage/autoland-night.jpg', 'Autoland illuminated shop front at night'],
    ['outdoor-signage/urban-fitness-cart-store.jpg', 'Urban Fitness Cart shop front'],
    ['outdoor-signage/my-porter-cargo.jpg', 'My Porter Cargo Services shop front'],
    ['outdoor-signage/mango-market-store.jpg', 'Mango Market store front signage'],
    ['outdoor-signage/madinath-market-night.jpg', 'Madinath Market illuminated shop front at night'],
    ['outdoor-signage/panoor-restaurant.jpg', 'Panoor Restaurant shop front signage'],
    ['outdoor-signage/panoor-restaurant-street.jpg', 'Panoor Restaurant signage on a busy street'],
    ['outdoor-signage/mango-hypermarket.jpg', 'Mango Hypermarket front signage'],
    ['outdoor-signage/aramex-canopy.jpg', 'Aramex canopy signage'],
    ['outdoor-signage/burger-king-night.jpg', 'Burger King drive-thru store front at night'],
    ['outdoor-signage/burger-king-building.jpg', 'Burger King building signage'],
    ['outdoor-signage/allday-minimart.jpg', 'Allday Minimart signage with opening soon window graphics'],
    ['outdoor-signage/malabar-ruchi-laundry.jpg', 'Malabar Ruchi Restaurant and laundry shop fronts'],
    ['outdoor-signage/al-ghurair-residence-entrance.jpg', 'Al Ghurair Residence 5 entrance lettering at night'],
    ['indoor-signage/go-greek.jpg', 'Go Greek shop front in a mall'],
    ['indoor-signage/jollibee-store.jpg', 'Jollibee mall shop front with menu screens'],
    ['indoor-signage/mango-market-entrance.jpg', 'Mango Market illuminated entrance'],
    ['indoor-signage/jungle-juice-kiosk.jpg', 'Jungle Juice kiosk signage in a mall'],
    ['indoor-signage/texas-chicken.jpg', 'Texas Chicken counter signage'],
    ['indoor-signage/meeon-pharmacy.jpg', 'Meeon Pharmacy signage'],
    ['indoor-signage/jollibee-store-side.jpg', 'Jollibee store front lettering and neon'],
    ['led-screens/jollibee-menu-screens.jpg', 'Digital menu screens above the Jollibee counter'],
    ['outdoor-signage/wasl-fit-cladding-logo.jpg', 'wasl FIT logo on green wall cladding'],
    ['indoor-signage/jollibee-counter-front.jpg', 'Jollibee counter with illuminated sign and menu screens'],
    ['indoor-signage/jollibee-counter-diners.jpg', 'Jollibee food court counter with diners'],
    ['indoor-signage/jollibee-counter-close.jpg', 'Jollibee counter signage and menu screens close up'],
    ['indoor-signage/jollibee-neon-counter.jpg', 'Jollibee neon figures above a red counter'],
    ['indoor-signage/jollibee-counter-wide.jpg', 'Jollibee counter and seating in a food court'],
    ['indoor-signage/go-greek-counter.jpg', 'Go Greek counter with illuminated sign and menu screens'],
    ['outdoor-signage/burger-king-wall-logo.jpg', 'Burger King illuminated logo on a building wall'],
    ['outdoor-signage/allday-minimart-opening.jpg', 'allday minimart shop front sign above its opening soon hoarding'],
    ['client-projects/etihad-digital-signage.jpeg', 'Etihad Optical illuminated signage and digital display'],
    ['projects/project-01.jpg', 'Alhind Gold and Diamonds illuminated shop front'],
    ['projects/project-05.jpg', 'Panoor Restaurant shop front signage'],
    ['projects/project-07.jpg', 'Chickys Grill Hut illuminated signage at night'],
    ['projects/project-08.jpg', 'Food court entrance signage'],
    ['projects/project-15.jpg', 'Autoland illuminated shop front sign'],
    ['projects/project-17.jpg', 'Pick and Pack Minimart shop front'],
    ['projects/project-19.jpg', 'Garam Garam Restaurant and Cafe shop front'],
    ['projects/project-20.jpg', 'Coops supermarket illuminated signage at night'],
  ]],
  ['Structure & cladding', '04 Structure & Cladding Work', [
    ['outdoor-signage/steel-structure-frame.jpg', 'Steel frame structure built for signage'],
    ['outdoor-signage/jotun-pylon-structure.jpg', 'Jotun pylon sign frame during installation'],
    ['outdoor-signage/jotun-pylon-installation.jpg', 'Boom lifts installing the Jotun pylon sign'],
    ['outdoor-signage/shop-cladding-work.jpg', 'ACP cladding work on a shop front'],
    ['outdoor-signage/cladding-installation.jpg', 'Installer fixing cladding panels from scaffolding'],
    ['outdoor-signage/jotun-pylon-boom-lift.jpg', 'Installing the Jotun pylon sign from a boom lift'],
    ['client-projects/jotun-sign-installation.jpeg', 'Jotun pylon sign installation at dusk'],
  ]],
  ['Wayfinding & totems', '05 Wayfinding & Totem Signage', [
    ['outdoor-signage/jotun-pylon-night.jpg', 'Jotun pylon sign lit at night'],
    ['wayfinding-signage/aramex-pharma-totem.jpg', 'Aramex Pharma office directional totem'],
    ['wayfinding-signage/retail-access-sign.jpg', 'Retail Access projecting sign'],
    ['wayfinding-signage/wasl-51-more-parking.jpg', 'wasl 51 More Parking totem'],
    ['wayfinding-signage/gold-indoor-totem.jpg', 'Black and gold indoor directory totem'],
    ['wayfinding-signage/car-park-direction-signs.jpg', 'Illuminated more parking and exit signs in a basement car park'],
    ['wayfinding-signage/retail-access-sign-night.jpg', 'Retail Access sign lit at night'],
    ['wayfinding-signage/street-directional-post.jpg', 'Directional post to the villas and community centre'],
    ['wayfinding-signage/wasl-51-basement-parking.jpg', 'wasl 51 basement parking totem'],
    ['wayfinding-signage/wasl-51-free-basement-parking.jpg', 'wasl 51 Free Basement Parking totem'],
    ['wayfinding-signage/wasl-51-totem-night.jpg', 'wasl 51 totem lit at night'],
    ['wayfinding-signage/apartment-number-sign.jpg', 'Apartment block number signage'],
    ['wayfinding-signage/washroom-sign.jpg', 'Washroom projecting sign'],
    ['wayfinding-signage/villa-directional-post.jpg', 'Villa directional post with exit and block signs'],
    ['wayfinding-signage/building-wall-sign.jpg', 'Residents Parking sign on a building wall'],
    ['wayfinding-signage/wasl-51-block-totem.jpg', 'wasl 51 block totem beside bicycle storage'],
    ['wayfinding-signage/basement-parking-totem-night.jpg', 'Lit basement retail parking totem at night'],
    ['wayfinding-signage/lit-arrow-totem-night.jpg', 'Lit arrow totem at night'],
    ['wayfinding-signage/retail-entrance-car-park-sign.jpg', 'Retail entrance sign in a car park'],
    ['wayfinding-signage/car-park-ceiling-signs.jpg', 'Ceiling-hung signs over a car park lane'],
    ['wayfinding-signage/retail-entrance-1-sign.jpg', 'Illuminated Retail Entrance 1 sign in a basement car park'],
    ['wayfinding-signage/pedestrian-crossing-sign.jpg', 'Pedestrian crossing sign in a car park'],
    ['wayfinding-signage/car-park-information-board.jpg', 'Visitor parking information board'],
    ['wayfinding-signage/speed-limit-sign.jpg', '20 km/h speed limit sign'],
    ['wayfinding-signage/accessible-parking-sign.jpg', 'Accessible parking sign'],
    ['wayfinding-signage/burger-king-drive-thru-totem.jpg', 'Burger King drive-thru totem'],
    ['wayfinding-signage/wasl-51-block-totem-day.jpg', 'wasl 51 block directional totem'],
    ['wayfinding-signage/community-directional-post.jpg', 'Directional sign post beside a new community road'],
    ['wayfinding-signage/wasl-51-block-02-totem.jpg', 'wasl 51 more parking and Block 02 totem'],
    ['wayfinding-signage/wasl-51-block-01-totem.jpg', 'wasl 51 Block 01 totem'],
    ['wayfinding-signage/apartment-305-sign.jpg', 'Apartment 305 door number sign'],
    ['wayfinding-signage/retail-entry-wall-sign.jpg', 'Retail entry directional wall sign'],
    ['wayfinding-signage/villa-street-directional-post.jpg', 'Street directional sign post for villa blocks'],
    ['wayfinding-signage/washroom-wall-sign.jpg', 'Washroom directional sign on a building wall'],
    ['wayfinding-signage/building-entrance-wall-sign.jpg', 'Directional wall sign at a building entrance'],
    ['wayfinding-signage/wasl-51-block-b-e-totem.jpg', 'wasl 51 totem for blocks B to E'],
    ['wayfinding-signage/car-park-exit-sign.jpg', 'Illuminated exit and more parking sign in a basement car park'],
    ['wayfinding-signage/car-park-more-parking-dark.jpg', 'Illuminated more parking sign in a dark basement'],
    ['wayfinding-signage/wasl-51-basement-parking-totem.jpg', 'wasl 51 basement parking totem'],
    ['wayfinding-signage/car-park-exit-more-parking.jpg', 'Basement car park exit and more parking sign'],
    ['wayfinding-signage/car-park-more-parking-exit.jpg', 'Basement car park more parking and exit sign'],
    ['wayfinding-signage/car-park-entrance-sign.jpg', 'Car park entrance sign above a basement ramp'],
    ['wayfinding-signage/crossing-sign-shaded-parking.jpg', 'Pedestrian crossing sign in a shaded car park'],
    ['wayfinding-signage/crossing-sign-kerb.jpg', 'Pedestrian crossing sign on a car park kerb'],
    ['wayfinding-signage/crossing-sign-walkway.jpg', 'Pedestrian crossing sign at a car park walkway'],
    ['wayfinding-signage/crossing-sign-corner.jpg', 'Pedestrian crossing sign at a car park corner'],
    ['wayfinding-signage/ahead-only-sign.jpg', 'Ahead only sign in an open car park'],
    ['wayfinding-signage/crossing-sign-canopy.jpg', 'Pedestrian crossing sign under a car park canopy'],
    ['wayfinding-signage/crossing-sign-building.jpg', 'Pedestrian crossing sign beside an office building'],
    ['wayfinding-signage/burger-king-thank-you-totem.jpg', 'Burger King drive-thru thank you totem at night'],
  ]],
  ['Reception', '06 Reception Signage', [
    ['indoor-signage/mtree-consulting-logo.jpg', 'Mtree Consulting illuminated logo on a dark wall'],
    ['indoor-signage/wasl-fit-wall-logo.jpg', 'wasl FIT logo on a reception wall'],
    ['indoor-signage/reception-palm-logo.jpg', 'Palm logo and Arabic lettering on a reception wall'],
    ['indoor-signage/skyline-lettering.jpg', 'Skyline brushed metal 3D lettering on a stone wall'],
    ['indoor-signage/gym-weight-training.jpg', 'Weight Training wall lettering in a gym'],
    ['indoor-signage/gym-wall-graphics.jpg', 'Fitness Just Got Serious lit wall in a gym'],
    ['indoor-signage/jollibee-neon-figures.jpg', 'Neon line figures on a Jollibee wall'],
    ['indoor-signage/fresh-is-good-counter.jpg', 'Fresh is good illuminated counter lettering in a mall'],
    ['client-projects/wellington-illuminated-lettering.jpeg', 'Wellington illuminated lettering'],
    ['client-projects/nexus-branded-display.jpeg', 'Nexus branded display'],
    ['projects/project-06.jpg', 'Dr. Nutrition illuminated wall logo'],
    ['projects/project-14.jpg', 'Kmart Group brushed gold reception logo'],
  ]],
  ['Internal ID signs', '07 Internal ID & Wayfinding Signage', [
    ['wayfinding-signage/braille-room-sign.jpg', 'Brushed metal room sign with braille'],
    ['wayfinding-signage/room-sign-samples.jpg', 'Room number and stair sign plates'],
    ['wayfinding-signage/door-number-plate.jpg', 'Door number plate'],
    ['client-projects/fresh-produce-indoor-signage.jpeg', 'Fresh Produce aisle sign in a supermarket'],
  ]],
  ['Vehicle graphics', '08 Vehicle Graphics', [
    ['vehicle-branding/aramex-van.jpg', 'Aramex van with a full vehicle wrap'],
    ['vehicle-branding/coolline-car.jpg', 'Coolline car branding'],
    ['vehicle-branding/acme-max-van.jpg', 'Acme Max van branding'],
    ['vehicle-branding/mawja-van.jpg', 'Mawja soda van wrap'],
    ['vehicle-branding/al-madeena-van-workshop.jpg', 'Al Madeena van branding outside the Cameo workshop'],
    ['vehicle-branding/al-madeena-van-right.jpg', 'Al Madeena catering van, right side'],
    ['vehicle-branding/flatbed-truck-rear.jpg', 'Orange flatbed recovery truck, rear view'],
    ['vehicle-branding/stars-printing-van.jpg', 'Star Printing and Packaging van branding'],
    ['vehicle-branding/capital-flour-mill-van.jpg', 'Capital Spices Flour Mill van branding'],
    ['vehicle-branding/urban-fitness-cart-van.jpg', 'Urban Fitness Cart van branding'],
    ['vehicle-branding/platinum-properties-pickup.jpg', 'Platinum Middle East Properties pickup branding'],
    ['vehicle-branding/jetour-truck-side.jpg', 'Jetour truck branding outside the Cameo workshop'],
    ['vehicle-branding/coolline-fleet.jpg', 'Coolline fleet van branding'],
    ['vehicle-branding/imc-tow-truck.jpg', 'IMC tow truck branding'],
    ['vehicle-branding/gallega-logistics-truck.jpg', 'Gallega Global Logistics truck branding'],
    ['vehicle-branding/jotun-greensteps-truck.jpg', 'Jotun GreenSteps truck branding'],
    ['vehicle-branding/jetour-truck-front.jpg', 'Jetour truck front branding'],
    ['vehicle-branding/jetour-truck-street.jpg', 'Jetour truck branding on the road'],
    ['vehicle-branding/jetour-box-graphics.jpg', 'Jetour truck box graphics'],
    ['vehicle-branding/jetour-tractor-head.jpg', 'Jetour tractor head branding'],
    ['vehicle-branding/jetour-truck-front-view.jpg', 'Jetour truck cab branding, front view'],
    ['vehicle-branding/jetour-truck-side-2.jpg', 'Jetour truck side graphics'],
    ['vehicle-branding/al-madeena-van-side.jpg', 'Al Madeena Touch Catering van branding'],
    ['vehicle-branding/al-madeena-van.jpg', 'Al Madeena Touch Catering van on the move'],
    ['vehicle-branding/al-madeena-van-front.jpg', 'Al Madeena Touch Catering van bonnet logo'],
    ['vehicle-branding/al-madeena-van-rear.jpg', 'Al Madeena Touch Catering van rear graphics'],
    ['vehicle-branding/al-madeena-van-left.jpg', 'Al Madeena Touch Catering van, left side'],
    ['vehicle-branding/al-madeena-van-left-2.jpg', 'Al Madeena Touch Catering van, full side wrap'],
    ['vehicle-branding/jubily-van-rear.jpg', 'Jubily Wholesale van rear graphics'],
    ['vehicle-branding/jubily-van-side.jpg', 'Jubily Wholesale van branding'],
    ['vehicle-branding/jubily-van-side-2.jpg', 'Jubily Wholesale van, side view'],
    ['vehicle-branding/jubily-van-front.jpg', 'Jubily Wholesale van, front view'],
    ['vehicle-branding/imc-tow-truck-front.jpg', 'IMC recovery truck cab branding'],
    ['vehicle-branding/imc-tow-truck-side.jpg', 'IMC recovery truck branding'],
    ['vehicle-branding/tow-truck-before-front.jpg', 'Recovery truck before branding, front'],
    ['vehicle-branding/tow-truck-before-side.jpg', 'Recovery truck before branding, side'],
    ['vehicle-branding/imc-tow-truck-rear.jpg', 'IMC recovery truck rear graphics'],
    ['vehicle-branding/imc-tow-truck-right.jpg', 'IMC recovery truck, right side'],
    ['vehicle-branding/tow-truck-before-rear.jpg', 'Recovery truck before branding, rear'],
    ['client-projects/aramex-van-branding.jpeg', 'Aramex van fleet branding'],
    ['client-projects/jetour-vehicle-branding.jpeg', 'Jetour truck branding'],
  ]],
  ['Media & graphics', '09 Media & Graphics', [
    ['graphics/grocery-wall-graphic.jpg', 'Grocery delivery wall graphic with QR code'],
    ['graphics/site-hoardings.jpg', 'Construction site hoardings for several developers'],
    ['graphics/green-wall-graphics.jpg', 'Green wall graphics at a building entrance'],
    ['graphics/car-park-hoarding.jpg', 'Branded hoarding along a car park wall'],
    ['graphics/allday-hoarding-wide.jpg', 'Allday Market opening soon hoarding along a store front'],
    ['graphics/allday-hoarding.jpg', 'allday market opening soon hoarding graphics'],
    ['graphics/palmon-group-hoarding.jpg', 'Palmon Group site hoarding'],
    ['graphics/aramex-office-graphics.jpg', 'Aramex office reception wall graphics'],
    ['graphics/allday-hoarding-street.jpg', 'allday opening soon hoarding seen from the street'],
    ['graphics/allday-hoarding-install.jpg', 'allday opening soon hoarding during installation'],
    ['graphics/palmon-group-hoarding-panels.jpg', 'Palmon Group site hoarding panels'],
    ['graphics/palmon-group-hoarding-site.jpg', 'Palmon Group hoarding around a building site'],
    ['projects/project-18.jpg', 'Emaar shop window graphics'],
  ]],
  ['LED screens', '10 Digital LED Screens', [
    ['led-screens/cinema-menu-screens.jpg', 'Digital menu screens above a cinema snack counter'],
    ['led-screens/digital-standee.jpg', 'Freestanding digital standee screens'],
    ['led-screens/al-reem-plaza-ajman.jpg', 'Outdoor LED screen at Al Reem Plaza, Ajman'],
    ['led-screens/bake-my-day-city-walk.jpg', 'LCD screens installed at Bake My Day, City Walk, Dubai'],
    ['led-screens/grand-city-mall-al-quoz.jpg', 'Indoor LED screen at Grand City Mall, Al Quoz, Dubai'],
    ['led-screens/italian-shoe-factory-al-quoz.jpg', 'Indoor LED screen at Italian Shoe Factory, Al Quoz, Dubai'],
    ['led-screens/mercure-jebel-hafeet.jpg', 'Outdoor LED screen at Mercure Grand Hotel Jebel Hafeet, Al Ain'],
    ['led-screens/sacoor-brothers-dfc-mall.jpg', 'Indoor LED screen above the Sacoor Brothers store entrance, Dubai Festival City Mall'],
    ['led-screens/sacoor-brothers-mall-of-the-emirates.jpg', 'Tall indoor LED screens in the Sacoor Brothers store, Mall of the Emirates'],
    ['led-screens/souq-al-jubail-sharjah.jpg', 'Standing indoor LED screens at Souq Al Jubail, Sharjah'],
    ['led-screens/mega-star-jewellers-sharjah.jpg', 'Indoor LED screen at Mega Star Jewellers, Sharjah'],
    ['led-screens/al-madina-hypermarket-screen-on.jpg', 'Al Madina Hypermarket facade LED screen'],
  ]],
];

const thumb = p => p.replace(/\/([^/]+)\.jpe?g$/, '/thumb/$1.jpg');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
for (const [, , photos] of categories) for (const [p] of photos) {
  for (const f of [p, thumb(p)]) if (!existsSync(`assets/img/cameo/${f}`)) throw new Error(`Missing photo: assets/img/cameo/${f}`);
}

// "All": one from each category in turn
const all = []; const queues = categories.map(([label, , photos]) => photos.map(ph => [label, ...ph]));
while (queues.some(q => q.length)) for (const q of queues) if (q.length) all.push(q.shift());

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
$('.ca-project-filters').html([chip('All', all.length, true), ...categories.map(([label, , photos]) => chip(label, photos.length, false))].join(''));
$('#project-results').attr('data-batch', '12');
$('#load-projects').text('Load more photos');
// cheerio cannot set a <template>'s content, so the cards go in as text
const cards = all.map(card).join('') + '\n                ';
section.html = $.html().replace(/(<template id="project-cards">)[\s\S]*?(<\/template>)/, (m, open, close) => open + cards + close);
if (!section.html.includes(cards)) throw new Error('Project cards template not found');

await writeFile(output, JSON.stringify(cleanPage(page), null, 1));
console.log(`Wrote ${output}: ${all.length} photos in ${categories.length} categories`);
