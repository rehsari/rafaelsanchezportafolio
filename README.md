# README.md
yay yipee portafolio

## Working on the site

The files here are the readable source. Open them with any static server.

    npm run build             write dist/, the minified copy that goes live

Vercel runs the build on every push and serves `dist/`. Nothing outside
`dist/` is public on the site.

| Where | What |
|---|---|
| `index.html`, `js/home/` | the home page and its case studies (`projects.js` has the text) |
| `archive.html`, `js/archive/` | the design archive (`js/exploration-data.js` has the pieces) |
| `js/site.js` | what both pages share: nav, menu, reveals |
| `api/chat.js`, `lib/` | Nibble |
| `scripts/` | the build, and Nibble's tests |

After changing a case study, the archive or the resume:

    npm run nibble            Nibble reads the site again
    npm run nibble:test       is it up to date, and does it still find things
    npm run nibble:live -- https://the-address     ask a running copy

`lib/nibble-knowledge.js` is written by that first command, never by hand. When
Nibble gets something wrong, add the question to `scripts/nibble-cases.mjs`
first.

The case studies that are off the site (Velisar, Flipsketch, Juno Merced,
CloudCup, Signify), their cards and Nibble's old prompts are in git at `0c98b08`.
