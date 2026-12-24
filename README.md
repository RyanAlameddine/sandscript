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

The Build screen runs the [BOTC Script Checker](https://github.com/botcscriptcheck/botcscriptcheck.github.io) as you edit, straight from the `vendor/botcscriptcheck` submodule (`src/lib/scriptCheck.ts`). To take a newer version: `git submodule update --remote vendor/botcscriptcheck`. It has no licence, so the published site doesn't contain a copy; it loads the same version from the authors' repository when someone opens it.

## Official characters

Character data, night order, jinxes, icons and the script schema come from the [botc-release](https://github.com/ThePandemoniumInstitute/botc-release) submodule in `vendor/botc-release`; nothing is copied into this repository. Dependabot opens a pull request each week if there is a new version. To update by hand:

```
git submodule update --remote vendor/botc-release
```

Blood on the Clocktower, its characters and artwork belong to The Pandemonium Institute.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the code map.
