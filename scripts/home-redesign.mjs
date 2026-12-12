// Builds the redesigned Home page (draft) from the live published Home content.
// Usage: node scripts/home-redesign.mjs <live-home.json> <out.json>
// Keeps the header, hero slider, map and auxiliary markup (runtime.js depends on them);
// replaces the 17 legacy sections with 9 focused ones styled by /assets/css/cameo-home-v2.css.
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node scripts/home-redesign.mjs <live-home.json> <out.json>');
const live = JSON.parse(await readFile(input, 'utf8'));
const P = '/assets/img/cameo/client-projects/';
const img = (file, alt, w = 1600, h = 1200, extra = '') => `<img src="${file.startsWith('/') ? file : P + file}" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async"${extra}>`;
const arrow = '<i class="ti ti-arrow-up-right" aria-hidden="true"></i>';
const head = (eyebrow, h2, lead = '') => `<div class="cx-head"><p class="cx-eyebrow">${eyebrow}</p><h2>${h2}</h2>${lead ? `<p class="cx-lead">${lead}</p>` : ''}</div>`;

// 0. Hero: same slider markup, new words.
const hero$ = load(live.sections.find(s => s.id === 'index-skin2-0').html, null, false);
hero$('.banner-content-one h1.title').html('<span>Signage &amp; wayfinding,</span><span>built in-house.</span>');
hero$('.banner-content-one h4').replaceWith('<p class="cx-hero-lead">Design drawings, fabrication and installation for developers, consultants, main contractors and brands across the UAE. 500+ projects since 2022.</p>');
hero$('.banner-btn').html(`<a href="#cx-projects" class="primary-btn">View projects ${arrow}</a><a href="/contact-us" class="secondary-btn">Request a quote ${arrow}</a>`);
hero$('.banner-scroll-btn').attr('href', '#cx-about');
hero$('.wow').removeClass('wow fadeInUp');
hero$('.section-title.d-none, .sub-title.d-none').remove();

const sections = [
 { id: 'index-skin2-0', name: 'Hero Banner', html: hero$.html() },

 { id: 'cx-about', name: 'About Cameo', html: `<section class="cx-section cx-about" id="cx-about"><div class="container">
<div class="cx-head cx-head--wide"><h2 class="cx-eyebrow cx-eyebrow-h">About Cameo</h2><p class="cx-statement" data-word-highlight>Since 2022, one <em>in-house</em> team has drawn, built and installed signage across the UAE, from a single storefront to wayfinding for whole buildings.</p></div>
<div class="cx-about-foot"><div class="cx-about-text">
<p>Head office in Al Qusais, Dubai, with offices in Abu Dhabi and Sharjah. Design, materials, fabrication, finishing and installation all stay with our own team.</p>
<a href="/about-us" class="cx-link">About the company ${arrow}</a>
</div><dl class="cx-stats">
<div><dt>4 years</dt><dd>In business since 2022</dd></div>
<div><dt>500+</dt><dd>Signage projects completed</dd></div>
<div><dt>200+</dt><dd>Businesses served across the UAE</dd></div>
<div><dt>30+</dt><dd>Fabricators, designers and installers</dd></div>
</dl></div>
</div></section>` },

 { id: 'cx-services', name: 'Services', html: `<section class="cx-section cx-h2 cx-services cx-surface" id="cx-services"><div class="container cx-g2"><div class="cx-row">
${head('Services', 'Signage services for every part of a building.', 'Each service runs from survey and design drawings through fabrication to installation.')}
<div class="cx-cards">
<a class="cx-card" href="/service-wayfinding-signage"><figure class="cx-photo">${img('fresh-produce-indoor-signage.jpeg', 'Indoor directional and category signage in a supermarket')}</figure><h3>Wayfinding signage</h3><p>Directional signs, directories and room identification for offices, malls, hospitals and residential buildings.</p></a>
<a class="cx-card" href="/service-outdoor-signage"><figure class="cx-photo">${img('shaklan-illuminated-signage.jpeg', 'Illuminated Shaklan Hypermarket facade sign')}</figure><h3>Outdoor signage</h3><p>Building and rooftop letters, facade signs and illuminated storefronts made for UAE heat and sun.</p></a>
<a class="cx-card" href="/service-indoor-signage"><figure class="cx-photo">${img('checkout-indoor-lettering.jpeg', 'Indoor dimensional lettering in a retail store')}</figure><h3>Indoor signage</h3><p>Reception logos, wall lettering and branded interiors for offices, showrooms and retail.</p></a>
</div></div><div class="cx-row"><div class="cx-cards">
<a class="cx-card" href="/service-graphics"><figure class="cx-photo">${img('family-dine-signboard.jpeg', 'Family Dine Restaurant fascia sign and window graphics', 1600, 788)}</figure><h3>Wall and window graphics</h3><p>Wall, window and glass graphics, printed and installed to your brand guidelines.</p></a>
<a class="cx-card" href="/service-led-screen"><figure class="cx-photo">${img('fresh-produce-display-panel.jpeg', 'Digital display panel above a supermarket aisle')}</figure><h3>LED screens</h3><p>LED screens and digital displays for storefronts, lobbies and commercial spaces.</p></a>
<a class="cx-card" href="/service-vehicle-branding"><figure class="cx-photo">${img('jotun-truck-branding.jpeg', 'Jotun branded delivery truck')}</figure><h3>Vehicle branding</h3><p>Fleet and vehicle graphics that carry your brand on every delivery route.</p></a>
</div>
<div class="cx-also"><p class="cx-eyebrow">Also built in-house</p><ul>
<li><h3>Exhibition stands</h3><p>Booths and stands for trade shows and events.</p></li>
<li><h3>Display stands</h3><p>Product and promotional displays for retail.</p></li>
<li><h3>Interactive kiosks</h3><p>Digital kiosks for customer self-service.</p></li>
<li><h3>Custom sign boards</h3><p>Sign boards for businesses of every size.</p></li>
</ul></div>
</div></div></section>` },

 { id: 'cx-process', name: 'How we deliver', html: `<section class="cx-section cx-process" id="cx-process" data-chapters><div class="container">
<div class="cx-split"><div class="cx-chapters-text">${head('How we deliver', 'One team for the whole signage package.', 'For developers, consultants and main contractors we take the full scope, from the first site visit to the documented handover.')}
<ol class="cx-steps">
<li class="is-active"><span>01</span><div><h3>Survey and design</h3><p>Site measurements, design drawings and material samples, prepared around your brand guidelines and site conditions.</p></div></li>
<li><span>02</span><div><h3>Approvals and coordination</h3><p>Drawings, revisions and approvals coordinated with your team, with clear progress updates throughout production.</p></div></li>
<li><span>03</span><div><h3>Fabrication</h3><p>Acrylic, aluminium, stainless steel, LED modules and vinyl, built and quality-checked in-house.</p></div></li>
<li><span>04</span><div><h3>Installation and handover</h3><p>Our trained crews install, test and hand over, followed by after-service support.</p></div></li>
</ol></div><figure class="cx-photo cx-photo--tall cx-chapter-frame">${img('aramex-exterior-signage.jpeg', 'Aramex office building with facade lettering', 1600, 1200, ' class="is-active"')}${img('mango-rooftop-signage.jpeg', 'Mango Hypermarket facade shared with neighbouring tenant signs', 1600, 1200)}${img('nexus-branded-display.jpeg', 'Finished Nexus Developer dimensional lettering', 1600, 1200)}${img('shaklan-rooftop.jpeg', 'Shaklan rooftop letters installed on a building', 1600, 1200)}</figure></div>
</div></section>` },

 { id: 'cx-projects', name: 'Selected projects', html: `<section class="cx-section cx-h2 cx-projects cx-dark" id="cx-projects"><div class="container cx-g2"><div class="cx-row">
<div class="cx-head-row">${head('Selected projects', 'Work our clients open their doors with.', 'Retail, logistics, real estate and jewellery projects completed across the UAE.')}<a href="/projects" class="cx-link">See all projects ${arrow}</a></div>
<div class="cx-cases">
<article class="cx-case"><figure class="cx-photo">${img('emirates-city-mall.jpeg', 'Mango Market and Emirates City Mall rooftop letters', 1600, 725)}</figure><p class="cx-tag">Retail</p><h3>Emirates City Mall and Mango Market</h3><p>Rooftop and facade letters in Arabic and English</p></article>
<article class="cx-case"><figure class="cx-photo">${img('aramex-building-signage.jpeg', 'Aramex Healthcare Logistics Center building lettering', 1600, 1003)}</figure><p class="cx-tag">Logistics</p><h3>Aramex Healthcare Logistics Center</h3><p>Building lettering in Arabic and English, Dubai World Central</p></article>
<article class="cx-case"><figure class="cx-photo">${img('wellington-illuminated-lettering.jpeg', 'Illuminated Wellington Developer logo and lettering')}</figure><p class="cx-tag">Real estate</p><h3>Wellington Developer</h3><p>Illuminated logo and lettering for the reception</p></article>
</div></div><div class="cx-row"><div class="cx-cases">
<article class="cx-case"><figure class="cx-photo">${img('al-madina-building-signage.jpeg', 'Al Madina Hypermarket building signage')}</figure><p class="cx-tag">Retail</p><h3>Al Madina Hypermarket</h3><p>Facade logo and letters in Arabic and English</p></article>
<article class="cx-case"><figure class="cx-photo">${img('etihad-digital-signage.jpeg', 'Etihad Optical illuminated storefront letters in a mall')}</figure><p class="cx-tag">Retail</p><h3>Etihad Optical</h3><p>Illuminated storefront letters and digital display in a mall unit</p></article>
<article class="cx-case"><figure class="cx-photo">${img('alhind-dimensional-signage.jpeg', 'Alhind Gold and Diamonds illuminated dimensional letters')}</figure><p class="cx-tag">Jewellery</p><h3>Alhind Gold and Diamonds</h3><p>Illuminated dimensional letters</p></article>
</div>
<div class="cx-quotes-row"><p class="cx-eyebrow">Client reviews</p>
<div class="cx-quotes">
<blockquote class="cx-quote"><p>The team carefully understood our vision and transformed it into stunning, high-quality signage that exceeded our expectations. Truly one of the most professional and reliable advertising and signage companies in Dubai!</p><p class="cx-cite">Adnan Cholakkal</p></blockquote>
<blockquote class="cx-quote"><p>Excellent service, good quality signage, and on-time delivery. Very satisfied!</p><p class="cx-cite">Anoop CV</p></blockquote>
<blockquote class="cx-quote"><p>Recommended coz, they have done a great job, high quality good finish project completed on time.</p><p class="cx-cite">Shamil P M</p></blockquote>
</div>
</div>
</div></div></section>` },

 { id: 'cx-sectors', name: 'Who we work with', html: `<section class="cx-section cx-sectors" id="cx-sectors"><div class="container">
${head('Who we work with', 'Built for the people who deliver buildings.')}
<div class="cx-split"><ul class="cx-list">
<li><h3>Developers and real estate</h3><p>Sales centres, residential towers and community wayfinding.</p></li>
<li><h3>Consultants and main contractors</h3><p>Complete signage and wayfinding packages delivered to programme.</p></li>
<li><h3>Retail and malls</h3><p>Storefronts, rooftop letters, in-store branding and LED screens.</p></li>
<li><h3>Corporate offices</h3><p>Reception signs, meeting room signs, directories and wall graphics.</p></li>
<li><h3>Hotels and healthcare</h3><p>Lobby branding, directional signs and room identification.</p></li>
<li><h3>Industrial and logistics</h3><p>Building letters, site signage and fleet branding.</p></li>
</ul><figure class="cx-photo cx-photo--tall">${img('acacia-entrance-signage.jpeg', 'Acacia Garden Center entrance signage', 1600, 1200)}</figure></div>
</div></section>` },

 { id: 'cx-faq', name: 'Frequently asked questions', html: `<section class="cx-section cx-faq signage-faq" id="signage-faq"><div class="container">
<div class="cx-split"><div class="cx-split-text">
${head('Questions', 'Frequently asked questions.', 'Have a project coming up? Send your drawings or site details and our team will reply with a scope and quotation.')}
<a href="/contact-us" class="primary-btn">Request a quote ${arrow}</a>
</div><div class="cx-faq-list">
<details class="signage-faq-item"><summary>What signage services does Cameo Advertising provide?</summary><p>Wayfinding, outdoor and indoor signage, 3D lettering, LED signboards and screens, graphics, exhibition and display stands, interactive kiosks and vehicle branding, from design and fabrication to installation.</p></details>
<details class="signage-faq-item"><summary>Do you work with consultants and main contractors?</summary><p>Yes. We can work from your design or tender drawings, coordinate with the site team and deliver the complete signage and wayfinding package through to handover.</p></details>
<details class="signage-faq-item"><summary>How long does a signage project take?</summary><p>It depends on the design, materials, quantities and installation conditions. Share your requirements and we will confirm a schedule for your project.</p></details>
<details class="signage-faq-item"><summary>Which materials do you use?</summary><p>Acrylic, aluminium, stainless steel, LED modules, vinyl graphics and digital print. We recommend materials by location, finish and intended use.</p></details>
<details class="signage-faq-item"><summary>How is signage priced?</summary><p>By dimensions, materials, lighting, design complexity and installation conditions. Send your design or site details for a quotation.</p></details>
<details class="signage-faq-item"><summary>Which areas do you cover?</summary><p>We work across the UAE from our offices in Dubai, Abu Dhabi and Sharjah. Share your site location and we will confirm installation arrangements.</p></details>
</div></div>
</div></section>` },
];

// Locations: keep the Leaflet map markup (runtime.js) and rewrite the words.
const loc$ = load(live.sections.find(s => s.id === 'index-skin2-16').html, null, false);
loc$('.wow').removeClass('wow fadeInUp');
loc$('.section-header').replaceWith(head('Offices', 'Dubai, Abu Dhabi and Sharjah.', 'Head office in Al Qusais, Dubai, with offices supporting projects in Abu Dhabi and the Northern Emirates.'));
loc$('.cameo-location-feature h3').text('Head office, Dubai');
loc$('.cameo-location-feature-copy p').html('Al Qusais Industrial Area, Dubai');
loc$('[data-location="dubai"] small').text('Head office');
loc$('[data-location="abudhabi"] small').text('Office');
loc$('[data-location="sharjah"] small').text('Office');
loc$('.cameo-map-caption, .cameo-map-stats').remove();
loc$('.cameo-locations-copy').append(`<a href="/contact-us" class="primary-btn cx-loc-cta">Request a quote ${arrow}</a>`);
loc$('section').addClass('cx-section cx-locations').attr('id', 'cx-locations');
sections.push({ id: 'index-skin2-16', name: 'Offices', html: loc$.html() });

// Footer: correct terminology, link the real service pages, drop the missing blog page.
const foot$ = load(live.footer, null, false);
const serviceLinks = [['Wayfinding Signage', '/service-wayfinding-signage'], ['Outdoor Signage', '/service-outdoor-signage'], ['Indoor Signage', '/service-indoor-signage'], ['Graphics', '/service-graphics'], ['LED Screens', '/service-led-screen'], ['Vehicle Branding', '/service-vehicle-branding']];
const firstService = foot$('a[href*="cameoadvt.com/service/"]').first().closest('ul');
if (firstService.length) {
 const li = firstService.children('li').first().clone();
 firstService.empty();
 for (const [label, href] of serviceLinks) { const item = li.clone(); item.find('a').attr('href', href).text(label); firstService.append(item); }
}
foot$('a[href="/blog-grid"]').closest('li').remove();
foot$('*').contents().each((_, n) => { if (n.type === 'text') n.data = n.data.replace(/Signages/g, 'Signage'); });

const page = cleanPage({
 ...live,
 title: 'Signage and Wayfinding Contractor in Dubai and the UAE | Cameo Advertising',
 description: 'Cameo Advertising designs, fabricates and installs commercial signage and wayfinding for developers, consultants, main contractors and brands across the UAE. 500+ projects since 2022.',
 styles: [...live.styles.filter(s => !s.includes('Montserrat') && !s.includes('wow/css')), 'https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300..700&display=swap', '/assets/css/cameo-home-v2.css'],
 htmlClass: `${live.htmlClass} cameo-home-v2`,
 footer: foot$.html(),
 sections: sections.map(s => ({ visible: true, ...s })),
});
await writeFile(output, JSON.stringify(page, null, 1));
console.log(`Wrote ${output}: ${page.sections.length} sections.`);
