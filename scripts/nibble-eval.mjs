/* Measures Nibble. No model and no key are needed for the first form.

     npm run nibble:test             finding, going, tokens, speed
     npm run nibble:live -- <url>    also asks a running copy of the site and
                                     checks what it answers and how fast    */
import { CASES, CHAT, NOT_CHAT } from './nibble-cases.mjs';
import * as C from '../lib/nibble-context.js';
import { SYSTEM_PROMPT } from '../lib/nibble-prompt.js';

const LIMITS = { talk: 1, finding: 0.95, going: 1, medianTokens: 2850, maxTokens: 4200, firstWord: 1500, facts: 0.9 };
const [mode, url] = process.argv.slice(2), verbose = process.argv.includes('-v');
const pct = (a) => (a.length ? a.filter(Boolean).length / a.length : 1), show = (n) => `${(n * 100).toFixed(0)}%`;
const mid = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))];
const talk = (c) => [...(c.prior || []).map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content })), { role: 'user', content: c.q }];
const page = (c) => ({ current_page: 'home', homepage_order: C.PROJECT_IDS, ...c.ctx });

const found = [], went = [], tokens = [], speed = [], wrong = [];
for (const c of CASES) {
  const t = performance.now(), to = C.direct(c.q, page(c)), r = C.routeContext({ messages: talk(c), pageContext: page(c) }), text = C.buildContextMessage(r);
  speed.push(performance.now() - t);
  const goOk = 'go' in c ? to === c.go : to === null;
  went.push(goOk);
  if (!goOk) wrong.push(`going   ${c.held ? '(held) ' : c.fresh ? '(fresh)' : '       '} "${c.q}" went to ${to}, wanted ${c.go ?? 'the model'}`);
  if ('go' in c) continue;
  tokens.push(C.estimateTokens(SYSTEM_PROMPT + C.INDEX + text + talk(c).map((m) => m.content).join('')));
  const have = new Set([...r.projects, ...[...r.passages, ...r.brief].map((x) => `${x.p}#${x.s}`), ...r.pieces.flatMap((id) => ['archive', `archive#${id}`]), r.kind === 'archive' && 'archive', r.kind === 'person' && 'person']);
  const ok = c.none ? !r.passages.length && !r.pieces.length : c.both ? c.both.every((x) => have.has(x)) : [].concat(c.want).some((x) => have.has(x));
  found.push({ ok, held: c.held, fresh: c.fresh });
  if (!ok) wrong.push(`finding ${c.held ? '(held) ' : c.fresh ? '(fresh)' : '       '} "${c.q}" ${r.reason}: ${[...have].filter((x) => x && x !== true).join(' ') || 'nothing'}; wanted ${[].concat(c.want || c.both || 'nothing').join(' | ')}`);
}

/* Straight after an answer about Snapchat, and after a question of Nibble's own. */
const after = (q, last = 'He was a design intern at Snap, where he worked on Resources.') => [{ role: 'user', content: 'where has he worked' }, { role: 'assistant', content: last }, { role: 'user', content: q }];
const chatted = [
  ...CHAT.map((q) => [q, Boolean(C.smallTalk(after(q))) && Boolean(C.smallTalk([{ role: 'user', content: q }]))]),
  ...NOT_CHAT.map((q) => [`${q} (a question)`, !C.smallTalk(after(q))]),
  ['ok, to a question', !C.smallTalk(after('ok', 'Want me to open Pantri?'))],
  ['no button after something loose', !C.linksFor(C.routeContext({ messages: after('hmm'), pageContext: page({}) }), 'What would you like to know?').length],
  ['what else, after a project: another project', (() => { const r = C.routeContext({ messages: [{ role: 'user', content: 'what should I look at first' }, { role: 'assistant', content: 'Resources on Snapchat.' }, { role: 'user', content: 'cool, what else?' }], pageContext: page({}) }); return r.broad && !C.buildContextMessage(r).includes('Snapchat'); })()],
  ...['cool, what else?', 'anything else?', 'what did he do before that', '¿algo más?'].map((q) => [`${q} (after his jobs)`, C.buildContextMessage(C.routeContext({ messages: after(q), pageContext: page({}) })).includes('Plataforma')]),
  ['what was the result, about the one being discussed', C.routeContext({ messages: [{ role: 'user', content: 'which shows teamwork' }, { role: 'assistant', content: 'Resources on Snapchat.' }, { role: 'user', content: 'what was the result' }], pageContext: page({}) }).projects.join() === 'resources'],
  ...['best project?', 'which shows teamwork', 'cual es el mejor', 'why', 'how did it go'].map((q) => [`${q} (stays put)`, !C.mayGo(q)]),
  ...['show me that', 'can i see it', 'yes please', 'abre pantri', 'llévame ahí'].map((q) => [`${q} (may move)`, C.mayGo(q)]),
  ['dashes and asterisks', (() => { const t = C.tidier(); return ['It is **Pan', 'tri*', '* ', '\u2014', ' a grocery', '\u2011app, 93\u202f%', ' '].map((x) => t(x)).join('') + t('', true) === 'It is Pantri, a grocery-app, 93% '; })()],
  ...CASES.filter((c) => !('go' in c)).map((c) => [`${c.q} (without the model)`, C.plainAnswer(C.routeContext({ messages: talk(c), pageContext: page(c) })).length > 120]),
  ['why, still about it', C.routeContext({ messages: after('why?'), pageContext: page({}) }).projects[0] === 'resources'],
];
for (const [q, ok] of chatted) if (!ok) wrong.push(`talk             "${q}"`);
const res = { talk: pct(chatted.map(([, ok]) => ok)), finding: pct(found.map((f) => f.ok)), going: pct(went), medianTokens: mid(tokens), maxTokens: Math.max(...tokens) };
console.log(`finding the right part   ${show(res.finding)} of ${found.length}  (held back ${show(pct(found.filter((f) => f.held).map((f) => f.ok)))} of ${found.filter((f) => f.held).length})`);
console.log(`  second batch only      ${show(pct(found.filter((f) => f.fresh).map((f) => f.ok)))} of ${found.filter((f) => f.fresh).length}`);
console.log(`going where asked        ${show(res.going)} of ${went.length}`);
console.log(`small talk is small talk ${show(res.talk)} of ${chatted.length}`);
console.log(`tokens in per question   ${res.medianTokens} median, ${res.maxTokens} most (about)`);
console.log(`time to find             ${mid(speed).toFixed(2)} ms median, ${Math.max(...speed).toFixed(1)} ms most`);
if (wrong.length) console.log('\n' + wrong.join('\n'));

if (mode === 'live') {
  if (!url) { console.error('Give it an address: npm run nibble:live -- https://…'); process.exit(1); }
  const asks = CASES.filter((c) => c.say || c.never || c.go), rows = [];
  const one = async (c) => {
    const t = performance.now(); let text = '', first = null, to = null, buf = '';
    const res = await fetch(new URL('/api/chat', url), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: talk(c), pageContext: page(c) }) });
    const dec = new TextDecoder();
    for await (const chunk of res.body) {
      buf += dec.decode(chunk, { stream: true }); const parts = buf.split('\n'); buf = parts.pop();
      for (const l of parts) if (l.startsWith('data:')) { const e = JSON.parse(l.slice(5)); if (e.t === 'delta') { first ??= performance.now() - t; text += e.v; } if (e.t === 'tool') to = e.args.target || e.args.project_id; }
    }
    const low = text.toLowerCase();
    rows.push({ q: c.q, status: res.status, first, total: performance.now() - t, text, to,
      ok: res.status === 200 && (!c.say || c.say.some((s) => low.includes(s.toLowerCase()))) && !(c.never || []).some((s) => text.includes(s)) && (!c.go || to === c.go) });
  };
  for (let i = 0; i < asks.length; i += 4) await Promise.all(asks.slice(i, i + 4).map(one));
  const model = rows.filter((r) => r.first != null && !CASES.find((c) => c.q === r.q).go);
  Object.assign(res, { facts: pct(rows.map((r) => r.ok)), firstWord: mid(model.map((r) => r.first)) });
  console.log(`\nright facts, right place ${show(res.facts)} of ${rows.length}`);
  console.log(`first word               ${mid(model.map((r) => r.first)).toFixed(0)} ms median, ${mid(model.map((r) => r.first), 0.95).toFixed(0)} ms at the 95th; whole answer ${mid(model.map((r) => r.total)).toFixed(0)} ms`);
  for (const r of rows) if (!r.ok || verbose) console.log(`\n${r.ok ? 'ok ' : 'NO '} ${r.status} "${r.q}"${r.to ? ` -> ${r.to}` : ''}\n   ${r.text.replace(/\n+/g, ' ')}`);
}
const failed = Object.entries(LIMITS).filter(([k, v]) => k in res && (/Tokens|Word/.test(k) ? res[k] > v : res[k] < v));
if (failed.length) { console.log(`\nBelow the bar: ${failed.map(([k, v]) => `${k} (${v})`).join(', ')}`); process.exit(1); }
