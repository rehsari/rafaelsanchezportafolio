/* ═══════════════════════════════════════════════════════════════════════════
   NIBBLE-LM CHAT ENDPOINT
   Vercel Edge function. In order:

     1. "Open Pantri", and "hi", are answered here, without a model.
     2. Otherwise lib/nibble-context.js finds the few paragraphs the question is
        about, and only those go to the model with it.
     3. The answer streams back, followed by where on the site it came from.
     4. If the model fails, or has said nothing for a while, a second one is
        asked. If that fails too, or the account is out of credit, the site's own words are the answer.

   Stable text goes first so the start of the prompt can be cached, reasoning
   effort is low because this is reading and not puzzling, and providers are
   sorted by speed.

   Set NIBBLE_DEBUG=1 to log timing and tokens. The Server-Timing header says
   how long the steps before the model took. Checks: npm run nibble:test
═══════════════════════════════════════════════════════════════════════════ */

import { SYSTEM_PROMPT } from '../lib/nibble-prompt.js';
import {
  INDEX, PROJECT_IDS, routeContext, buildContextMessage, direct, sayGoing, linksFor, smallTalk, plainAnswer, tidier, mayGo,
  targetsFor, isTarget, labelOf, nameOf, mentions, wantsDetail, estimateTokens,
} from '../lib/nibble-context.js';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export const config = { runtime: 'edge' };

/* ── The cap on use ─────────────────────────────────────────────────────────
   Optional: without its Redis, Nibble still answers. It must never be what a
   visitor waits for. When the Redis behind it was gone, the client's five
   retries added 4.3 seconds to every message before the model was even asked.
   So: one try, a quarter of a second at most, and after a failure it is left
   alone for a minute while a count kept in this instance stands in. */
const LIMIT = 200, HOUR = 3600e3, LIMIT_WAIT = 250;
let ratelimit = null, restUntil = 0;
try {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || process.env.REDIS_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || process.env.REDIS_TOKEN;
  if (url && token) {
    ratelimit = new Ratelimit({
      redis: new Redis({ url, token, retry: false }),
      limiter: Ratelimit.slidingWindow(LIMIT, '1 h'),
      analytics: false,
    });
  }
} catch (e) {
  console.error('NibbleLM: rate limiter init failed, using the local count:', e);
}

const counts = new Map();
function countHere(ip) {
  const now = Date.now();
  if (counts.size > 5000) counts.clear();
  const c = counts.get(ip);
  if (!c || now - c.since > HOUR) { counts.set(ip, { since: now, n: 1 }); return true; }
  return ++c.n <= LIMIT;
}
async function allowed(ip) {
  if (!ratelimit || Date.now() < restUntil) return countHere(ip);
  let timer;
  try {
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no reply in ${LIMIT_WAIT} ms`)), LIMIT_WAIT); });
    return (await Promise.race([ratelimit.limit(ip), late])).success;
  } catch (e) {
    restUntil = Date.now() + 60e3;
    console.error('NibbleLM: the rate limit store is not answering, using the local count for a minute:', e?.message || e);
    return countHere(ip);
  } finally {
    clearTimeout(timer);
  }
}

const MODEL = 'openai/gpt-oss-120b';
/* Asked by OpenRouter itself when the first is down. Another company's, at the
   same price, so what takes one out does not take out both. */
const BACKUP = 'anthropic/claude-haiku-5.5';
/* How long a model may take to start before the site answers instead. */
const PATIENCE = 9000;
/* A provider can take the question and then say nothing. By now most answers
   have finished, so the backup is asked too and whoever speaks first answers. */
const SECOND_ASK = 2500;
const DEBUG = process.env.NIBBLE_DEBUG === '1';

/* Recent turns kept verbatim. Older turns collapse into a one-line digest so
   a long session stops growing the request instead of growing it forever. */
const KEEP_TURNS = 6;

/* The choices are this question's: every case study, the parts of the site, and
   the sections that were loaded. The model cannot send anyone anywhere else. */
const toolsFor = (route) => [{
  type: 'function',
  function: {
    name: 'go_to',
    description: "Move the visitor's screen to a case study, a section of one, an archive piece or a part of the site. Only when they ask to see, open or go to it.",
    parameters: { type: 'object', properties: { target: { type: 'string', enum: targetsFor(route) } }, required: ['target'] },
  },
}];

/* A case study is still announced as open_project, which is what a page loaded
   before this version understands. */
function goEvent(target, find) {
  const [id, section] = target.split('#');
  return PROJECT_IDS.includes(id)
    ? { t: 'tool', name: 'open_project', args: { project_id: id, target, ...(section ? { section } : {}), ...(find ? { find } : {}) } }
    : { t: 'tool', name: 'go_to', args: { target } };
}

/* Deterministic history compaction. No extra model call: older turns are
   reduced to the list of projects they covered, which is the only thing later
   turns need in order to resolve a reference. */
function prepareHistory(messages) {
  const clean = messages
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content.slice(0, 2000),
    }));

  if (clean.length <= KEEP_TURNS) return { history: clean, digest: null };

  const older = clean.slice(0, -KEEP_TURNS);
  const recent = clean.slice(-KEEP_TURNS);
  const seen = [...new Set(older.flatMap((m) => mentions(m.content)))].slice(0, 8);
  const digest = seen.length ? `Earlier in this conversation you already covered: ${seen.map(nameOf).join(', ')}.` : null;
  return { history: recent, digest };
}

export default async function handler(req) {
  const t0 = Date.now();
  const mark = {};

  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'anonymous';

  if (!(await allowed(ip))) {
    return json({ error: 'Rate limit reached. NibbleLM needs a coffee. Try again in a bit.' }, 429);
  }
  mark.ratelimit = Date.now() - t0;

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const { messages, pageContext } = body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return json({ error: 'messages array is required' }, 400);
  }

  const { history, digest } = prepareHistory(messages.slice(-60));
  const latest = history[history.length - 1]?.content || '';
  if (!latest) return json({ error: 'messages array is required' }, 400);

  /* ── Asked to go somewhere ───────────────────────────────────────────── */
  const target = direct(latest, pageContext);
  if (target) {
    const enc = new TextEncoder();
    const events = [{ t: 'delta', v: sayGoing(target) }, target === 'resume' ? { t: 'links', items: [{ target, label: labelOf(target) }] } : goEvent(target), { t: 'done', ended: 'stop' }];
    return new Response(enc.encode(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('')), { headers: streamHeaders(mark, Date.now() - t0) });
  }

  /* ── Only saying hello ───────────────────────────────────────────────── */
  const chat = smallTalk(history);
  if (chat) return new Response(`data: ${JSON.stringify({ t: 'delta', v: chat })}\n\ndata: {"t":"done","ended":"stop"}\n\n`, { headers: streamHeaders(mark, Date.now() - t0) });

  /* ── What it is about ────────────────────────────────────────────────── */
  const route = routeContext({ messages: history, pageContext });
  const contextText = buildContextMessage(route);
  const targets = targetsFor(route);

  const plain = (why) => {
    console.error('NibbleLM: answering without the model:', why);
    const text = plainAnswer(route), items = linksFor(route, text);
    return [{ t: 'delta', v: text }, ...(items.length ? [{ t: 'links', items }] : []), { t: 'done', ended: 'stop', plain: why }];
  };
  const answerPlainly = (why) => new Response(plain(why).map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''), { headers: streamHeaders(mark, Date.now() - t0) });

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return answerPlainly('no key');
  mark.routed = Date.now() - t0;

  /* Stable first, dynamic last. The first message is the same for everyone. */
  const payloadMessages = [
    { role: 'system', content: `${SYSTEM_PROMPT}\n\n${INDEX}` },
    { role: 'system', content: contextText },
    ...(digest ? [{ role: 'system', content: digest }] : []),
    ...history,
  ];

  /* max_tokens caps TOTAL completion tokens, and on a reasoning model that
     includes the reasoning pass — `exclude: true` hides those tokens from the
     response but they are still generated and still counted. So the cap has to
     cover reasoning headroom + prose, or long answers die mid-sentence with
     finish_reason "length".

     Brevity is enforced by the prompt, not by starving the cap. These numbers
     are headroom, not a target: a normal 2-6 sentence reply uses a fraction. */
  const maxTokens = wantsDetail(latest) ? 1600 : 1000;

  const tokens = {
    system: estimateTokens(SYSTEM_PROMPT + INDEX),
    context: estimateTokens(contextText),
    history: estimateTokens(history.map((m) => m.content).join(' ')),
  };
  tokens.total = tokens.system + tokens.context + tokens.history;
  mark.builtContext = Date.now() - t0;

  const askModel = (models, signal) => fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://www.rafaelsanchez.design',
        'X-Title': 'NibbleLM',
      },
      body: JSON.stringify({
        models,
        messages: payloadMessages,
        ...(mayGo(latest) ? { tools: toolsFor(route), tool_choice: 'auto' } : {}),
        temperature: 0.2,
        max_tokens: maxTokens,
        stream: true,
        /* gpt-oss-120b is a reasoning model. Nibble does grounded retrieval and
           short curatorial writing, so deep reasoning buys nothing and costs
           seconds of pre-answer tokens. Low keeps matching quality intact. */
        reasoning: { effort: 'low', exclude: true },
        /* Prefer the fastest provider serving this model, but keep fallbacks
           so a single slow or down provider can't break the assistant. */
        provider: { sort: 'throughput', allow_fallbacks: true },
      }),
    });

  /* Asks, and waits for the first real word: headers and keepalive lines arrive
     from a provider that is stuck too. Hands over what was read so far. */
  const lanes = [];
  const speak = async (models) => {
    const lane = new AbortController();
    lanes.push(lane);
    const res = await askModel(models, lane.signal);
    if (!res.ok || !res.body) {
      console.error('OpenRouter error:', res.status, await res.text().catch(() => ''));
      throw Object.assign(new Error(String(res.status)), { status: res.status });
    }
    const reader = res.body.getReader(), decoder = new TextDecoder();
    for (let text = ''; ;) {
      const { done, value } = await reader.read();
      if (!done) text += decoder.decode(value, { stream: true });
      if (/"content":\s*"(?!")|"tool_calls":\s*\[\s*\{/.test(text)) return { reader, decoder, text, lane };
      if (done || /"error":\s*\{/.test(text)) throw new Error('empty');
    }
  };

  /* 402 is an account out of credit and 401 a bad key: asking again won't help. */
  const hopeless = (e) => [401, 402, 403].includes(e?.status);
  let won, timer;
  try {
    won = await new Promise((yes, no) => {
      let asked = 1, failed = 0, second;
      const settle = (f) => (x) => { clearTimeout(second); clearTimeout(timer); f(x); };
      yes = settle(yes); no = settle(no);
      const lost = (e) => { if (hopeless(e) || ++failed === 2) no(e); else again(); };
      const again = () => { if (asked++ === 1) speak([BACKUP, MODEL]).then(yes, lost); };
      second = setTimeout(again, SECOND_ASK);
      timer = setTimeout(() => no(new Error('too slow')), PATIENCE);
      speak([MODEL, BACKUP]).then(yes, lost);
    });
  } catch (e) {
    lanes.forEach((l) => l.abort());
    return answerPlainly(e?.status || e?.message || 'no connection');
  }
  /* The slower one stops, so it isn't paid for. */
  lanes.forEach((l) => { if (l !== won.lane) l.abort(); });
  mark.upstreamHeaders = Date.now() - t0;

  /* ── Stream translation ────────────────────────────────────────────────
     OpenRouter SSE in, a small typed event protocol out:
       {t:"delta", v:"..."}  text to render as it arrives
       {t:"tool",  ...}      open a case study, or go somewhere else
       {t:"links", items}    where the answer came from, to go to
       {t:"error", ...}      upstream died mid-stream
       {t:"done"}            end of turn                                    */

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));

      let buffer = '';
      let fullText = '';
      let firstTokenAt = null;
      let provider = null;
      let usage = null;

      /* Stream-completion diagnostics. A truncated answer and a dropped
         connection look identical to the visitor, so record which one it was. */
      let finishReason = null;
      let sawTerminal = false; // upstream sent its [DONE] sentinel
      let upstreamError = null;

      /* Accumulates streamed tool_call argument fragments by index. */
      const toolParts = new Map();
      let leakedId = null;
      const tidy = tidier();
      let shown = false;
      const type = (v, last) => { const t = tidy(v, last); if (t) { shown = true; send({ t: 'delta', v: t }); } };

      /* gpt-oss occasionally emits its intended tool call as a raw JSON blob in
         the content instead of using tool_calls. Hold back text from an
         unclosed `{` so a leak is never painted on screen before we can
         classify it. Normal prose containing a brace flushes untouched. */
      let held = '';
      function safeText(chunk) {
        held += chunk;
        let out = '';
        for (;;) {
          const open = held.indexOf('{');
          if (open === -1) {
            out += held;
            held = '';
            return out;
          }
          out += held.slice(0, open);
          const rest = held.slice(open);
          const close = rest.indexOf('}');
          if (close === -1) {
            held = rest; // incomplete, wait for more
            return out;
          }
          const blob = rest.slice(0, close + 1);
          held = rest.slice(close + 1);
          const m = blob.match(/\{\s*["']?(?:target|project_id)["']?\s*:\s*["']([^"']+)["']\s*\}/);
          if (m && isTarget(m[1])) leakedId = m[1];
          else out += blob;
        }
      }

      try {
        const { reader, decoder } = won;
        for (let piece = won.text; piece !== null;) {
          buffer += piece;

          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const data = trimmed.slice(5).trim();
            if (!data) continue;
            if (data === '[DONE]') {
              sawTerminal = true;
              continue;
            }

            let parsed;
            try {
              parsed = JSON.parse(data);
            } catch {
              continue; // OpenRouter sends periodic comment/keepalive lines
            }

            if (parsed.provider) provider = parsed.provider;
            if (parsed.usage) usage = parsed.usage;
            /* Mid-stream provider failures arrive as an error object rather
               than an HTTP status, so they'd otherwise surface as a silently
               truncated answer. */
            if (parsed.error) {
              upstreamError = parsed.error.message || JSON.stringify(parsed.error);
            }

            const choice = parsed.choices?.[0];
            if (choice?.finish_reason) finishReason = choice.finish_reason;

            const delta = choice?.delta;
            if (!delta) continue;

            if (delta.content) {
              if (firstTokenAt === null) firstTokenAt = Date.now() - t0;
              fullText += delta.content;
              const safe = safeText(delta.content);
              if (safe) type(safe);
            }

            for (const call of delta.tool_calls || []) {
              const i = call.index ?? 0;
              const prev = toolParts.get(i) || { name: '', args: '' };
              toolParts.set(i, {
                name: call.function?.name || prev.name,
                args: prev.args + (call.function?.arguments || ''),
              });
            }
          }

          const { done, value } = await reader.read();
          piece = done ? null : decoder.decode(value, { stream: true });
        }

        type(held, true);
        held = '';

        /* Where to go: a real call first, one leaked into the text otherwise. */
        let going = null;
        for (const { name, args } of toolParts.values()) {
          if (name !== 'go_to') continue;
          try {
            const to = JSON.parse(args).target;
            if (targets.includes(to)) { going = to; break; }
          } catch {
            /* ignore malformed fragments */
          }
        }
        if (!going && leakedId && mayGo(latest)) going = leakedId;

        /* Never move the page without a word about it. */
        if (going && !fullText.replace(/\{[^}]*\}/g, '').trim()) send({ t: 'delta', v: sayGoing(going) });

        /* Nothing usable came back: the site's own words, not an empty turn. */
        if (!going && !fullText.trim()) { plain(upstreamError || 'empty').forEach(send); return; }

        if (going) {
          const [id, section] = going.split('#');
          send(goEvent(going, section && route.passages.find((x) => x.p === id && x.s === section)?.item));
        } else if (!upstreamError && fullText.trim()) {
          const items = linksFor(route, fullText);
          if (items.length) send({ t: 'links', items });
        }

        /* Tell the client how the turn actually ended so a cut-off answer is
           never presented as if it were complete.
             length      — hit the token cap mid-sentence
             incomplete  — upstream stopped without finishing or signalling  */
        const ended =
          upstreamError ? 'error' : finishReason === 'length' ? 'length'
          : !sawTerminal && !finishReason ? 'incomplete'
          : finishReason || 'stop';

        send({ t: 'done', ended });

        if (DEBUG) {
          console.log(
            JSON.stringify({
              nibble: 'turn',
              question: latest.slice(0, 80),
              route: route.reason,
              projects: route.projects,
              passages: route.passages.map((x) => `${x.p}#${x.s}`),
              ms: {
                ratelimit: mark.ratelimit,
                routing: mark.routed - mark.ratelimit,
                contextBuild: mark.builtContext - mark.routed,
                upstreamHeaders: mark.upstreamHeaders,
                timeToFirstToken: firstTokenAt,
                generation: firstTokenAt === null ? null : Date.now() - t0 - firstTokenAt,
                totalServer: Date.now() - t0,
              },
              tokensEstimated: tokens,
              tokensActual: usage
                ? {
                    in: usage.prompt_tokens,
                    out: usage.completion_tokens,
                    /* If reasoning eats most of completion_tokens, the cap is
                       the thing to raise — not the prompt to shorten. */
                    reasoning:
                      usage.completion_tokens_details?.reasoning_tokens ?? null,
                  }
                : null,
              maxTokens,
              finishReason,
              sawTerminalEvent: sawTerminal,
              ended,
              upstreamError,
              outputChars: fullText.length,
              provider,
              going,
            })
          );
          if (ended === 'length') {
            console.warn(
              `NibbleLM: response hit the ${maxTokens}-token cap and was cut off. ` +
                `Reasoning tokens: ${usage?.completion_tokens_details?.reasoning_tokens ?? 'unknown'}.`
            );
          }
          if (ended === 'incomplete') {
            console.warn('NibbleLM: upstream stream ended without a terminal event.');
          }
        }
      } catch (e) {
        /* Partial text is already on screen. Flag it as interrupted so the
           client can close it off instead of leaving a dangling half-sentence,
           and don't discard what was already useful. */
        console.error('NibbleLM stream failed:', e, '| chars already sent:', fullText.length);
        if (!shown) { plain('dropped').forEach(send); return; }
        send({
          t: 'error',
          message: 'NibbleLM lost its train of thought there. Ask again?',
          partial: fullText.length > 0,
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: streamHeaders(mark, mark.builtContext) });
}

function streamHeaders(mark, ready) {
  return {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
    'server-timing': `limiter;dur=${mark.ratelimit}, ready;dur=${ready}`,
  };
}

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}
