# AGENTS.md

## What this repo is

`reisetipps-sv` - a small, offline-capable travel guide for the Lake Constance region ("Bodensee
Guide"). It is a static SvelteKit site (adapter-static) deployed on Vercel, with a PWA service
worker. There is no backend and no database: places are fixed content in `src/lib/data/locations.ts`,
and everything a reader changes (wishlist, visited marks, tour, filters, text size) lives in
`localStorage`.

Main pieces:

- one full-screen map screen at `/` (`src/routes/+page.svelte`) with search, filters, bottom sheets,
  tour planner, postcard, passport and suggestion form
- `src/routes/changelog/+page.svelte` - the reader-facing changelog
- `src/routes/datenschutz/+page.svelte` - the privacy page
- two languages through Paraglide: German is the base locale at `/`, English under `/en`

## Concurrent sessions

Other agent sessions may be working in this same checkout at the same time and may edit the same
files you are editing.

- Only commit your own changes. Stage files (or hunks) explicitly, e.g. `git add <file>` or
  `git add -p`, never `git add -A` / `git add .` / `git commit -a`.
- Before committing, review `git diff --staged` and make sure every staged line is yours. If a file
  contains both your edits and someone else's, stage only your hunks.
- Do not revert, reformat, stash, or "clean up" changes you did not make (no `git stash`,
  `git checkout -- <file>`, `git restore`, or `git reset --hard` on files touched by others).
- If an unexpected change blocks your work (e.g. breaks the build), mention it to the user instead
  of fixing or discarding it yourself.

## Language

Write everything in English: code, comments, commit messages, docs and replies. German appears
only in user-facing text - `messages/de.json` and the `de` half of `LocalizedText` content in
`src/lib/data/locations.ts` and `src/lib/changelog.ts` - plus German legal pages.

## Commits and pushing

Commit in small, logical steps, but **do not push after every commit**. Pushing `main` deploys the
site, so push once a batch of related work is finished and verified (`bun run ci` passes), not per
commit.

Every push to `main` starts a Vercel deployment (`vercel.json` pins the build). Pushing many times
in quick succession hits Vercel's rate limits, and later CI runs and deployments then fail. Batch
several commits into one push, and wait for that deployment to finish before the next push.

### Commit messages

Every commit must use this exact format:

```
type(scope): What was changed
```

- `type` is one of: `feat`, `fix`, `perf`, `docs`, `style`, `refactor`, `test`, `chore`, `build`, `ci`.
  Use `perf` for changes that only make something faster or lighter.
- `scope` is required and names the affected area (for example `site`, `map`, `sheet`, `search`,
  `tour`, `changelog`, `deps`, `docs`, `test`).
- The description starts with a capital letter, is one line, and says what changed in the past
  tense or imperative: `Add`, `Fix`, `Move`, `Remove`, `Update`.
- No merge-style or free-form messages such as `update`, `wip`, or `fix stuff`.

Examples:

```
feat(map): Add a desktop sidebar and free the vertical space
fix(site): Correct the lighthouse marker position
docs(changelog): Group entries by date
chore(deps): Bump dependencies and pin TypeScript 6.0.3
```

## Formatting and linting

Use `bun fmt` to format and `bun lint` to lint. Both are Bun's built-in tools, configured in
`bunfig.toml`, and the package scripts (`bun run fmt`, `bun run fmt:check`, `bun run lint`,
`bun run lint:fix`) run them with `--smol` to keep memory use low. `bun fmt` formats `.svelte` files
too; `bun lint` covers JavaScript and TypeScript only. There is no ESLint or Prettier setup anymore.

## Changelog

`src/lib/changelog.ts` is for readers. List only what people notice on the site, in plain words.
Leave out internals: refactors, tooling, tests and deployment.

- One entry per UTC day: merge new changes into that day's existing entry instead of adding a
  second one with the same date (dates are used as keys and anchors in the UI).
- No SemVer releases: don't bump `package.json` or add "Release version x" commits. Just keep the
  daily changelog entries and commit features normally.

## SvelteKit notes (Kit 3)

- `$app/environment` does not exist; import from `$app/env` (`browser`, `building`, `dev`) and
  `$app/state` (`page`, `navigating`, `updated`).
- `navigating` is never `null` - it is an object of getters that return `null` while idle. Test
  `navigating.to`, not `if (navigating)`.
- Prerendered pages cannot access `page.url.searchParams` (the build fails with
  `url_search_unavailable_prerender`). Guard the initial read with `building`, not `browser`, so
  normal SSR keeps the params: `const params = building ? new URLSearchParams() : page.url.searchParams`.
- `goto(url, { replaceState: true })` is deprecated; use `{ replace: true }`.
- Prefer client-side `goto` for internal links over `window.location.href`, which forces a full reload.
- `$lib` was renamed to `#lib` in Kit 3; it is a subpath import in `package.json` (`imports`) with a
  matching `paths` entry in `tsconfig.json`. `Handle` and `Reroute` come from `@sveltejs/kit/hooks`.
- `event.request` is read-only in hooks; pass a new event object to `resolve`, e.g.
  `resolve({ ...event, request }, options)`.

## Testing and builds

Commands (all Bun):

```sh
bun run check        # svelte-kit sync + svelte-check
bun run fmt          # format with Bun's built-in formatter
bun run fmt:check    # fail if anything is not formatted
bun run lint         # Bun's built-in linter
bun run test         # Vitest unit tests
bun run build        # production build into build/
bun run i18n:compile # regenerate paraglide after editing messages/*.json
bun run ci           # check + lint + test + build
```

Practical hints:

- Use `bun --smol run <script>` for memory-heavy runs (svelte-check, vite, tests) on smaller
  machines.
- Run one heavy job at a time (check, test, build) - don't run several suites in parallel.
- A production `bun run build` leaves the generated paraglide files in build mode; run
  `bun run i18n:compile` before unit tests again or they fail on missing virtual modules.

## Browser previews

When a change needs visual verification, use the in-app preview tools (Code Mode `t3-code-*`
tools), not Playwright or another browser automation library.

1. Reuse a running dev server when there is one; otherwise start it in the background:
   `bun --smol run dev` from the repo root. This project's dev server runs on
   `http://localhost:5173/`; a CLI `--port` overrides it.
2. Open a preview tab: `preview_open({ url: "http://localhost:<port>/", open: true, reuseExistingTab: false })`
   (or `target: { kind: "environment-port", port }`). Keep the returned `tabId`.
3. After navigation or actions settle, snapshot: `preview_snapshot({ tabId, includeImage: true, save: true })`
   for a screenshot (save returns a file path). Use `includeImage: false` when only DOM, text and
   accessibility data are needed. On a text-only model the snapshot comes back as text: read
   `visibleText`, `interactiveElements`, `accessibilityTree`, `consoleEntries` and `networkEntries`.
4. Interact with `preview_act` (click/type/press/scroll) using `aria-ref` locators from the
   snapshot; re-snapshot after refs expire (navigation or a new snapshot).
5. Close the tab you opened when done with `t3_preview_close({ tabId })`, and stop the dev server.

For quick non-visual checks, `curl -s -o /dev/null -w "%{http_code}" http://localhost:<port>/` is
enough; use the browser preview for rendered UI and animation checks.

Every UI change gets a visual check before it is pushed, across viewports, not just the default one:

- Sweep at least a narrow phone (320-360 px wide, portrait), a phone in landscape, a tablet
  (768 px) and a desktop (1280 px) with `preview_resize` (`mode: "freeform"` takes an explicit width
  and height).
- At each size check `document.documentElement.scrollWidth - innerWidth`: it must be 0 on every
  page you touched, or horizontal layout is broken.
- Measure instead of guessing: read element boxes, computed styles and text with
  `preview_evaluate`, and hide or restyle candidates live in the page to pin a culprit down before
  editing source.
- Common culprits here: `auto` grid tracks growing to max-content (force `minmax(0, 1fr)`),
  `fieldset`'s default `min-width: min-content`, absolutely positioned `sr-only` inputs escaping a
  scroll container (make the pill `relative`), and flex items missing `min-w-0`.
- Also check an empty/error state and the page at both ends of its content (few and many rows)
  where the page has lists.
- Report what was measured (viewport, overflow, key boxes), not just "looks fine".
