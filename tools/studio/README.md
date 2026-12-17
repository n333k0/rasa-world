# Studio demo tools

Run from the repo root with the local server up (`python3 -m http.server 8765`) and Playwright installed.

- `show-os.js`, `show-s1.js`: record the showcase chats with the real Conductor (Studio OS) and crew (Studio 1), with what
  those chats changed, into `studio-os/js/showcase.js` and `studio/js/showcase.js`. Re-record whenever the Conductor's
  answers change; never hand-write a chat. Bump the `showV` migration in `core.js` / `store.js` so saved demos pick it up.
- `lines.js`: collects every line the tour narrator says in both apps into `lines.json`.
- `gen-clips.mjs <part> <of>`: records the missing lines as Bella clips (Kokoro, af_bella) in `studio/vendor/tts/tour/`.
  Needs `npm i kokoro-js` next to it. Run 3 parts in parallel: `node gen-clips.mjs 0 3` (and 1, 2).
