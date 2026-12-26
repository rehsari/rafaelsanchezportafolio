# NibbleLM Archive

This folder preserves the original ("full") version of NibbleLM's system
prompt. It is the canonical record of the assistant's intended behavior in
its most explicit, unabbreviated form.

`projects-brain.js` is here too. It was the hand-written copy of every case
study that Nibble answered from until December 2026. It had fallen behind the
site (no Nibble, no B Local LA, a photography project that was gone, old Her-Way
facts), so nothing reads it any more. It still holds the write-ups of the
projects that are not on the site.

## How it works now

Nibble reads the site. There is no second copy of the case studies to keep.

| Piece | File | What it is |
|---|---|---|
| Knowledge | `lib/nibble-knowledge.js` | written by `scripts/build-nibble.mjs` from `index.html`, `js/exploration-data.js` and the resume. Never edited by hand |
| Notes | `lib/nibble-notes.js` | what people call each project, what it proves and what it doesn't |
| Finding | `lib/nibble-context.js` | picks the few paragraphs a question is about, answers "open X" without a model, says where an answer came from |
| Prompt | `lib/nibble-prompt.js` | v4 |
| Endpoint | `api/chat.js` | cap on use, model, streaming |
| Panel | `js/nibble.js` | chat, and going to a section, a piece or the other page |

After changing a case study, the archive or the resume:

    npm run nibble            read the site again
    npm run nibble:test       is it up to date, and does it still find things
    npm run nibble:live -- https://the-address     ask a running copy

The bars it is held to are at the top of `scripts/nibble-eval.mjs`, and the
questions are in `scripts/nibble-cases.mjs`. When Nibble gets something wrong,
add the question there first.

## Why v2 is still here

`SYSTEM_PROMPT_FULL_V2` is the long-form statement of Nibble's rules. v3 is a
compression of it, not a replacement of intent: identity, grounding, capability
language, project matching, voice, humor, security boundary, never-discuss
list and the open_project brief all survive. If a behavior in v3 ever reads as
ambiguous, v2 is the reference for what was meant.

Two things in v2 were deliberately **not** carried into v3:

1. **The UX/product/interaction design skill taxonomy** (~120 lines). GPT-OSS-120B
   already knows this vocabulary, so the section was paying ~1,500 tokens per
   request to teach the model words it has. v3 replaces it with a single
   instruction to use precise industry language only where the data supports it.
2. **Repetition.** v2 stated several rules two or three times in different
   sections. Each now appears once.

## Important

- Nothing here is loaded at runtime. It is a plain source archive.
- If you change voice or rules in `lib/nibble-prompt.js`, consider updating
  this file too, so the long-form record doesn't drift from the live behavior.
- Not a place for secrets or API keys.

## Files

- `README.md` — this file
- `system-prompt-full.js` — the full v2 system prompt, preserved verbatim
