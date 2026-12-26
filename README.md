# Mindful Politics

**Version 0.1 · Last updated December 26, 2026**

Two people with opposing political views talk through an AI translator. Each writes a raw message. The translator carries it across without the contempt, the author approves the words, and only then does the other person read them. On every turn the author also gets two private cards, one about their own side and one about the other side.

This repo holds a static prototype you can click through today, and a tested starter for the live version. The prototype is on GitHub Pages. The Worker is not deployed, and the live version has never called a real AI model.

| Folder | What it holds |
|---|---|
| `site/` | The prototype. Five scripted conversations, a sandbox, and "How this works". No build step, no network calls. |
| `worker/` | A Cloudflare Worker API: rooms, invite links, translation, the confirm step, delivery. |
| `prompts/` | The production system prompt and the output schema. **Edit the prompt here and nowhere else.** |
| `shared/` | The code that builds each request to the model, and the local safety patterns. |
| `tools/` | `sync.mjs` copies `prompts/` and `shared/` into the site and the Worker. `check-syntax.mjs` checks every script. |
| `tests/`, `worker/test/` | Tests for the page, the demo conversations, and the Worker. |
| `docs/PRODUCT-SPEC.md` | The product spec, translator prompt, and launch blueprint. |
| `docs/PROMPT-SPEC.md` | How the translator works, and how to test a change to its prompt. |

## Run the site

```
npm run serve
```

Open http://localhost:8080. Opening `site/index.html` straight from disk works too.

## Run the Worker locally

You need Node 20 or later and [Wrangler](https://developers.cloudflare.com/workers/wrangler/). No Cloudflare account is needed for local work.

```
cd worker
cp .dev.vars.example .dev.vars
npx wrangler dev
```

The example settings use a stand-in for the model. It needs no key and returns each message almost unchanged, so you can try the whole flow:

```
API=http://localhost:8787

# 1. Person A opens a room. Keep the room, token, and invite from the answer.
curl -s $API/api/rooms -H 'content-type: application/json' \
  -d '{"pilotCode":"local-only","topic":"Rent","agreed":true}'

# 2. Person B joins with the invite. It works once.
curl -s $API/api/rooms/ROOM/join -H 'content-type: application/json' \
  -d '{"invite":"INVITE","agreed":true}'

# 3. Person A sends a raw message and gets a translation, the change list, and private notes.
curl -s $API/api/rooms/ROOM/drafts -H 'authorization: Bearer TOKEN_A' \
  -H 'content-type: application/json' -d '{"text":"Rents are out of control!"}'

# 4. Person A confirms.
#    Or {"answer":"not_quite","correction":"..."}, or {"answer":"edited","text":"..."}
curl -s $API/api/rooms/ROOM/drafts/DRAFT/answer -H 'authorization: Bearer TOKEN_A' \
  -H 'content-type: application/json' -d '{"answer":"yes_exactly"}'

# 5. Person B reads what was delivered.
curl -s $API/api/rooms/ROOM -H 'authorization: Bearer TOKEN_B'
```

To try a real model locally, set `LLM_PROVIDER` and `LLM_API_KEY` in `.dev.vars`, which git ignores. Without a key, the API answers `model_not_configured` and saves nothing.

## Test

```
npm test                       # everything, offline
node tools/check-syntax.mjs    # syntax of every script
npm --prefix worker run dry-run   # bundle the Worker without deploying
```

After any change in `prompts/` or `shared/`, run `npm run sync`. The tests fail if you forget.

## Storage

Each room is one Durable Object with SQLite storage. Cloudflare KV can take a while to show a write everywhere, and a room needs every read to be current: whose turn it is, whether the invite was used, whether this exact draft was approved. One object per room gives that, and an alarm deletes the room after 30 idle days. `wrangler dev` runs the same storage on your computer.

## GitHub Pages

The prototype is published from the repo root at https://geokao.github.io/mindful-politics-app/. The same files live in `site/`, which the tests use. After editing `site/`, copy `site/index.html`, `site/css/`, `site/js/`, and `site/.nojekyll` to the repo root before pushing.

GitHub Pages serves the `main` branch root.

The page is public. It carries a `noindex` tag, which asks search engines not to list the page.


## What is deliberately not deployed

- The Worker and any Cloudflare resource. `wrangler.toml` holds placeholder names. The static prototype on GitHub Pages makes no network calls and has no AI connected.
- Any key. The Worker reads `LLM_API_KEY` and `PILOT_CODE` from Worker secrets.
- A page that talks to the Worker. The prototype's security policy blocks all network calls, so the live client is the next piece to build.

## For the next builder

1. **Test the prompt first.** Follow `docs/PROMPT-SPEC.md`. The prompt decides whether this product works.
2. **Run the five `curl` steps above under `wrangler dev`.** The tests use an in-memory stand-in for Durable Objects, and the Worker has not yet run on Cloudflare's own local runtime.
3. **Check the provider call.** `worker/src/llm.js` was tested against fake servers. Compare both request shapes with the provider's current docs, then send one real message.
4. **Build the live client** as a separate page. `site/js/app.js` already has the screens for the confirm step, the change list, and the cards.
5. **Give it its own address.** All of an account's `github.io` project sites share one browser origin, so another page there could read saved room tokens. Use a custom domain, or serve the client from the Worker.
6. **Deploy to a test environment.** Set the two secrets, `ALLOWED_ORIGINS`, and `SITE_URL`. Set a spending limit with the AI provider before you share the pilot code.
7. **Have a person read samples.** The automatic check proves that every sentence is accounted for. It can't tell whether a restatement means the same as the original.
