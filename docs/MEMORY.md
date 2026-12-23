# MEMORY

Keep under 100 lines. Remove entries that no longer matter. Newest decisions at the bottom of each list.

## Current phase

**Phase 5 (Polish and go live): approved 23 Dec 2026 and committed on `main`; the user pushes.** Phases 0 to 4 are committed and pushed. Nothing is deployed: the user deploys (README §9) and checks real phones (README §10).

Pacing (screens, unchanged in Phase 5): demo 29.1, 1 photo 25.8, 15 photos 33.3, ten 140-character reasons 41.5, a 2,000-character letter 32.7. About 5 s a screen.

## User answers

- Default text is **English only** for now. **One admin** (the user), many wishes.
- **HEIC without an extra library** (native decode where possible, else Cloudinary converts).
- Corrections A–D (after Phase 0) are in the docs: sky exactly `predawn` until 5:46; reduced motion uses content heights; the clock is hidden only in the text-free window; the long-name plan (`docs/DESIGN.md` §6, scene 2).
- Phase 2: demo photos may be free-licence stock JPEGs (no faces, brands or readable signs).
- Phase 3 corrections: **A** sender `start` = gate + signed letter, `end` = unsigned letter, name first in the garden, `never` = nowhere. **B** every reason open and still long enough to read 140 characters at a normal scroll.
- Phase 4: one admin user (email + password, scrypt), no sign-up, no default credentials; the user runs `npm run create-admin` and is never asked for the password. Age from birth date, typed, or hidden. Tests never touch the real database or Cloudinary. `.env.local` is filled in: never open or print it.
- Phase 5: no new features; do not deploy; do not change any wish in the real database.

## Setup facts

- Next.js 16.5.3 (`cacheComponents` and `partialPrefetching` on: keep both), React 19.3, Tailwind 4.3 through the `@tailwindcss/turbopack` loader (no PostCSS config). ESLint 10 with `eslint-config-next` 16.5.3.
- GSAP 3.15, @gsap/react 2.1, Lenis 1.3, Mongoose 9, zod 4, cloudinary 2, nanoid 6, Playwright 1.66 (Chromium and WebKit installed).
- Next 16: `proxy.js` replaces middleware; `<Image preload>` replaces `priority`; `connection()` waits for a real request; `updateTag` only in Server Actions; `error.js` gets `retry`; `global-error.js` renders its own `<html>`.

## Decisions (with reasons)

- **Sky is keyed to story time, not raw scroll progress**, so skipped scenes cannot shift the colours. The sky is six solid layers blended by opacity (a unit test checks the composite equals `skyAt()`).
- **The clock runs from a scene's start to the next present scene's start**, so skipped scenes fold into the previous one and the clock never jumps.
- **The dawn segment always exists.** With the candle off it becomes a 200 svh text-free "dawn bridge" (no text between `predawn` and `rose`).
- **A candle tap drives the scroll** (to the flame-out point, 1 s dark, 6 s into the garden), so scroll is still the only thing that moves time; any touch, wheel or key cancels it (`auto-sunrise.js` capture listeners + `lenis.reset()`).
- **Demo variants** at `/w/demo/[variant]`, all made up, so every test case runs without a database. `locked` takes `?at=<ms>` (demo only). Unknown variants return 200 with the not-found UI and `noindex` (PPR has streamed the shell).
- **Live preview runs in an iframe** (`/admin/preview`, postMessage, same origin), because the wish owns the window's scroll.
- **One admin per deployment.** Edit URLs use the Mongo `_id`, never the share slug.
- **Session:** cookie `bw_admin` = `{uid, sv, exp}` + HMAC, 30 days; `getAdmin()` checks the DB `sessionVersion`. Login failures in MongoDB with a TTL index. Every page, action and route checks the session itself. The cookie is always `secure` on Vercel.
- `birthDate` is a `YYYY-MM-DD` string. Field limits marked * in `docs/PRD.md` are our own choices.
- **Git (user's decision):** Claude runs `git add` and `git commit` on `main`, once per phase after approval; the user pushes. Use `git status` to see the branch.
- Gate lock is CSS (`html:has([data-gate="locked"])`) from the server HTML. One screen of hand-off between scenes, where time holds. Server time comes from `requestNow()`.
- **Demo photos:** 15 Unsplash-licence photos via Picsum, listed in `public/demo/CREDITS.md`. The demo reply number is an obviously fake `+00 00000 00000`.
- **The true bottom is the end of the story:** the last timeline ends at `min(h − stage, h − max(stage, lvh))`, so the clock reads 6:40 at the real bottom on phones.
- **Sound:** an original Web Audio music box (`src/lib/audio.js`), −18 dB in the dark second. iPhone silent switch: `navigator.audioSession.type = 'playback'`, else a silent looping `<audio>`. `new AudioContext()` must stay inside the tap.
- **Name stars:** `densityScale` keeps stars small enough to read (IoU ≥ 0.55); a faint drawn name behind. The outro end points are **reflected** into the frame, never clamped (clamping piled stars into edge columns).
- **Sun:** waits just under the bottom edge (halo only) until the garden hills arrive, then rises from behind the back hill (`horizonAt`, `HILL_AT_SUN` in `Story.jsx`) and climbs to 6:40; on portrait screens it stops 54% down.
- **Dawn cake:** the lit cake fades under a backlit silhouette, which stays (dropping 28 px) so the candle never ends on a blank cream screen.
- **Tests:** projects `unit`, `e2e`, `e2e-webkit`, `perf` (`npm run test:perf`), `admin`, `admin-webkit` (`npm run test:admin`, against `scripts/test-server.mjs`: in-memory MongoDB, fake uploads, random admin password). The 3210 story server runs with blank secrets (`NO_SECRETS`). Hook `window.__midnight`. `REVIEW=<label>` runs the opt-in review tour (`tests/e2e/review.spec.js`).
- **Reading model (Phase 3):** `src/lib/pacing.js` (one screen per 5 s, 24 characters a second + 0.5 s) gives the photo, lantern and letter plans. Only one reason is ever open. Every scene timeline is padded to duration 1.
- **Lantern lights belong to the sky** (`atmosphere.js`), so they reverse exactly. The first lantern's crown peeks in at 0%.
- **Photos:** nothing eager in the HTML; the first two start after the window `load` event, three more before the scene, three ahead of each print, so on slow data the gate opens at once. A print develops only once loaded. The first print peeks in at 0% (onUpdate ignores progress 0).
- **Letter:** SplitText lines with length-weighted ink; the lamp rises with the page where it hangs over it; a soft dusk shade, not a grey slab.
- **Joins:** whatever shows at a scene's 0% rides in with the stage during the hand-off.
- **Two copies per wish (Phase 4):** `content` (autosaved) and `live`. `updateTag` only on publish, update, unpublish and delete. Orphan uploads are destroyed after each change.
- **Site address:** `publicSiteUrl()` (`src/lib/site-url.js`): `NEXT_PUBLIC_SITE_URL`, unless missing or localhost on Vercel, then `https://` + `VERCEL_PROJECT_PRODUCTION_URL`. It feeds `metadataBase` and the admin share links.
- **Link preview:** one static card `src/app/opengraph-image.jpg` (36 KB, `scripts/make-og-image.mjs`), never her data. `w/layout.js` repeats it explicitly. robots.txt allows `/w/` (WhatsApp must fetch it); noindex is in the meta tag and the `X-Robots-Tag` header.
- **Headers** (`next.config.mjs`): nosniff, frame SAMEORIGIN + `frame-ancestors 'self'` (preview iframe), `microphone=(self)`, HSTS. No COOP (Safari warns without COEP) and no full CSP (nonces would end Partial Prerendering). Browsers warn about unknown Permissions-Policy features (`browsing-topics`). DB pool `maxPoolSize: 10`, `minPoolSize: 0` for serverless.
- **Small pages** (home, locked, not-found, error) share `NightBackdrop` + `night.css`. The locked tap star is CSS.
- **CSS loops pause out of sight** (`data-offscreen` from `SceneSection`, `data-lit` on sky lanterns): Phase 3's endless lantern/lamp loops ran during every scene and made the name 33 ms a frame at 4x CPU; paused, it is back to Phase 2 (17 ms).

## Known problems and watch-outs

- npm warns about a peer conflict: `eslint-plugin-react` wants ESLint ≤ 9, and we have ESLint 10. Lint runs.
- In-app browsers may block the mic; the mic needs HTTPS. "No mic here. Tap the flame instead." shows; tap always works.
- If Vercel's image optimisation quota becomes a problem, switch to a Cloudinary `loader` (ask first).
- The Stop hook uses `${CLAUDE_PROJECT_DIR}`; untested on Windows.
- Playwright cannot model the phone address bar, the iPhone silent switch or real in-app browsers. A real phone check is still needed.
- Playwright videos have no sound and are WebM. `node scripts/webm-to-mp4.mjs in.webm out.mp4` makes an H.264 MP4 (real time).
- The commit author email is the user's own git config (public on GitHub); GitHub's noreply address would hide it.

## Mistakes not to repeat

- Don't `cd` into subfolders in Bash. Use absolute paths.
- Never use `stagger` in a scene `fromTo`; use `addStagger` (a source test enforces it). Put `svgOrigin` / `transformOrigin` in both `from` and `to`.
- Lenis re-reads the page height 250 ms after a resize: call `lenis.resize()` before restoring her position.
- Call `contextSafe()` inside the event handler, not during render.
- WebKit: `scrollRestoration` is set in a `beforeInteractive` script; Safari scrolls before `resize` and rounds scroll targets down (`Math.ceil`); Tab skips buttons (`nextKey()`).
- Kill the old `next start` on port 3210 before rebuilding, or the tests hit the stale server.
- A Playwright `recordVideo` size must equal the viewport. `locator.click()` scrolls inside a sticky stage: tap with `page.mouse`.
- A CSS animation on `opacity` beats GSAP's inline opacity: tween a wrapper.
- React resets a form when its action finishes. Never build the story inside a `display:none` frame.
- Unlayered CSS beats Tailwind utilities: `admin.css` lives in `@layer components`.
- Server-rendered dates are built from numbers (`formatUnlock`). Move focus in a layout effect, never on a timer.
- `page.goto` waits for the `load` event, eager images included: test slow data with `waitUntil: "domcontentloaded"`.
- A child segment's `openGraph` or `twitter` replaces the root's whole object (shallow merge), the file-based image included.
- ScrollTrigger refreshes on window `load` and calls onUpdate at progress 0. `setState` straight in an effect fails lint: use a callback.
- An endless CSS animation runs even off screen (SVG ones on the main thread). Compare frame times against an older build at the same moment (`git archive` to a scratch folder) before blaming the machine.
- Six Playwright workers make story tests flaky (each runs about 2x slower); use four. Key presses every 40 ms jam WebKit's animated key scrolling: wait for each scroll to settle. Wish slugs must be 12 URL-safe characters, or the page is not-found before the database is asked.

## Phase 5 status and next steps

- Final checks (23 Dec 2026): `npm run check` passes; unit + story 296 passed (75 + 221; Phase 4's 262 was the same scope, all 263 of its tests still exist; 11 skipped: the opt-in review tour and the Chromium-only mic test in WebKit); admin 51 passed. Perf after the off-screen pause: name median 17 ms in 6 of 6 runs; 5 of 6 runs passed (one failed p95 limits in every scene while other apps loaded the machine). 15 phone photos on slow 4G + 4x CPU: LCP 1,048 ms, CLS 0, gate open 787 ms.
- Next: nothing planned. The user runs `npm run create-admin`, deploys and checks real phones.
