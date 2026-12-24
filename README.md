# Sandscript

A visual script builder for Blood on the Clocktower. Mix official characters with your own, set the night order, then print it or export it for the official app.

Everything runs in the browser. Scripts are kept on your device and never uploaded.

## Run it

```
git submodule update --init
npm install
npm run dev
```

`npm run build` writes the static site to `dist/`. Publishing is manual: run the "Deploy to GitHub Pages" workflow, once Settings > Pages > Source is set to "GitHub Actions". The published site may be public even if this repository is private.

## Files

- `.sandscript` is the project: your script, homebrew, pictures and private notes.
- Script `.json` follows the [official format](https://github.com/ThePandemoniumInstitute/botc-release). The official app loads icons from public URLs, so homebrew art made here has to be hosted; Export walks you through it.

## Script check

The Build screen runs the [BOTC Script Checker](https://github.com/botcscriptcheck/botcscriptcheck.github.io) as you edit, straight from the `vendor/botcscriptcheck` submodule (`src/lib/scriptCheck.ts`). To take a newer version: `git submodule update --remote`. It has no licence, so get its authors' agreement before publishing a site that includes it.

## Updating official characters

Replace `src/data/{roles,nightsheet,jinxes,script-schema}.json` and `public/icons/` with the current files from [botc-release](https://github.com/ThePandemoniumInstitute/botc-release/tree/main/resources).

Blood on the Clocktower, its characters and artwork belong to The Pandemonium Institute.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the code map.
