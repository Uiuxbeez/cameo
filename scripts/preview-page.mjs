// Renders a page JSON into dist/index.html like functions/_middleware.js does (for local visual checks).
// Usage: npm run build && node scripts/preview-page.mjs <page.json>
import { readFile, writeFile, copyFile, access } from 'node:fs/promises';
import { seoHead, initialBody, safeJson, escapeHtml } from '../shared/seo.js';
const content = JSON.parse(await readFile(process.argv[2], 'utf8'));
try { await access('dist/shell.html'); } catch { await copyFile('dist/index.html', 'dist/shell.html'); }
let html = await readFile('dist/shell.html', 'utf8');
const origin = 'http://127.0.0.1';
const head = seoHead(content, origin, { preview: true }) + content.styles.map(h => `<link data-cms-style rel="stylesheet" href="${escapeHtml(h)}">`).join('') + '<style>.wow{visibility:visible!important}[data-service-hidden="true"]{display:none!important}</style>';
html = html.replace(/<title>.*?<\/title>/, '').replace('<html lang="en">', `<html lang="en" class="${escapeHtml(content.htmlClass)}">`).replace('</head>', head + '</head>')
 .replace('<div id="root"></div>', `<div id="root">${initialBody(content)}</div>`).replace('</body>', `<script id="cameo-initial-page" type="application/json">${safeJson({ content, origin, previewHost: true })}</script></body>`);
await writeFile('dist/index.html', html);
console.log('Preview written to dist/index.html');
