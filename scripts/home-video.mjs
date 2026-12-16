// Home "New Waves Of Advertising" band (Dec 2026): Cameo's own project film of Grand Mall, Al Quoz
// replaces the YouTube background clip, which the site's CSP (no frame-src) blocked anyway.
// Same section, same heading and text; adds "Watch the project" and pause buttons.
// Video: assets/video/grand-mall-al-quoz.mp4 (16 s, 1280x720, with sound). Poster: its first frame.
// Styles: assets/scss/cameo/_home-video.scss. Behaviour: web/src/runtime.js ([data-bg-video]).
// Usage: node scripts/home-video.mjs <home.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node scripts/home-video.mjs <home.json> <out.json>');
const page = JSON.parse(await readFile(input, 'utf8'));
const s = page.sections.find(x => x.id === 'index-skin2-14');
if (!s) throw new Error('Section index-skin2-14 (New Waves Of Advertising) not found');

const $ = load(s.html, null, false);
const band = $('section.advertising-video');
if (!band.length) throw new Error('advertising-video section not found');

band.find('.video-background').replaceWith(`<div class="video-background">
                <video src="/assets/video/grand-mall-al-quoz.mp4" poster="/assets/img/cameo/video/grand-mall-al-quoz-poster.jpg" muted loop playsinline preload="none" data-bg-video aria-label="Project film: signage and LED screens at Grand Mall, Al Quoz, Dubai"></video>
            </div>
            <button type="button" class="adv-video-close" data-video-close aria-label="Close the film"><i class="ti ti-x" aria-hidden="true"></i></button>`);

const container = band.children('.container');
container.find('.adv-video-actions, .adv-video-place').remove();
container.append(`
                <div class="adv-video-actions">
                    <button type="button" class="primary-btn d-inline-flex align-items-center gap-2" data-video-watch>Watch the project <i class="ti ti-player-play" aria-hidden="true"></i></button>
                    <button type="button" class="adv-video-toggle" data-video-toggle aria-pressed="false" aria-label="Pause background video"><i class="ti ti-player-pause" aria-hidden="true"></i></button>
                </div>
                <p class="adv-video-place">Filmed at Grand Mall, Al Quoz, Dubai</p>
            `);

s.html = $.html();
await writeFile(output, JSON.stringify(cleanPage(page), null, 1));
console.log(`Wrote ${output}`);
