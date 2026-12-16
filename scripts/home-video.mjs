// Home: Cameo's project film of Grand Mall, Al Quoz (Dec 2026) in the About card ("Signage Advertising Company
// in Dubai"), filling the photo frame in place of the photo. A muted loop with sound and pause buttons.
// Also puts the "New Waves Of Advertising" band back to its original YouTube background, where an earlier
// version of this script had placed the film.
// Video: assets/video/grand-mall-al-quoz.mp4 (16 s, 1280x720, with sound). Poster: its first frame.
// Styles: assets/scss/cameo/_home-video.scss. Behaviour: web/src/runtime.js ([data-bg-video]).
// Usage: node scripts/home-video.mjs <home.json> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { cleanPage } from '../server/validation.js';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node scripts/home-video.mjs <home.json> <out.json>');
const page = JSON.parse(await readFile(input, 'utf8'));
const section = id => { const s = page.sections.find(x => x.id === id); if (!s) throw new Error(`Section ${id} not found`); return s; };

// 1. About card: the film in the photo frame
const about = section('index-skin2-3');
let $ = load(about.html, null, false);
const frame = $('.package-image').first();
if (!frame.length) throw new Error('About card photo frame (.package-image) not found');
frame.html(`
                                <div class="about-video" data-video-scope>
                                    <video src="/assets/video/grand-mall-al-quoz.mp4" poster="/assets/img/cameo/video/grand-mall-al-quoz-poster.jpg" muted loop playsinline preload="none" data-bg-video aria-label="Project film: signage and LED screens at Grand Mall, Al Quoz, Dubai"></video>
                                    <span class="about-video-tag">Grand Mall, Al Quoz</span>
                                    <div class="about-video-controls">
                                        <button type="button" class="about-video-btn" data-video-sound aria-pressed="false" aria-label="Turn sound on"><i class="ti ti-volume-off" aria-hidden="true"></i></button>
                                        <button type="button" class="about-video-btn" data-video-toggle aria-pressed="false" aria-label="Pause video"><i class="ti ti-player-pause" aria-hidden="true"></i></button>
                                    </div>
                                </div>
                            `);
about.html = $.html();

// 2. "New Waves Of Advertising": back to the original YouTube background and text only
const band = section('index-skin2-14');
$ = load(band.html, null, false);
$('.adv-video-close, .adv-video-actions, .adv-video-place').remove();
$('.video-background').replaceWith(`<div class="video-background" aria-hidden="true">
                <iframe src="https://www.youtube.com/embed/v0rr-M0WfpM?autoplay=1&amp;mute=1&amp;controls=0&amp;start=18&amp;end=37&amp;loop=1&amp;playlist=v0rr-M0WfpM&amp;playsinline=1&amp;disablekb=1&amp;rel=0" title="Dubai advertising background video" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1"></iframe>
            </div>`);
band.html = $.html().replace(/\n\s*\n(\s*<\/div>\s*<\/section>)/, '\n$1');

await writeFile(output, JSON.stringify(cleanPage(page), null, 1));
console.log(`Wrote ${output}`);
