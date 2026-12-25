# RASA Ecosystem

Every RASA project, in one place. This repository is published by GitHub Pages at https://n333k0.github.io/rasa-world/ (that page is the index of everything).

The repository keeps the name `rasa-world` because the client's links depend on it. Do not rename it.

## Where things are

| Project | Folder or repository | Live |
|---|---|---|
| **RASA World**, the website | `final/` (version 1), `final-v2/` (version 2). Built from the repo `n333k0/rasa-world-new-web` | [V1](https://n333k0.github.io/rasa-world/final/) · [V2](https://n333k0.github.io/rasa-world/final-v2/) |
| RASA Studio and Studio OS | `studio/`, `studio-os/` | [Studio](https://n333k0.github.io/rasa-world/studio/) · [Studio OS](https://n333k0.github.io/rasa-world/studio-os/) |
| Event brief | `onboarding/` | [Open](https://n333k0.github.io/rasa-world/onboarding/) |
| **Thrill City** | repo `n333k0/thrill-city`. The folder `thrill-city/` here is the old copy: its pages forward to the new address | [Open](https://n333k0.github.io/thrill-city/) |
| **Nights of Wonder**, event site | repo `n333k0/nights-of-wonder-event` | [Open](https://n333k0.github.io/nights-of-wonder-event/) |
| Nights of Wonder, brand marks | repo `n333k0/nights-of-wonder` | [Open](https://n333k0.github.io/nights-of-wonder/) |
| **The Good Years** | repo `n333k0/the-good-years` | [Open](https://n333k0.github.io/the-good-years/) |
| Proposal (password) | repo `n333k0/rasa-proposal` | [Open](https://n333k0.github.io/rasa-proposal/) |
| **Pier Play** | to start, in its own repository (this one is close to the size limit) | |
| **rasa.fyi** | to start, in its own repository (it needs its own domain) | |

Inside this repository:

- `index.html`, `ecosystem/`: the front page and its pictures.
- `concepts/`: the first website concepts (v1 to v10 and the Prism rounds). Frozen. The small files at the root (`site.html`, `v1.html`…, `pages/`) only send old links there.
- `docs/`: client log, copy, studio notes. `tools/`: scripts. `lovable/`: the shell for the Lovable export.
- `final-c/`: an older version of the opening. Not shared with anyone.

## Working in the cloud

Everything here is plain HTML, CSS and JavaScript: nothing to install, nothing to build.

```bash
python3 -m http.server 8765
```

- Clone only the last version, the history is heavy: `git clone --depth 1 https://github.com/n333k0/rasa-world.git`
- Screenshots: `node tools/batch.mjs jobs.json` in the `n333k0/thrill-city` repository (Node 22 or newer and Chrome; set `CHROME=/path/to/chrome` if it is not found).
- `CLAUDE.md` holds the owner's working rules, and each project has its own `CLAUDE.md`.
- Push to `main` and the site updates in a few minutes.

## Size

GitHub Pages stops at **1 GB** and this repository is close to it, so:

- Films: H.264, 1080 wide at most, 8 MB at most. Pictures: JPG or WebP, under 600 KB.
- Never commit raw renders, frame folders, `node_modules` or source video. They stay on the owner's computer.
- New projects get their own repository, not a folder here. Nothing published gets deleted to make room.
- Check before pushing: `git ls-files -z | xargs -0 du -ch | tail -1`
