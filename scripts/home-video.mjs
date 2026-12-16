// Home: Cameo's project film of Grand Mall, Al Quoz (Dec 2026) in the About card ("Signage Advertising Company
// in Dubai"), filling the photo frame in place of the photo. A muted loop with sound and pause buttons.
// Also makes the projects slider's Play Video button play the film in a lightbox, and puts the "New Waves Of
// Advertising" band back to its original YouTube background, where an earlier version of this script had placed
// the film.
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

// 3. "Signage Projects Completed Across UAE": the Play Video button opened an unrelated YouTube video; it now
// plays the Grand Mall film in the lightbox, with sound and the browser's own controls. The film sits in a
// hidden block that GLightbox shows inline (no YouTube player, no player script from another site).
const projects = section('index-skin2-8');
$ = load(projects.html, null, false);
const play = $('.video-btn a').first();
if (!play.length) throw new Error('Play Video button (.video-btn a) not found');
play.attr({ href: '#cameo-film', class: 'video-popup', 'data-gallery': 'cameo-film', 'data-width': '960px', 'data-height': 'auto', 'aria-label': 'Play project film: Grand Mall, Al Quoz' });
$('#cameo-film').parent('.cameo-film-store').remove();
$('.video-btn').append(`
                <div class="cameo-film-store"><div id="cameo-film" class="cameo-film-pop"><video src="/assets/video/grand-mall-al-quoz.mp4" poster="/assets/img/cameo/video/grand-mall-al-quoz-poster.jpg" controls playsinline preload="none" data-autoplay aria-label="Project film: signage and LED screens at Grand Mall, Al Quoz, Dubai"></video></div></div>
            `);
projects.html = $.html();

await writeFile(output, JSON.stringify(cleanPage(page), null, 1));
console.log(`Wrote ${output}`);
