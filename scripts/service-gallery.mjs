// Photo galleries for service pages (Dec 2026), plus a few of the photos as Home slider slides.
//  - Service page: a gallery section of all the photos, after "What we can create for you".
//    Thumbnails (800x600) in the grid, the 1600px photo in the lightbox.
//  - Home, projects slider: a few of them as new slides.
// Images: assets/img/cameo/<folder>/<name>.jpg and thumb/<name>.jpg.
// Styles: assets/scss/cameo/_services-gallery.scss.
// Usage: node scripts/service-gallery.mjs <vehicle|led|outdoor|indoor|wayfinding|graphics> service <service-page.json> <out.json>
//        node scripts/service-gallery.mjs <vehicle|led> home <home.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const INITIAL = 12; // photos shown before "Show all"
const esc = s =>s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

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
      // jotun-greensteps-truck left out: it is the page's banner photo (client-projects/jotun-truck-branding)
      ['mawja-van', 'Mawja soda van wrap'],
      ['acme-max-van', 'Acme Max van branding'],
      ['coolline-car', 'Coolline car branding'],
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
      ['al-reem-plaza-ajman', 'Outdoor LED screen at Al Reem Plaza, Ajman', 'LED screen, outdoor · 352 × 240 cm · P4'],
      ['sacoor-brothers-mall-of-the-emirates', 'Tall indoor LED screens in the Sacoor Brothers store, Mall of the Emirates', 'LED screen, indoor · 96 × 320 cm · P1.8'],
      ['mega-star-jewellers-sharjah', 'Indoor LED screen at Mega Star Jewellers, Sharjah', 'LED screen, indoor · 96 × 160 cm · P2.5'],
      ['souq-al-jubail-sharjah', 'Standing indoor LED screens at Souq Al Jubail, Sharjah', 'LED screen, indoor · 96 × 224 cm · P1.86'],
      ['italian-shoe-factory-al-quoz', 'Indoor LED screen at Italian Shoe Factory, Al Quoz, Dubai', 'LED screen, indoor · 488 × 128 cm · P2.5'],
      ['bake-my-day-city-walk', 'LCD screens installed at Bake My Day, City Walk, Dubai', 'LCD TV screens · 65 inch'],
      ['jollibee-menu-screens', 'Digital menu screens above the Jollibee counter'],
      ['digital-standee', 'Freestanding digital standee screens'],
      // cinema-menu-screens is the page's intro photo, so it is not repeated here
    ],
  },
  // From the company photo folders 02-05, 06, 07 and 09 (Dec 2026). Repeats and near-identical shots were
  // left out; the page's banner and intro photos are not repeated in its gallery.
  outdoor: {
    folder: 'outdoor-signage',
    after: 'service-outdoor-signage-2',
    id: 'service-outdoor-signage-gallery',
    anchor: 'outdoor-projects',
    name: 'Outdoor signage we have installed',
    eyebrow: 'OUR WORK ACROSS THE UAE',
    title: 'Outdoor signage we have installed.',
    intro: 'Rooftop letters, building names, shop fronts and the steel and cladding behind them, built and installed by our own team.',
    label: 'Outdoor signage projects',
    groups: [['building', 'Buildings & rooftops'], ['shopfront', 'Shop fronts'], ['structure', 'Structures & cladding']],
    photos: [
      ['burjeel-hospital-night', 'Burjeel Specialty Hospital signage lit at night', null, 'building'],
      ['samana-facade-lettering', 'Samana lettering on a residential building facade', null, 'building'],
      ['jotun-building-signage', 'Jotun rooftop signage above a palm-lined office building', null, 'building'],
      ['alhind-gold-diamonds', 'Alhind Gold & Diamonds shop front signage', null, 'shopfront'],
      ['jotun-pylon-installation', 'Boom lifts installing the Jotun pylon sign', null, 'structure'],
      ['amber-market-building', 'Amber Market building signage', null, 'building'],
      ['autoland-night', 'Autoland illuminated shop front at night', null, 'shopfront'],
      ['acacia-garden-centre-night', 'Acacia Garden Centre entrance signage at night', null, 'building'],
      ['burger-king-building', 'Burger King building signage', null, 'shopfront'],
      ['aramex-red-building', 'Aramex lettering on a red logistics building', null, 'building'],
      ['pasons-shopping-centre', 'Pasons Shopping Centre building signage', null, 'building'],
      ['panoor-restaurant', 'Panoor Restaurant shop front signage', null, 'shopfront'],
      ['al-ghurair-residence-facade', 'Al Ghurair Residence 5 facade lettering', null, 'building'],
      ['mango-market-corner', 'Mango Market rooftop letters below city towers', null, 'building'],
      ['madinath-market-night', 'Madinath Market illuminated shop front at night', null, 'shopfront'],
      ['jotun-pylon-night', 'Jotun pylon sign lit at night', null, 'structure'],
      ['burjeel-hospital-entrance', 'Burjeel Specialty Hospital entrance facade', null, 'building'],
      ['westland-auto-spare-parts', 'Westland Auto Spare Parts facade signage', null, 'shopfront'],
      ['al-madina-supermarket-night', 'Al Madina Supermarket illuminated facade at night', null, 'shopfront'],
      ['mango-market-facade', 'Mango Market facade letters and logo', null, 'building'],
      ['shaklan-hypermarket-street', 'Shaklan Hypermarket street facade signage', null, 'shopfront'],
      ['cladding-installation', 'Installer fixing cladding panels from scaffolding', null, 'structure'],
      ['burjeel-hospital-corner', 'Burjeel Specialty Hospital corner lettering', null, 'building'],
      ['amber-market-corner-store', 'Amber Market corner store signage', null, 'shopfront'],
      ['mango-market-front', 'Mango Market building with rooftop signage', null, 'building'],
      ['burger-king-night', 'Burger King drive-thru store front at night', null, 'shopfront'],
      ['jotun-pylon-structure', 'Jotun pylon sign frame during installation', null, 'structure'],
      ['amber-market-opening', 'Amber Market rooftop signage with opening soon graphics', null, 'building'],
      ['urban-fitness-cart-store', 'Urban Fitness Cart shop front', null, 'shopfront'],
      ['al-ghurair-residence-entrance', 'Al Ghurair Residence 5 entrance lettering at night', null, 'building'],
      ['mango-hypermarket', 'Mango Hypermarket front signage', null, 'shopfront'],
      ['shop-cladding-work', 'ACP cladding work on a shop front', null, 'structure'],
      ['aramex-canopy', 'Aramex canopy signage', null, 'shopfront'],
      ['panoor-restaurant-street', 'Panoor Restaurant signage on a busy street', null, 'shopfront'],
      ['mango-market-store', 'Mango Market store front signage', null, 'shopfront'],
      ['steel-structure-frame', 'Steel frame structure built for signage', null, 'structure'],
      ['my-porter-cargo', 'My Porter Cargo Services shop front', null, 'shopfront'],
      ['allday-minimart', 'Allday Minimart signage with opening soon window graphics', null, 'shopfront'],
      ['malabar-ruchi-laundry', 'Malabar Ruchi Restaurant and laundry shop fronts', null, 'shopfront'],
      // burjeel-specialty-hospital is the page's intro photo
    ],
  },
  indoor: {
    folder: 'indoor-signage',
    after: 'service-indoor-signage-2',
    id: 'service-indoor-signage-gallery',
    anchor: 'indoor-projects',
    name: 'Indoor signage we have installed',
    eyebrow: 'OUR WORK INSIDE',
    title: 'Indoor signage we have installed.',
    intro: 'Reception logos, feature walls and mall shop fronts, made to suit the space and the brand.',
    label: 'Indoor signage projects',
    groups: [['reception', 'Receptions & feature walls'], ['mall', 'Mall shop fronts']],
    photos: [
      ['mtree-consulting-logo', 'Mtree Consulting illuminated logo on a dark wall', null, 'reception'],
      ['jollibee-store', 'Jollibee mall shop front with menu screens', null, 'mall'],
      ['wasl-fit-wall-logo', 'wasl FIT logo on a reception wall', null, 'reception'],
      ['jungle-juice-kiosk', 'Jungle Juice kiosk signage in a mall', null, 'mall'],
      ['gym-wall-graphics', 'Fitness Just Got Serious lit wall in a gym', null, 'reception'],
      ['texas-chicken', 'Texas Chicken counter signage', null, 'mall'],
      ['reception-palm-logo', 'Palm logo and Arabic lettering on a reception wall', null, 'reception'],
      ['go-greek', 'Go Greek shop front in a mall', null, 'mall'],
      ['jollibee-neon-figures', 'Neon line figures on a Jollibee wall', null, 'reception'],
      ['meeon-pharmacy', 'Meeon Pharmacy signage', null, 'mall'],
      ['gym-weight-training', 'Weight Training wall lettering in a gym', null, 'reception'],
      ['mango-market-entrance', 'Mango Market illuminated entrance', null, 'mall'],
      ['jollibee-store-side', 'Jollibee store front lettering and neon', null, 'mall'],
      // skyline-lettering is the page's intro photo
    ],
  },
  wayfinding: {
    folder: 'wayfinding-signage',
    after: 'service-wayfinding-signage-2',
    id: 'service-wayfinding-signage-gallery',
    anchor: 'wayfinding-projects',
    name: 'Wayfinding we have installed',
    eyebrow: 'OUR WORK ON SITE',
    title: 'Wayfinding we have installed.',
    intro: 'Totems, directional posts, car park systems and room ID plates that help people find their way, by day and by night.',
    label: 'Wayfinding signage projects',
    groups: [['totem', 'Totems & directionals'], ['carpark', 'Car parks'], ['building', 'Building signs'], ['id', 'Room ID & plates']],
    photos: [
      ['wasl-51-more-parking', 'wasl 51 More Parking totem', null, 'totem'],
      ['retail-entrance-car-park-sign', 'Retail entrance sign in a car park', null, 'carpark'],
      ['retail-access-sign-night', 'Retail Access sign lit at night', null, 'building'],
      ['braille-room-sign', 'Brushed metal room sign with braille', null, 'id'],
      ['aramex-pharma-totem', 'Aramex Pharma office directional totem', null, 'totem'],
      ['villa-directional-post', 'Villa directional post with exit and block signs', null, 'totem'],
      ['wasl-51-totem-night', 'wasl 51 totem lit at night', null, 'totem'],
      ['car-park-ceiling-signs', 'Ceiling-hung signs over a car park lane', null, 'carpark'],
      ['room-sign-samples', 'Room number and stair sign plates', null, 'id'],
      ['retail-access-sign', 'Retail Access projecting sign', null, 'building'],
      ['gold-indoor-totem', 'Black and gold indoor directory totem', null, 'totem'],
      ['wasl-51-free-basement-parking', 'wasl 51 Free Basement Parking totem', null, 'totem'],
      ['pedestrian-crossing-sign', 'Pedestrian crossing sign in a car park', null, 'carpark'],
      ['washroom-sign', 'Washroom projecting sign', null, 'building'],
      ['basement-parking-totem-night', 'Lit basement retail parking totem at night', null, 'totem'],
      ['door-number-plate', 'Door number plate', null, 'id'],
      ['street-directional-post', 'Directional post to the villas and community centre', null, 'totem'],
      ['accessible-parking-sign', 'Accessible parking sign', null, 'carpark'],
      ['building-wall-sign', 'Residents Parking sign on a building wall', null, 'building'],
      ['burger-king-drive-thru-totem', 'Burger King drive-thru totem', null, 'totem'],
      ['speed-limit-sign', '20 km/h speed limit sign', null, 'carpark'],
      ['wasl-51-basement-parking', 'wasl 51 basement parking totem', null, 'totem'],
      ['apartment-number-sign', 'Apartment block number signage', null, 'id'],
      ['car-park-information-board', 'Visitor parking information board', null, 'carpark'],
      ['lit-arrow-totem-night', 'Lit arrow totem at night', null, 'totem'],
      ['wasl-51-block-totem', 'wasl 51 block totem beside bicycle storage', null, 'totem'],
      // car-park-direction-signs is the banner photo and retail-entrance-1-sign the intro photo
    ],
  },
  graphics: {
    folder: 'graphics',
    after: 'service-graphics-2',
    id: 'service-graphics-gallery',
    anchor: 'graphics-projects',
    name: 'Graphics we have installed',
    eyebrow: 'OUR WORK ON WALLS AND HOARDINGS',
    title: 'Graphics we have installed.',
    intro: 'Site hoardings, opening-soon wraps and wall graphics, printed and fitted on site.',
    label: 'Graphics projects',
    photos: [
      ['palmon-group-hoarding', 'Palmon Group site hoarding'],
      ['allday-hoarding-wide', 'Allday Market opening soon hoarding along a store front'],
      ['grocery-wall-graphic', 'Grocery delivery wall graphic with QR code'],
      ['site-hoardings', 'Construction site hoardings for several developers'],
      ['green-wall-graphics', 'Green wall graphics at a building entrance'],
      ['car-park-hoarding', 'Branded hoarding along a car park wall'],
      // allday-hoarding is the banner photo and aramex-office-graphics the intro photo
    ],
  },
};

const [key, mode, input, output] = process.argv.slice(2);
const g = galleries[key];
if (!g || !['service', 'home'].includes(mode) || !input || !output || (mode === 'home' && !g.home)) throw new Error(`Usage: node scripts/service-gallery.mjs <${Object.keys(galleries).join('|')}> service|home <in.json> <out.json> (home: vehicle and led only)`);
const dir = `/assets/img/cameo/${g.folder}/`;
const page = JSON.parse(await readFile(input, 'utf8'));

if (mode === 'service') {
  const names = new Set();
  for (const [name, , , group] of g.photos) {
    if (names.has(name)) throw new Error(`${name} is listed twice`);
    names.add(name);
    if (g.groups && !g.groups.some(([key]) => key === group)) throw new Error(`${name} has no valid group`);
  }
  const items = g.photos.map(([name, alt, details, group]) => {
    const box = details ? ` data-title="${esc(alt)}" data-description="${esc(details)}"` : ` data-title="${esc(alt)}"`;
    return `\n                    <li${group ? ` data-group="${group}"` : ''}><a href="${dir}${name}.jpg" class="image-popup" data-gallery="${g.folder}"${box} aria-label="View ${esc(alt)}"><img src="${dir}thumb/${name}.jpg" alt="${esc(alt)}" width="800" height="600" loading="lazy" decoding="async" /></a></li>`;
  }).join('');
  // Filter chips when the photos have groups; past INITIAL photos the rest wait behind "Show all" (web/src/runtime.js)
  const chips = g.groups ? `
                <div class="cs-gallery-filters" role="group" aria-label="Show photos of">
                    <button type="button" data-gallery-filter="all" aria-pressed="true">All <span>${g.photos.length}</span></button>${g.groups.map(([key, label]) => `
                    <button type="button" data-gallery-filter="${key}" aria-pressed="false">${label} <span>${g.photos.filter(p => p[3] === key).length}</span></button>`).join('')}
                </div>` : '';
  const more = g.photos.length > INITIAL ? `
                <div class="cs-gallery-more-wrap"><button type="button" class="primary-btn cs-gallery-more" data-gallery-more>Show all ${g.photos.length} photos</button></div>` : '';
  const section = {
    id: g.id,
    name: g.name,
    html: `<section class="ca-section cs-gallery" id="${g.anchor}" aria-labelledby="${g.anchor}-title">
            <div class="container">
                <div class="cs-gallery-head"><div><span class="ca-eyebrow">${g.eyebrow}</span><h2 id="${g.anchor}-title">${g.title}</h2></div><p>${g.intro}</p></div>${chips}
                <ul class="cs-gallery-grid" aria-label="${g.label}"${more ? ` data-initial="${INITIAL}"` : ''}>${items}
                </ul>${more}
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
