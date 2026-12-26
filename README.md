# Sandscript

A visual script builder for Blood on the Clocktower: **https://ryanalameddine.github.io/sandscript/**

Mix official characters with your own, set the night order, then print it or export it for the official app.

Everything runs in the browser, and scripts are kept on your device. The player sheet and night sheet are the official ones: Sandscript runs the [official Script Tool](https://script.bloodontheclocktower.com/)'s own page layouts itself (`src/output/official.ts`). Each build copies those layouts and their fonts from the tool; they aren't in this repository.

The player, Storyteller and night sheets come in three looks. Classic is the Script Tool's own layout. Fancy (after Trouble Brewing) and Dune are ours, modelled on the printed sheets in the box. They share one layout, `src/output/fancy.typ`. `fancy-art.ts` beside it draws the binding and stains over the Script Tool's parchment, `fancy-flourish.ts` the scrollwork and seal, `fancy-brewing.ts` and `fancy-arrakis.ts` each look's own drawings, and `fancy-themes.ts` holds each look's colours: add an entry there for another look. The almanac follows the same look, on a layout after the official almanacs. Tokens follow the printed ones, which are alike in every edition but for their leaves: green, or dark thorns for Bad Moon Rising and Dune. `scripts/token-faces.py` paints them, and `scripts/icon-bounds.py` measures the pictures that go on them.

## Run it

```
git submodule update --init
npm install
npm run dev
```

`npm run build` writes the static site to `dist/`. Pushing to `main` tests the app and publishes it to https://ryanalameddine.github.io/sandscript/.

Each push also turns every `.sandscript` file in `examples/` into a PDF (A4: player sheet, Storyteller sheet and night sheets; Classic, unless `scripts/example-pdfs.mjs` lists another look for it), at `https://ryanalameddine.github.io/sandscript/examples/<file name>.pdf`. To make them locally, run `npm run build`, then `npm run examples`; they land in `dist/examples/`.

## Files

- `.sandscript` is the project: your script, homebrew, pictures and private notes.
- Script `.json` follows the [official format](https://github.com/ThePandemoniumInstitute/botc-release). The official app loads icons from public URLs, so homebrew art made here has to be hosted; Export walks you through it.

## Script check

The Build screen runs the [BOTC Script Checker](https://github.com/botcscriptcheck/botcscriptcheck.github.io) as you edit, straight from the `vendor/botcscriptcheck` submodule (`src/lib/scriptCheck.ts`). To take a newer version: `git submodule update --remote vendor/botcscriptcheck`. It has no licence, so the published site doesn't contain a copy; it loads the same version from the authors' repository when someone opens it.

## Official characters

Character data, night order, jinxes, icons and the script schema come from the [botc-release](https://github.com/ThePandemoniumInstitute/botc-release) submodule in `vendor/botc-release`; nothing is copied into this repository. Dependabot opens a pull request each week if there is a new version. To update by hand:

```
git submodule update --remote vendor/botc-release
```

Blood on the Clocktower, its characters and artwork belong to The Pandemonium Institute.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the code map.
