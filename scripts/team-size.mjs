// Team size (client, 17 Dec 2026): Cameo has 50+ people, so every "30" team count becomes 50, in line with the
// Home stats band (50+ Team Members).
// Usage: node scripts/team-size.mjs <file>...   (page JSON from the CMS, or the static .html / content files)
// Page JSON files are cleaned like every saved page; other files are changed in place as text.
import { readFile, writeFile } from 'node:fs/promises';
import { cleanPage } from '../server/validation.js';

const swaps = [
  ['experienced team of more than 30 employees', 'experienced team of more than 50 employees'],
  [/(<span class=\\?"counter\\?">)30(<\/span>\+<\/p>(?:\\n|\s)*(?:\\t|\s)*<p>Trained Fabricators)/g, '$150$2'],
  ['<strong>30+</strong><span>Experienced team members', '<strong>50+</strong><span>Experienced team members'],
];
const apply = text => swaps.reduce((t, [from, to]) => (typeof from === 'string' ? t.split(from).join(to) : t.replace(from, to)), text);

for (const file of process.argv.slice(2)) {
  const text = await readFile(file, 'utf8');
  let out;
  if (file.endsWith('.json') && !file.endsWith('content/pages.json')) {
    const page = JSON.parse(text);
    for (const s of page.sections) s.html = apply(s.html);
    out = JSON.stringify(cleanPage(page), null, 1);
  } else out = apply(text);
  const left = (out.match(/more than 30 employees|>30\+<\/strong>|counter\\?">30</g) || []).length;
  await writeFile(file, out);
  console.log(`${file}: ${out === text ? 'no change' : 'updated'}${left ? `, ${left} left` : ''}`);
}
