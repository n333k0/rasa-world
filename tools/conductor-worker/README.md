# Conductor live model (Cloudflare Worker)

Studio and Studio OS answer from scripted logic by default. With this Worker deployed and its URL saved in the app,
the Conductor sends questions it can't answer from its own rules to Claude, with a small snapshot of the data the
person can see. The API key lives only in the Worker as a secret; the browser never sees it. If the Worker is slow
(9 seconds) or down, the app falls back to the scripted answer, so a demo never hangs.

## What you need

- A Cloudflare account (the free plan is enough).
- A Claude API key from the Claude Console (console.anthropic.com).

## Deploy

```bash
npm install -g wrangler
```

```bash
cd tools/conductor-worker && wrangler login
```

```bash
wrangler deploy worker.js --name rasa-conductor --compatibility-date 2026-12-01
```

```bash
wrangler secret put ANTHROPIC_API_KEY --name rasa-conductor
```

Optional settings (Workers, rasa-conductor, Settings, Variables):

- `ALLOWED_ORIGIN`: the site allowed to call it. Default `https://n333k0.github.io`; comma-separate several.
- `MODEL`: default `claude-opus-5-5`.
- `EFFORT`: `low` (default, quickest) or `medium`.

## Turn it on in the apps

- Studio OS: Settings, Models, Live model. Paste the Worker URL (`https://rasa-conductor.<you>.workers.dev`), switch it on, then Test.
- Studio: AI crew, Live model. Paste the same URL and Save, then Test.

## The contract

`POST { question: string, snapshot: object }` returns `{ reply: string }`, or `{ error }` with a non-200 status.
