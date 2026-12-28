/* ═══════════════════════════════════════════════════════════════════════════
   NIBBLE-LM · READ THE SITE

   Writes lib/nibble-knowledge.js out of the pages themselves, so Nibble knows
   what a visitor can see and nothing it knows is typed twice:

     js/home/projects.js      the case studies
     index.html               the order of their cards, and the About section
     js/exploration-data.js   the Design Archive
     resume/resume-source.html  education, experience, languages

   Run it after editing any of those:   npm run nibble
   Is it up to date?                    npm run nibble:check

   A card commented out of the grid is not on the site, so its case study is
   left out. Text still in [square brackets] is a note to self and is left out
   too. Phone and email never go in: the contact section has them.
═══════════════════════════════════════════════════════════════════════════ */

import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECT_NOTES, ARCHIVE_NOTES } from '../lib/nibble-notes.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const OUT = 'lib/nibble-knowledge.js';
const warnings = [];

/* js/nibble.js has the same function: it is how the two agree on a name. */
export const slug = (s) => String(s).toLowerCase().replace(/&amp;/g, ' ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const plain = (s) => String(s)
  .replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&copy;/g, '©').replace(/&#?\w+;/g, ' ')
  .split(/\n\s*\n/).filter((p) => !/^\s*\[/.test(p)).join('\n')
  .replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/ ([.,;:])/g, '$1').trim();
const blank = (s) => { const t = String(s ?? '').trim(); return !t || t === '—' || t.startsWith('[') || t.includes('PLACEHOLDER'); };
const words = (s) => (typeof s === 'number' ? String(s) : typeof s === 'string' && !blank(s) ? plain(s) : '');

/* ── index.html ─────────────────────────────────────────────────────────── */
const html = read('index.html');

/* The object literal, found by its braces and evaluated on its own. */
function literal(src, opener) {
  const from = src.indexOf('{', src.indexOf(opener));
  let depth = 0, quote = null, i = from;
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '/' && src[i + 1] === '/') i = src.indexOf('\n', i);
    else if (c === '/' && src[i + 1] === '*') i = src.indexOf('*/', i) + 1;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) break;
  }
  return vm.runInNewContext('(' + src.slice(from, i + 1) + ')', {});
}
const PROJECTS = literal(read('js/home/projects.js'), 'const PROJECTS = {');
const live = html.replace(/<!--[\s\S]*?-->/g, '');
/* The one-line description each card has. */
const cardLine = (id) => { const at = live.indexOf(`data-project="${id}"`); return words(/class="card-desc">([\s\S]*?)<\/div>/.exec(live.slice(at, at + 2500))?.[1]); };
const order = [...live.matchAll(/class="pcard[^>]*data-project="(\w+)"/g)].map((m) => m[1]).filter((id) => PROJECTS[id]);
if (order.length < 3) throw new Error('Could not find the project cards in index.html');

/* Everything in a section that is words, one passage for its own text and one
   for each thing in it that has a title. Media, colours and layout are not. */
const SKIP = new Set(['n', 't', 'tocLabel', 'img', 'alt', 'vid', 'vimeo', 'poster', 'aspect', 'imgs', 'midImg', 'midAlt', 'midVid', 'midPoster', 'midStill', 'still', 'midAspect', 'imgPosition', 'imgCredit', 'credit', 'code', 'icon', 'color', 'src', 'href', 'url', 'hint', 'unit', 'max', 'items', 'decisions', 'prompts']);
function gather(v, key = '') {
  if (v == null || typeof v === 'boolean' || SKIP.has(key)) return [];
  if (Array.isArray(v)) return v.flatMap((x) => gather(x));
  if (typeof v !== 'object') return [words(v)].filter(Boolean);
  if ('v' in v && 'label' in v) return blank(v.v) || blank(v.label) ? [] : [`${words(v.v).replace(/^0(?=\d)/, '')}${v.unit || ''} ${words(v.label)}.`];
  return Object.entries(v).flatMap(([k, x]) => (k === 'data' && v.unit === '%' ? gather(x.map((d) => ({ ...d, unit: '%' }))) : gather(x, k)));
}
const titleOf = (it) => words(it.title || it.q || it.k || it.label || '');

function readProject(id) {
  const d = PROJECTS[id], passages = [];
  let key = null, label = null;
  (d.sections || []).forEach((s, i) => {
    /* tocLabel: false belongs to the section before it, as in the contents list. */
    if (s.tocLabel !== false || !key) {
      label = s.tocLabel || (s.t ? s.t.trim().split(/\s+/).slice(0, 4).join(' ') : s.reflection ? 'Reflection' : `Section ${i + 1}`);
      key = slug(label);
      if (label === label.toUpperCase()) label = label[0] + label.slice(1).toLowerCase();
    }
    const base = { p: id, s: key, label };
    const own = gather(Object.fromEntries(Object.entries(s))).join('\n');
    if (own) passages.push({ ...base, text: own });
    for (const it of [...(s.items || []), ...(s.decisions || []), ...(s.prompts || [])]) {
      if (typeof it !== 'object') continue;
      const text = Object.entries(it).filter(([k]) => !['title', 'q', 'k', 'label'].includes(k)).flatMap(([k, x]) => gather(x, k === 'v' ? '' : k)).join('\n');
      const title = titleOf(it);
      if (title && text) passages.push({ ...base, item: title, text });
      else if (title || text) passages.at(-1) && passages.at(-1).s === key && (passages.at(-1).text += '\n' + (title || text));
    }
  });
  const note = PROJECT_NOTES[id];
  if (!note) warnings.push(`${id} has a card but no entry in lib/nibble-notes.js`);
  const missing = JSON.stringify(d).split('PLACEHOLDER').length - 1;
  if (missing) warnings.push(`${id} still has ${missing} unwritten placeholders on the page; Nibble was not given them`);
  const facts = {};
  for (const k of ['tag', 'duration', 'year', 'role', 'team', 'tools', 'context', 'focus', 'status', 'contribution']) if (words(d[k])) facts[k] = words(d[k]);
  return { project: { id, title: words(d.title), name: words(d.title), line: words(d.cover?.subtitle) || cardLine(id), facts, ...note }, passages };
}
const all = order.map(readProject);

/* ── The archive ────────────────────────────────────────────────────────── */
const box = { window: {} };
vm.runInNewContext(read('js/exploration-data.js'), box);
const X = box.window.EXPLORATION, tagName = Object.fromEntries(X.tags.map((t) => [t.id, t.name]));
const unlink = (s) => String(s || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const archive = X.items.map((it) => ({
  id: slug(it.title), title: it.title, kinds: it.tags.map((t) => tagName[t]),
  text: [unlink(it.desc), unlink(it.credit)].filter(Boolean).join(' '),
  ...(ARCHIVE_NOTES[it.title] ? { topics: ARCHIVE_NOTES[it.title] } : {}),
  ...(words(it.alt || it.items?.[0]?.alt || it.media?.[0]?.alt || it.imgs?.[0]?.alt) ? { look: words(it.alt || it.items?.[0]?.alt || it.media?.[0]?.alt || it.imgs?.[0]?.alt) } : {}),
}));

/* ── The person ─────────────────────────────────────────────────────────── */
const about = live.slice(live.indexOf('<section id="about"'), live.indexOf('</section>', live.indexOf('<section id="about"')));
const tags = [...about.matchAll(/class="(stag|stag-label)">([^<]+)</g)];
const lists = {}; let list = null;
for (const [, c, t] of tags) { if (c === 'stag-label') lists[(list = t.trim())] = []; else lists[list].push(t.trim()); }

const cv = read('resume/resume-source.html').replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>|<!--[\s\S]*?-->/g, '')
  .replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&nbsp;/g, ' ').replace(/&\w+;/g, ' ');
const block = (name) => {
  const m = new RegExp(name + '\\s*\\{([\\s\\S]*?)\\n\\s*\\}').exec(cv);
  if (!m) throw new Error(`Could not find ${name} in the resume`);
  return m[1].split('\n').map((l) => l.trim()).filter((l) => l && l !== '+').join('\n').replace(/:\n/g, ': ').replace(/"/g, '');
};
const base = /base:\s*"([^"]+)"/.exec(cv)?.[1] || '';
const person = {
  base, bio: words(/class="about-body[^>]*>([\s\S]*?)<\/p>/.exec(about)?.[1].replace(/<br\s*\/?>/g, '\n')).replace(/\n+/g, '\n'),
  skills: lists.Skills || [], tools: lists.Tools || [],
  education: block('EDUCATION'), experience: block('EXPERIENCE'), abilities: block('SKILLS'),
};

/* Nothing here may carry a way to reach them directly. */
const data = { projects: all.map((a) => a.project), passages: all.flatMap((a) => a.passages), archive, person };
const text = JSON.stringify(data);
if (/[\w.+-]+@[\w-]+\.\w+|\(\d{3}\)\s*\d{3}-\d{4}/.test(text)) throw new Error('A phone number or email ended up in the knowledge. Not written.');
if (/PLACEHOLDER/.test(text)) throw new Error('Placeholder text ended up in the knowledge. Not written.');

const lines = (a) => '[\n' + a.map((x) => '    ' + JSON.stringify(x)).join(',\n') + '\n  ]';
const file = `/* Written by scripts/build-nibble.mjs from the pages. Edit those, or
   lib/nibble-notes.js, then run: npm run nibble */
export const KNOWLEDGE = {
  projects: ${lines(data.projects)},
  passages: ${lines(data.passages)},
  archive: ${lines(data.archive)},
  person: ${JSON.stringify(data.person)}
};
`;

const check = process.argv.includes('--check');
const now = fs.existsSync(path.join(root, OUT)) ? read(OUT) : '';
if (check) {
  if (now !== file) { console.error('Nibble is behind the site. Run: npm run nibble'); process.exit(1); }
  console.log('Nibble is up to date with the site.');
} else {
  fs.writeFileSync(path.join(root, OUT), file);
  console.log(`${order.length} case studies, ${data.passages.length} passages, ${archive.length} archive pieces, ${(file.length / 1024).toFixed(0)} KB${now === file ? ' (no change)' : ''}`);
}
warnings.forEach((w) => console.log('  note: ' + w));
