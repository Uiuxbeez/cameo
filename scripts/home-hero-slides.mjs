// Home hero slides (client, 17 Dec 2026): four new banner photos, each with the dark fade behind the headline
// already in the image. In slide order (client, 18 Dec 2026: the pylon first, Al Madina last): the Jotun pylon,
// Grand Hyper, Aramex, Al Madina Hypermarket at night.
// Photos: assets/img/cameo/hero/. Slide timing: web/src/runtime.js (.cameo-hero-slider).
// Usage: node scripts/home-hero-slides.mjs <home.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const dir = '/assets/img/cameo/hero/';
const slides = [
  ['jotun-pylon-installation.jpg', 'Installing the illuminated Jotun pylon sign at dusk'],
  ['grand-hyper.jpg', 'Grand Hyper illuminated logo on a building facade'],
  ['aramex-building.jpg', 'Aramex lettering on an office building'],
  ['al-madina-hypermarket-night.jpg', 'Al Madina Hypermarket illuminated signage at night'],
];

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node scripts/home-hero-slides.mjs <home.json> <out.json>');
const page = JSON.parse(await readFile(input, 'utf8'));
const section = page.sections.find(s => s.id === 'index-skin2-0');
if (!section) throw new Error('Section index-skin2-0 not found');
const $ = load(section.html, null, false);
const panes = $('.cameo-hero-slider > .tab-content > .tab-pane');
if (panes.length !== slides.length) throw new Error(`Expected ${slides.length} hero slides, found ${panes.length}`);
panes.each((i, pane) => {
  const img = $(pane).find('img').first();
  if (!img.length) throw new Error(`Hero slide ${i + 1} has no photo`);
  img.attr({ src: dir + slides[i][0], alt: slides[i][1] });
});
section.html = $.html();

await writeFile(output, JSON.stringify(cleanPage(page), null, 1));
console.log(`Wrote ${output}`);
