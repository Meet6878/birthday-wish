# MEMORY

Keep under 100 lines. Remove entries that no longer matter. Newest decisions at the bottom of each list.

## Current phase

**Phase 0 (Plan): approved and committed on `main`.** Next is Phase 1 (Stage), which starts only when the user says so.

## Setup facts

- Next.js 16.5.3, React 19.3, Tailwind 4.3 through the `@tailwindcss/turbopack` loader in `next.config.mjs` (there is no PostCSS config). ESLint 10 with `eslint-config-next` 16.5.3.
- `next.config.mjs` came with `cacheComponents: true` and `partialPrefetching: true`. Keep both.
- GSAP 3.15, @gsap/react 2.1, Lenis 1.3, Mongoose 9, zod 4, cloudinary 2, nanoid 6, Playwright 1.66 (Chromium installed).
- GSAP skills are installed in `.claude/skills/gsap-*` (tracked by `skills-lock.json`).
- Next 16 changes that matter here: `proxy.js` replaces middleware (we don't need it); `<Image preload>` or `loading="eager"` replace `priority`; `io()` for per-request values and `connection()` to wait for a real request; `updateTag` only in Server Actions; hidden routes stay mounted through React `Activity`.

## Decisions (with reasons)

- Saved the brief as `docs/PROMPT.md`, because the clone arrived empty even though the brief says that file exists.
- **Sky is keyed to story time, not raw scroll progress.** Story time is itself a function of scroll, so the brief's "driven by total scroll progress" still holds, and skipped scenes cannot shift the colours.
- **The clock runs from a scene's start to the next present scene's start**, so skipped scenes fold into the previous one and the clock never jumps.
- **The dawn segment always exists.** With the candle switched off it becomes a 200 svh text-free "dawn bridge", because no text is allowed between `predawn` and `rose`.
- **A candle tap drives the scroll** (quick scroll to the flame-out point, 1 s of darkness, then 6 s into the garden), so scroll remains the only thing that moves time, and any touch cancels it.
- **Demo variants** at `/w/demo/[variant]` (hindi, long-name, one-photo, fifteen-photos, empty, locked), all made up, so every test case, including the locked source check, runs without a database.
- **Live preview runs in an iframe** (`/create/preview`, postMessage, same origin). The wish owns the window's scroll and its ScrollTriggers, so two copies cannot share one window.
- **One creator per deployment.** `/create` lists their wishes; edit URLs use the Mongo `_id`, never the share slug.
- **Session:** an HMAC-signed cookie with `node:crypto`, with no session library. Passcode attempts are counted in MongoDB with a TTL index, because in-memory counters reset on serverless.
- **HEIC:** decode natively where the browser can (Safari); otherwise upload the original HEIC (≤ 10 MB) and let Cloudinary convert it. No HEIC decoder library unless the user approves one.
- `birthDate` is stored as a `YYYY-MM-DD` string so time zones cannot shift it by a day. Age is counted to the birthday nearest the reference date.
- Background stars are drawn once. The particle loop runs only for the locked twinkles, gate sparks and name stars.
- Field limits marked * in `docs/PRD.md` are our own choices (nickname 30, caption 80, gate line 90, WhatsApp 8 to 15 digits, and so on).
- `animation.md` also covers `src/lib/{story,particles,audio}.js`, because that is animation-side code. The plain-text rule lives in `general.md`, because components render user text and are outside the data-security paths.
- **Git rule changed after Phase 0 (user's decision):** Claude runs `git add` and `git commit` on `main`, once per phase after the user approves it; the user pushes from GitHub Desktop. `.claude/settings.json` still denies push, reset, checkout, stash, rebase, `git branch`/`switch`/`worktree` and remote changes. Side effect: `git branch` listing is blocked too, so use `git status` to see the branch.
- Node scripts are `.mjs`, because `package.json` has no `"type": "module"`.

## Known problems and watch-outs

- `create-next-app` printed "Success!" and then crashed with `RangeError: Maximum call stack size exceeded` (inside its own `attempt()`). All files and dependencies were in place, and no git commit was made.
- npm warns about a peer conflict: `eslint-plugin-react` (inside `eslint-config-next`) wants ESLint ≤ 9, and we have ESLint 10. Lint runs; watch for rule crashes.
- iPhone silent switch mutes Web Audio. Try `navigator.audioSession.type = 'playback'` (Safari 16.4+) in Phase 2.
- In-app browsers (WhatsApp, Instagram) may block the mic. The tap fallback must always work.
- If Vercel's image optimisation quota becomes a problem, switch to a Cloudinary `loader` (that bypasses `remotePatterns`, so ask first).
- The Stop hook uses `${CLAUDE_PROJECT_DIR}`. On Windows this needs Claude Code's Git Bash shell. It is untested on Windows.

## Mistakes not to repeat

- Don't `cd` into subfolders in Bash; the working directory persists between calls. Use absolute paths.

## Next step

Phase 1 (Stage): `lib/gsap.js`, `lib/story.js` (with tests), Lenis + GSAP wiring, Sky, StoryClock, SoundButton shell, the scene shell, demo data with SVG placeholders, all eight scenes as plain placeholders at the heights in `docs/DESIGN.md` §5, the Playwright screenshot script, and proof that the sky and clock move correctly down and back up.
