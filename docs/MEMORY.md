# MEMORY

Keep under 100 lines. Remove entries that no longer matter. Newest decisions at the bottom of each list.

## Current phase

**Phase 4 (Admin and real data): approved 23 Dec 2026 and committed on `main`; the user pushes.** Phases 0 to 3 are committed and pushed. Next: Phase 5, when the user asks.

Pacing (screens): demo 29.1 (Phase 2: 23.2), 1 photo 25.8, 15 photos 33.3, ten 140-character reasons 41.5, a 2,000-character letter 32.7. About 5 s a screen at a normal scroll.

## User answers

- Default text is **English only** for now. **One admin** (the user), many wishes.
- **HEIC without an extra library** (native decode where possible, else Cloudinary converts).
- Corrections A–D (after Phase 0) are in the docs: sky exactly `predawn` until 5:46; reduced motion uses content heights; the clock is hidden only in the text-free window; the long-name plan (`docs/DESIGN.md` §6, scene 2).
- Phase 2: demo photos may be free-licence stock JPEGs (no faces, brands or readable signs).
- Phase 3 corrections: **A** sender `start` = gate + signed letter, `end` = unsigned letter, name first in the garden, `never` = nowhere. **B** every reason open and still long enough to read 140 characters at a normal scroll; make the scene longer if needed.
- Phase 4 changes: **A** one admin user (email + password, scrypt), no passcode, no sign-up, no default credentials; the user runs `npm run create-admin` and is never asked for the password. **B** `/admin/login`, `/admin`, `/admin/wishes/[id]`, `/admin/preview`. **C** age from birth date, typed, or hidden. Tests never touch the real database or Cloudinary (`mongodb-memory-server` allowed as a dev dependency). `.env.local` is filled in: never open or print it.

## Setup facts

- Next.js 16.5.3 (`cacheComponents` and `partialPrefetching` on: keep both), React 19.3, Tailwind 4.3 through the `@tailwindcss/turbopack` loader (no PostCSS config). ESLint 10 with `eslint-config-next` 16.5.3.
- GSAP 3.15, @gsap/react 2.1, Lenis 1.3, Mongoose 9, zod 4, cloudinary 2, nanoid 6, Playwright 1.66 (Chromium and WebKit installed).
- Next 16 changes that matter here: `proxy.js` replaces middleware (we don't need it); `<Image preload>` or `loading="eager"` replace `priority`; `connection()` waits for a real request; `updateTag` only in Server Actions; hidden routes stay mounted through React `Activity`.

## Decisions (with reasons)

- **Sky is keyed to story time, not raw scroll progress.** Story time is itself a function of scroll, so skipped scenes cannot shift the colours.
- **The clock runs from a scene's start to the next present scene's start**, so skipped scenes fold into the previous one and the clock never jumps.
- **The dawn segment always exists.** With the candle off it becomes a 200 svh text-free "dawn bridge", because no text is allowed between `predawn` and `rose`.
- **A candle tap drives the scroll** (quick scroll to the flame-out point, 1 s of darkness, then 6 s into the garden), so scroll remains the only thing that moves time, and any touch cancels it.
- **Demo variants** at `/w/demo/[variant]`, all made up, so every test case runs without a database. `locked` takes `?at=<ms>` (demo only). Long test texts live in `src/data/demo-texts.js`.
- **Live preview runs in an iframe** (`/admin/preview`, postMessage, same origin), because the wish owns the window's scroll and ScrollTriggers.
- **One admin per deployment.** Edit URLs use the Mongo `_id`, never the share slug.
- **Session:** cookie `bw_admin` = payload `{uid, sv, exp}` + HMAC (`node:crypto`), 30 days; `getAdmin()` also checks the DB `sessionVersion` (password change bumps it). Login failures in MongoDB with a TTL index, keys hashed with `SESSION_SECRET`. `proxy.js` only redirects GETs early; every page, action and route checks the session itself.
- `birthDate` is a `YYYY-MM-DD` string so time zones cannot shift it. Age is counted to the birthday nearest the reference date.
- Field limits marked * in `docs/PRD.md` are our own choices (nickname 30, caption 80, gate line 90, WhatsApp 8 to 15 digits).
- **Git (user's decision):** Claude runs `git add` and `git commit` on `main`, once per phase after approval; the user pushes. `git branch` listing is denied too, so use `git status` to see the branch.
- The sky is six solid layers blended by opacity, never animated colours. A unit test checks the composite equals `skyAt()`.
- Gate lock is CSS (`html:has([data-gate="locked"])`) from the server HTML. One screen of hand-off between scenes, where time holds.
- Server time comes from `requestNow()` (`connection()`, then `Date.now()`), because `react-hooks/purity` rejects `Date.now()` in a component body.
- Unknown variants return **200** with the not-found UI and `noindex` (Partial Prerendering has already streamed the shell).
- **Demo photos (Phase 2):** 15 Unsplash-licence photos fetched through Picsum, listed in `public/demo/CREDITS.md`. unsplash.com shows a bot check to scripts; it was not bypassed. Picsum has no cake photo. The latte was recropped to remove a café receipt. The demo reply number is an obviously fake `+00 00000 00000`.
- **The true bottom is the end of the story:** `sceneScrollLength()` ends the last scene's timeline at `min(h − stage, h − max(stage, lvh))`, the same rule as the clock, so on phones everything finishes and the clock reads 6:40 at the real bottom.
- **Sound:** an original Web Audio music box (`src/lib/audio.js`). It dips to about −18 dB in the dark second (DESIGN changed from 6 dB). iPhone silent switch: `navigator.audioSession.type = 'playback'`, else a silent looping `<audio>` on Apple touch devices. The mute button is hidden only when `music` is `none`. The reverb is built one frame after the tap; `new AudioContext()` must stay inside it.
- **Auto-sunrise cancel:** Lenis stops itself on a touch drag or wheel, but not on a tap or key, so `auto-sunrise.js` adds capture listeners (wheel, touchstart, pointerdown, keydown) and calls `lenis.reset()`.
- **Name stars:** `densityScale` shrinks the name until a star step ≤ max radius ÷ 0.66 (phone 2.4 px, desktop 3.2 px); readability IoU ≥ 0.55 with per-star radii; a faint drawn name (alpha ≤ 0.2) behind. A resting cursor stops pushing after 0.7 s; a finger pushes while it touches.
- **Sun:** the rim comes up from 6:00 to 6:10 (on the horizon at candle 100%), then it climbs to 6:40. On portrait screens it stops 54% down, in the open band above the hills, never behind the garden words.
- **Dawn cake:** the lit cake fades out under a separate backlit silhouette (warm darks, lighter frosting so the drips show, slim plate, rim light), because a greyed or flat copy read as cardboard or a top hat.
- **Tests:** Playwright projects `unit`, `e2e` (Chromium), `e2e-webkit` (Desktop Safari; not the screenshot tours) and `perf` (4x CPU, waits for both story projects and runs alone; `npm run test:perf`). Test hook `window.__midnight`: `snapshot()`, `yFor`, `metrics`, `sound()`, `particles()`, `probe(name)` (photos, lanterns, letter, name). Output in `screenshots/phaseN/` (git-ignored).
- **Reading model and plans (Phase 3):** `src/lib/pacing.js` (one screen per 5 s, 24 characters a second + 0.5 s) gives the photo, lantern and letter plans; both the section heights and the timeline beats come from them. Only one reason is ever open.
- **Every scene timeline is padded to duration 1** (`useSceneTimeline`), or a timeline ending early is stretched over the scroll. `metricsFromRects` floors `maxScroll`: fractional section heights left the clock at 6:39.
- **Lantern lights belong to the sky** (`lanternLights`, `lanternGlowAt` in `atmosphere.js`), so they reverse exactly; the flying lantern hands over in the second half of its float and drops its scroll first.
- **Photos:** two load with the page, three more before the scene, three ahead of each print; a print develops only once loaded (`.print-wait`). The full view is a native `<dialog>` that grows from the print and uncrops; on close it sets `data-returning` so the focus return does not scroll.
- **Letter:** SplitText lines with length-weighted ink; a page that fits is centred (`--sheet-shift`, set on measure only); a shadow follows below the reading line; the lamp switches on as the scene starts.
- **Joins:** whatever shows at a scene's 0% rides in with the stage during the hand-off, so start states are dark or empty (lamp, cake, vignette, lanterns below).
- **Two copies per wish (Phase 4):** `content` (working copy, autosaved) and `live` (what she sees). Publish / Update live copy one to the other; `updateTag` only then and on unpublish and delete. Uploaded files in use = content ∪ live; orphans are destroyed after each change, demo photos never.
- **Admin tests** run against `scripts/test-server.mjs` (port 3211, control server 3212): in-memory MongoDB, fake uploads in a temp folder (`MEDIA_FAKE_DIR`), a fresh random admin password per run. Projects `admin` and `admin-webkit` (`npm run test:admin`).
- `NEXT_PUBLIC_SITE_URL` is inlined at build time, so it must be set in Vercel before the build.
- **Create buttons are forms** posting to the `startWish` Server Action (redirects to the editor), so they work before hydration on a slow phone.

## For Phase 5 (user's list)

- Shorten the ~1.5 screens of empty sky after her name.
- Fix the sun resting on the bottom edge on phones before the garden hills.
- Split `src/app/scenes.css` (479 lines).

## Known problems and watch-outs

- npm warns about a peer conflict: `eslint-plugin-react` wants ESLint ≤ 9, and we have ESLint 10. Lint runs; watch for rule crashes.
- In-app browsers (WhatsApp, Instagram) may block the mic, and the mic needs HTTPS or localhost. The blow button hides when the mic is unavailable; tap always works.
- If Vercel's image optimisation quota becomes a problem, switch to a Cloudinary `loader` (that bypasses `remotePatterns`, so ask first).
- The Stop hook uses `${CLAUDE_PROJECT_DIR}`. On Windows this needs Claude Code's Git Bash shell. It is untested on Windows.
- Playwright cannot model the phone address bar or the iPhone silent switch. A real phone check is still needed (list in the Phase 2 report).
- The gate tap's first frame is about 100 ms at normal speed in headless Chromium, mostly `new AudioContext()` (fake audio device). Check on a real phone.
- Playwright videos have no sound and are WebM at viewport size (390×844 looks soft on a phone). `node scripts/webm-to-mp4.mjs in.webm out.mp4` makes an H.264 MP4 with the installed Google Chrome (real time), then `avconvert`.

## Mistakes not to repeat

- Don't `cd` into subfolders in Bash; the working directory persists between calls. Use absolute paths.
- Never use `stagger` in a scene `fromTo` (a refresh restores only the first target's start state). Use `addStagger`. A source test enforces it.
- Lenis re-reads the page height 250 ms after a resize, later than ScrollTrigger's refresh. Call `lenis.resize()` before restoring her position.
- Put `svgOrigin` / `transformOrigin` in **both** `from` and `to` of a `fromTo`, or smoothOrigin shifts the element (petals floated off their stems).
- Call `contextSafe()` inside the event handler, not during render (the `react-hooks/refs` lint rule fails).
- WebKit resets `scrollRestoration` on reload and restores the scroll before hydration, so it is set in a `beforeInteractive` script in the root layout.
- Safari scrolls before it fires `resize` (never trust a position read during a resize), and rounds a fractional scroll target down (round auto-scroll targets up with `Math.ceil`).
- Kill the old `next start` on port 3210 (its PID from `lsof`) before rebuilding, or the tests hit the stale server.
- A Playwright `recordVideo` size must equal the viewport, or the page fills only a corner of a grey frame.
- Playwright's `locator.click()` scrolls an element inside a sticky stage even when it is fully on screen: tap with `page.mouse` at its box when the scroll position matters.
- A CSS animation on `opacity` (lamp hum) beats GSAP's inline opacity: tween a wrapper instead.
- Safari's Tab skips buttons; WebKit tests press Option+Tab (`nextKey()` in the helpers).
- React resets a form when its action finishes: tests wait for each answer before typing again. Never build the story inside a `display:none` frame: GSAP measuring there moves word spans past their spaces ("Happybirthday") and canvases are 0×0 (`PreviewFrame` waits for a size).
- Unlayered CSS beats every Tailwind utility: `admin.css` lives in `@layer components`. Tailwind's reset removes `<dialog>` centring (`margin: auto` is set back).
- Server-rendered dates are built from numbers (`formatUnlock`): Safari's Intl writes "… at 15:35" where Node writes ", 15:35" (hydration error). Move focus in a layout effect, never on a timer (a late timer stole focus mid-typing).

## Phase 4 status and next steps

- **Approved and committed (23 Dec 2026).** Admin 50/50 (Chromium 26, WebKit 24), unit 71, story regression 262 (+1 known skip), `npm run check` passes, `check:env` all ok. The real check passed (dummy wish, signed upload as `birthday-wish/<id>/<20 chars>`, publish, open, delete; wish, photo and folder gone).
- The user still has to run `npm run create-admin` (no admin user exists) and set `NEXT_PUBLIC_SITE_URL` in Vercel before the first deploy. Next: Phase 5 (list above), only when the user asks.
