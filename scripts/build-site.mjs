/* ═══════════════════════════════════════════════════════════════════════════
   BUILD THE SITE

   Writes dist/, which is what Vercel serves (vercel.json). The source stays
   readable and commented; what ships has no comments and no spare whitespace,
   and nothing that isn't part of the site.

     npm run build      then open dist/ with any static server

   Only the files listed here ship. A new page, or a new folder of files the
   pages load, has to be added below. A page that asks for something that
   isn't in dist fails the build rather than going live broken.
═══════════════════════════════════════════════════════════════════════════ */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';
import { minify as minifyHtml } from 'html-minifier-terser';
import { parse } from 'acorn';
import { full } from 'acorn-walk';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const PAGES = ['index.html', 'archive.html', 'glitter-viewer/index.html', 'glitter-viewer/clean.html'];
const MINIFY = ['js', 'css'];
const COPY = ['images', 'videos', 'favicon.svg', 'glitter-viewer/model.glb', 'resume/Rafael-Sanchez-Resume.pdf'];
const LEAVE_OUT = /(^|\/)(\.DS_Store|Icon\r?|.*\.sh)$/;

const at = (f) => path.join(root, f);
const files = (dir) => fs.readdirSync(at(dir), { withFileTypes: true }).flatMap((d) => {
  const f = `${dir}/${d.name}`;
  return d.isDirectory() ? files(f) : LEAVE_OUT.test(f) ? [] : [f];
});
const write = (f, text) => {
  fs.mkdirSync(path.dirname(path.join(dist, f)), { recursive: true });
  fs.writeFileSync(path.join(dist, f), text);
};

/* Shaders are strings, so a minifier passes their comments straight through.
   This takes them out, along with the indentation. Line breaks stay: a line
   that starts with # needs its own. */
const SHADER = /\bgl_(Position|FragColor|FragCoord)\b|\bprecision (low|medium|high)p\b|\buniform \w+ |\b(vec[234]|float) \w+\s*\(|#define /;
function bareShaders(code, sourceType) {
  const edits = [];
  full(parse(code, { ecmaVersion: 'latest', sourceType }), (n) => {
    if (n.type !== 'TemplateElement' || !SHADER.test(n.value.raw)) return;
    const bare = n.value.raw
      .replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '')
      .replace(/[ \t]+/g, ' ').replace(/ ?\n[ \n]*/g, '\n');
    edits.push([n.start, n.end, bare]);
  });
  for (const [from, to, bare] of edits.sort((a, b) => b[0] - a[0])) code = code.slice(0, from) + bare + code.slice(to);
  return code;
}

async function js(code, module = false) {
  const out = (await transform(code, { loader: 'js', minify: true, legalComments: 'none', charset: 'utf8', target: 'es2020' })).code;
  return bareShaders(out, module ? 'module' : 'script').trim();
}
const css = async (code) => (await transform(code, { loader: 'css', minify: true, legalComments: 'none', charset: 'utf8' })).code.trim();

/* conservativeCollapse leaves one space where there was any, so no two words or
   inline boxes ever close up. */
const html = (code) => minifyHtml(code, {
  collapseWhitespace: true, conservativeCollapse: true, removeComments: true,
  minifyCSS: (text, type) => (type ? text : css(text)),
  minifyJS: (text, inline) => (inline ? text : js(text, /^\s*import\s/m.test(text))),
});

fs.rmSync(dist, { recursive: true, force: true });
const isModule = (code) => /^export\s/m.test(code);
let before = 0, after = 0;
const small = async (f, minify) => {
  const source = fs.readFileSync(at(f), 'utf8');
  const out = await minify(source);
  before += source.length; after += out.length;
  write(f, out + '\n');
};
await Promise.all([
  ...PAGES.map((f) => small(f, html)),
  ...MINIFY.flatMap(files).map((f) => small(f, f.endsWith('.css') ? css : (code) => js(code, isModule(code)))),
]);
for (const f of COPY) fs.cpSync(at(f), path.join(dist, f), { recursive: true, filter: (from) => !LEAVE_OUT.test(from) });
fs.copyFileSync(at('THIRD-PARTY.txt'), path.join(dist, 'licenses.txt'));

/* ── Is everything there? ── */
const problems = [];
const text = fs.readdirSync(dist, { recursive: true }).filter((f) => /\.(html|js|css)$/.test(f));
for (const f of text) {
  const code = fs.readFileSync(path.join(dist, f), 'utf8');
  if (/<!--/.test(code)) problems.push(`${f} still has an HTML comment`);
  for (const [, ref] of code.matchAll(/["'(`]\.?\/?((?:images|videos|js|css|resume|glitter-viewer)\/[\w./-]+\.\w+)/g)) {
    if (!fs.existsSync(path.join(dist, ref))) problems.push(`${f} asks for ${ref}, which isn't there`);
  }
}
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}
const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(`dist/ is ready: ${kb(before)} of source, ${kb(after)} shipped.`);
