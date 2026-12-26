# Working on Sandscript

A static web app (Vite, React 19, TypeScript, Zustand) for designing Blood on the Clocktower scripts from official and homebrew characters. It is hosted on GitHub Pages under a sub-path. No server, no uploads: work lives in the browser (IndexedDB) and in files.

The bar: it looks designed rather than templated, a first-time user can build a script without help, and nothing is decorative that isn't useful.

## Map

| Area | Files |
| --- | --- |
| Shell, shortcuts | `src/App.tsx`, `src/App.css` |
| State (every action, undo, persistence) | `src/store.ts` |
| Domain logic, no React | `src/lib/*`, types in `src/shared/types.ts` |
| Tokens (colour, type, spacing) | `src/styles/tokens.css` |
| Shared controls | `src/ui/index.tsx` (`Button`, `Field`, `Switch`, `Segmented`, `Dialog`, `Empty`), `src/ui/Token.tsx` |
| Script building | `src/build/` |
| Homebrew studio, gallery, glyphs | `src/studio/` |
| Night order | `src/night/` |
| Sheet page, official PDF (`official*.ts`, fancy look in `fancy*`), printable almanac and tokens, export, share links | `src/output/` |

## Rules

- Read `types.ts`, `store.ts`, `lib/doc.ts` and `ui/index.tsx` before writing. Change the document only through store actions.
- Store selectors must return stable references. Never build arrays or objects inside `useStore(...)`; select the raw value and `useMemo` the rest.
- **Icons: `import Sun from 'lucide-react/icons/sun'`, one path per icon.** Never import from `'lucide-react'`; its index loads 5,000 files.
- Public files: `asset('icons/x.webp')` from `lib/platform.ts`. Never a root-absolute `/icons/...` URL.
- Style with plain CSS in your own folder, prefixed class names (`.build-…`, `.studio-…`), and only colour tokens, so both themes work. `[data-team=…]` on an element sets `--team`.
- Spice orange (`--accent`) means "action or selected", and nothing else. Blue is good, red is evil. Team colour is a small signal (a name, a rule, a count), not a fill.
- Avoid: cards inside cards, a border around everything, pill badges on everything, uppercase letter-spaced labels, gradients, glows, emoji, icons that repeat their label.
- Copy: sentence case, plain verbs, short. Buttons say what they do. No em dashes. Errors say what to do next.
- Works by keyboard and at 1440, 1024 and 390 px wide. Body text contrast at least 4.5:1. Touch targets at least 40 px on small screens.
- Text from imported files is untrusted: render it as text, and escape it in HTML strings.

## Checking

File access on Windows can be slow, so run only what you need, in parallel, each with a timeout.

```
npx tsc --noEmit                      # types
npx vitest run tests/<file>           # unit tests
node tests/e2e/<name>.mjs             # drives the app in headless Edge; see tests/e2e/launch.mjs
```

`launch('<tag>')` gives each run its own server, storage and `.shots/<tag>-*.png`, so runs don't collide.
