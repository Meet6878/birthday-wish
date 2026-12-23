# ARCHITECTURE: how it fits together

Stack (fixed): Next.js 16 App Router (JavaScript only) with Cache Components and Partial Prefetching on, Tailwind CSS v4, GSAP (ScrollTrigger, SplitText, DrawSVG, Flip) with `@gsap/react`, Lenis, Canvas 2D, MongoDB with Mongoose, Cloudinary, zod, Playwright.

Rule homes: code style and git in `.claude/rules/general.md`; animation in `.claude/rules/animation.md`; data and security in `.claude/rules/data-security.md`. This file describes structure and flows only.

## 1. Folder tree (target)

```text
src/
  app/
    layout.js                 fonts (Rozha One, Mukta, Kalam), <html>, base metadata, metadataBase
                              from lib/site-url.js, Open Graph + Twitter card defaults
    globals.css               @theme tokens (docs/DESIGN.md), base styles, Lenis CSS; imports, in
                              story order: night.css (small pages), sky.css, gate.css, name.css,
                              photo-line.css, lightbox.css, lanterns.css, letter.css, candle.css,
                              garden.css (one file per scene, each with a header comment)
    page.js                   /  landing: the idea, "see the demo", "sign in" (admin)
    not-found.js              shared "not found" (also used for drafts and unpublished wishes)
    error.js                  unexpected errors outside the admin: the same night, "Try again"
    global-error.js           last resort when the root layout fails (own <html>, inline styles)
    opengraph-image.jpg       the link-preview card, 1200 x 630, ~40 KB (scripts/make-og-image.mjs),
    opengraph-image.alt.txt   with its alt text; never anything from a wish
    robots.js                 allow everything but /admin (previews need /w/; noindex keeps it out
                              of search results)
    w/
      layout.js               noindex/nofollow, generic title, description and preview card
                              ("Something is waiting for you"), named explicitly because a segment
                              with its own openGraph loses the root folder's card
      demo/page.js            /w/demo (no database, no keys)
      demo/[variant]/page.js  /w/demo/hindi, /long-name, /one-photo, /fifteen-photos, /empty, /locked,
                              /age-hidden, /older, /theme-rose, /theme-jasmine, /no-reply,
                              /two-photos, /no-captions, /long-reasons, /short-letter,
                              /long-letter, /sender-start, /sender-never, …
      [slug]/page.js          /w/[slug] (MongoDB; drafts only for the signed-in admin)
    admin/
      layout.js               noindex; SetupMessage when env vars are missing
      login/page.js           email + password form (no sign-up page exists)
      page.js                 dashboard: every wish, its status and actions
      wishes/[id]/page.js     the editor (id = Mongo _id, never the share slug)
      preview/page.js         iframe target for the live preview (receives data by postMessage)
      account/page.js         change password, sign out
    api/upload/sign/route.js  POST: signs a Cloudinary upload (admin session required)
    api/fake-media/[...path]/route.js  test-only stand-in for Cloudinary (404 unless MEDIA_FAKE_DIR)
  proxy.js                    optimistic redirect to /admin/login when the cookie is absent
  actions/
    auth.js                   login (rate-limited), logout, changePassword
    wishes.js                 createWish, createSampleWish, saveWish (autosave), publishWish,
                              updateLiveWish, unpublishWish, duplicateWish, deleteWish
  components/
    wish/                     WishPage (server), WishExperience and Story (client root), Sky with
                              StarField (drawn once) and the sun, StoryClock, SoundButton,
                              ParticleCanvas + particle-engine.js (one canvas, one ticker loop),
                              Words, auto-sunrise.js (candle tap → garden), test-hook.js,
                              SceneSection, useSceneTimeline (one scrubbed timeline per scene)
    scenes/                   Locked, Gate, NameInStars, PhotoLine, Lanterns, Letter, Candle, Garden;
                              helpers per scene in gate/ (FlipClock), name/ (useNameStars),
                              photos/ (Print, Lightbox, photo-timeline, line-geometry, swing),
                              lanterns/ (lantern-timeline), letter/ (letter-timeline),
                              candle/ (useBlowDetector, DawnBridge), garden/ (Field)
    art/                      shared SVG pieces: Cake (with flame and dawn silhouette), Flower
                              (marigold, rose, jasmine), Bulb, Peg, Lantern, DeskLamp
    admin/                    LoginForm, SetupMessage, Dashboard (WishCard, EmptyState),
                              editor/ (Editor, useAutosave, sections 1–8, photos/ uploader,
                              PreviewPane, SignedOutDialog), PreviewFrame (inside the iframe)
  data/
    demo-wish.js              made-up demo person, stock photos in public/demo/
    demo-variants.js          test variants derived from the demo (made-up data only)
    demo-texts.js             made-up long texts for tests: 10 × 140-character reasons, a
                              2,000-character letter, a 2-line letter, the Hindi demo
    default-copy.js           all default text, per relationship
    themes.js                 marigold, rose, jasmine: accent, ink, flower type
  lib/
    gsap.js                   the only GSAP import point; registers plugins once (client)
    story.js                  pure: present scenes, section heights, clock and sky mapping
    public-wish.js            pure: buildPublicWish(wish, nowMs), used by the server and the preview
    schema.js                 zod schemas shared by form and server
    atmosphere.js             pure: stars, sun rim and climb, music level, lantern lights in the
                              sky, all by story minute
    pacing.js                 pure: reading model and the middle scenes' plans (photo, lantern
                              and letter beats), which set their section heights
    sender.js                 pure: senderShownIn(wish, place), the revealSender rule
    format.js                 pure: photo dates ("12 March 2026")
    audio.js                  Web Audio music box, uploaded-track player, iPhone silent switch
                              (the mic blow detector is scenes/candle/useBlowDetector.js)
    particles.js              pure: name-in-stars planning (sampling, caps, readability, motion)
    garden.js                 pure: flower layout (rows, depth, bloom order)
    wish-content.js           pure: empty/sample content, publish checklist, status label,
                              which assets a wish uses (for clean-up)
    unlock-time.js            pure: local date + time + IANA zone ↔ UTC
    env.js                    server-only: which env vars are missing
    db.js                     server-only: cached Mongoose connection on globalThis
    wishes.js                 server-only: getWishBySlug (cached), admin reads, toPlain
    password.js               server-only: scrypt hash and verify (node:crypto)
    session.js                server-only: sign/verify cookie, getAdmin, requireAdmin
    rate-limit.js             server-only: login attempts per IP + email (MongoDB TTL)
    media.js                  server-only: sign, verify, copy and destroy uploads (Cloudinary,
                              or the local fake when MEDIA_FAKE_DIR is set by the test server)
  models/
    Wish.js, AdminUser.js, LoginAttempt.js
public/demo/                  free-licence demo photos (JPEG) and CREDITS.md
scripts/check.mjs             npm run check
scripts/check-env.mjs         npm run check:env: "set"/"missing" per name, then MongoDB and Cloudinary
scripts/create-admin.mjs      npm run create-admin: create the admin or reset the password
scripts/test-server.mjs       Playwright's server: in-memory MongoDB + fake media + next start
scripts/webm-to-mp4.mjs       turns a Playwright WebM recording into an MP4 (uses the installed Google Chrome)
tests/                        Playwright: unit/ (pure lib) and e2e/ (Chromium and WebKit; the
                              screenshot tours, showcase video and the 4x CPU `perf` project,
                              which runs alone after the others, are Chromium only)
```

## 2. Routes

| Route | Rendering | Data | Notes |
| :- | :- | :- | :- |
| `/` | static | none | Links to `/w/demo` and `/admin` |
| `/w/demo` | static shell + request-time unlock check | `demo-wish.js` | Works with no env vars |
| `/w/demo/[variant]` | `generateStaticParams` over the variants | `demo-variants.js` | Test cases; `locked` has `unlockAt` far in the future |
| `/w/[slug]` | static shell, wish streams behind `<Suspense>` | MongoDB (cached) | Visitors get the live copy; a draft only for the signed-in admin; else `notFound()` |
| `/admin/login` | shell + session read behind `<Suspense>` | none | Signed in already → `/admin` |
| `/admin` | same | MongoDB (uncached) | Setup message if env vars are missing |
| `/admin/wishes/[id]` | same | MongoDB (uncached) | The editor |
| `/admin/preview` | session check, then client-only | postMessage from the parent | Same origin only |
| `/admin/account` | same | MongoDB (uncached) | Change password, sign out |
| `/api/upload/sign` | Route Handler, `POST` | none | Session first (401), then zod |

Every `/admin` page checks the session on the server (`requireAdmin()` redirects to `/admin/login`). `proxy.js` only redirects early when the cookie is missing; it is never the protection.

`/w/demo` and `/w/demo/[variant]` are static segments, so they win over `[slug]`. A `nanoid(12)` slug can never be `demo`.

## 3. Server and client boundaries

- **Server only** (`import "server-only"`): `lib/db.js`, `lib/wishes.js`, `lib/session.js`, `lib/password.js`, `lib/rate-limit.js`, `lib/media.js`, `lib/env.js`, `models/*`, `actions/*`, the route handlers.
- **Shared, pure** (no secrets, no DOM): `lib/schema.js`, `lib/story.js`, `lib/public-wish.js`, `lib/wish-content.js`, `lib/unlock-time.js`, `data/*`.
- **Client** (`'use client'`): `WishExperience` and everything it renders, `Locked`, the admin forms and editor, `lib/gsap.js`, `lib/audio.js`, `lib/particles.js`.
- **The only wish data that crosses to the browser is a `PublicWish`**, built by `buildPublicWish()`: resolved text (defaults filled in), `age` or null, `flowerCount`, `sender` `{ name, at }`, photos without `publicId`, reasons, letter, final message, music `{ kind, url }`, reply `{ number, text }` or null, theme, and the list of present scenes. No `_id`, `publicId`, timestamps or status.

## 4. Data model

```js
// models/Wish.js (Mongoose); field rules in docs/PRD.md §4
{
  slug: { type: String, unique: true, index: true },      // nanoid(12)
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  content: WishContent,        // the working copy: the editor autosaves here
  live: WishContent | null,    // what visitors see; written only by publish and "Update live wish"
  publishedAt, liveUpdatedAt, editedAt /* last change to content */,
}  // timestamps: true

// WishContent (one sub-schema, used twice)
{
  name, nickname, relationship,
  ageMode /* 'birthDate' | 'typed' | 'hidden' */, birthDate /* 'YYYY-MM-DD' */, ageYears,
  senderName, revealSender, gateLine,
  texts: { happyBirthday, candlePrompt, flowersLine, letterGreeting, replyText }, // '' = default
  photos: [{ url, publicId, width, height, caption, date, focalPoint: { x, y } }],
  reasons: [String], letter, finalMessage,
  music: { kind, url, publicId, bytes },
  replyWhatsApp, unlockAt /* Date (UTC) | null */, unlockTimeZone /* default 'Asia/Kolkata' */,
  theme, scenes: { photos, lanterns, letter, candle },
}

// models/AdminUser.js (created only by `npm run create-admin`)
{ email /* unique, lower case */, passwordHash /* scrypt$N$r$p$salt$hash */, sessionVersion, timestamps }

// models/LoginAttempt.js
{ key /* sha256(scope + ip [+ email] + SESSION_SECRET) */, count, expiresAt /* TTL index, 15 min */ }
```

`birthDate` is a plain date string so no time zone can shift it by a day. Dashboard status: **draft** (no live copy), **scheduled** (live, unlock time in the future), **live**; plus "changes not live yet" when `editedAt > liveUpdatedAt`.

## 5. Unlock flow (the surprise must not leak)

1. `w/[slug]/page.js` is not async. It renders `<Suspense fallback={<NightShell />}><WishPage params={params} /></Suspense>`. The fallback (an empty night sky) is the static shell.
2. `WishPage` (server): `await params` → `await connection()` → `getWishBySlug(slug)` → missing → `notFound()`. Published → render the `live` copy. Draft → the signed-in admin sees the working copy (`getAdmin()`, uncached); everyone else `notFound()`. Database down → a gentle "couldn't load, try again" page.
3. `now = Date.now()`. If `unlockAt` is set and `now < unlockAt`, render only `<Locked unlockAt={iso} serverNow={now} />`. Nothing else from the wish is rendered or passed as props, so nothing is in the HTML or the RSC payload.
4. Otherwise render `<WishExperience wish={buildPublicWish(wish, now)} />`.
5. `Locked` runs the countdown with `offset = serverNow − Date.now()` (the phone's clock may be wrong). At zero it calls `router.refresh()`; if the server still says locked, it retries after 5 s.
6. Metadata and the OG image for `/w/*` are static and generic, and never read the database. Wish pages carry `noindex, nofollow` twice: the robots meta tag and an `X-Robots-Tag` header (`next.config.mjs`). `robots.txt` lets crawlers in, so preview bots can read the tags and search engines can see the noindex.
7. Proof (acceptance item 25): fetch `/w/demo/locked` and search the HTML for the demo name.

## 6. Caching

- `getWishBySlug(slug)`: `'use cache'`, `cacheLife('hours')`, `cacheTag('wish:' + slug)`, `.lean()`, then `toPlain()` (`_id` → string, Dates → ISO strings). Returns the plain object, or `null` when missing (thrown errors lose their type across the cache boundary).
- Server actions call `updateTag('wish:' + slug)` after every publish, update live, unpublish and delete (`updateTag` works only in Server Actions). Autosaves skip it: they never change the cached part.
- `getWishBySlug` caches only the public part: slug, status and the `live` copy (never the working copy). Drafts are read uncached for the admin.
- Admin reads (`/admin`, `/admin/wishes/[id]`) are uncached, behind `<Suspense>`, so the editor always sees fresh data.
- On serverless the runtime `use cache` store is per instance and short-lived. Correctness relies on the tags, not on hit rate.
- `Date.now()` is only read after `connection()`, never inside a cached function.

## 7. Admin user, session and actions

- **One admin user**, created or reset only with `npm run create-admin` (terminal prompt, hidden password, at least 10 characters). No sign-up page, no default email or password anywhere.
- **Password:** `scrypt` from `node:crypto` with a random 16-byte salt, stored as `scrypt$N$r$p$salt$hash`, compared with `timingSafeEqual`. A wrong email still runs one scrypt against a dummy hash, so both failures take the same time and show the same message.
- **Cookie** `bw_admin` = `base64url(payload).base64url(HMAC-SHA256(payload, SESSION_SECRET))`, payload `{ uid, sv, exp }`. `httpOnly`, `secure` (always on Vercel; elsewhere from `x-forwarded-proto`, else in production), `sameSite: 'lax'`, `path: '/'`, 30 days. `getAdmin()` verifies the HMAC and expiry, then loads the user and checks `sv === sessionVersion`. Changing the password (or resetting it in the terminal) bumps `sessionVersion`, which signs out every other device; this device gets a fresh cookie.
- **Login limits:** 5 failures per 15 minutes for one IP + email, and 30 per IP, counted in `LoginAttempt` (TTL index). The IP is the first `x-forwarded-for` entry (set by the host on Vercel).
- **Every action:** `getAdmin()` → signed out returns `{ ok: false, error: 'signed-out' }` (the editor keeps her text and asks to sign in again) → zod `safeParse` → database write → `updateTag('wish:' + slug)` → `{ ok, data | errors }`.
- **Autosave:** the editor debounces 800 ms and sends the whole working copy (`saveWish`). Saving never touches `live`. Publishing copies `content` to `live`; on a live wish, "Update live wish" does the same. Unpublish clears `live`.
- **Assets in use** = photos and music of `content` ∪ `live`. After each save, update, unpublish and delete, assets that were in use before and are not now are destroyed (demo photos under `/demo/` never are). Duplicating a wish copies its uploads into the new wish's folder, so deleting one never breaks the other.

## 8. Upload flow (Cloudinary, signed, direct from the browser)

1. **Prepare in the browser:** check type and size. Decode with `createImageBitmap`. For HEIC, decode natively where the browser can (Safari); otherwise upload the original HEIC (≤ 10 MB) and let Cloudinary convert it on delivery. Resize to at most 2560 px on the long edge and encode as JPEG at quality 0.85.
2. **Sign:** `POST /api/upload/sign` with `{ kind: 'photo' | 'music', wishId }`. The route checks the session (401 without one), validates with zod, checks the wish exists, and signs only a fixed set: `timestamp`, the allowed formats (photo: jpg, png, webp, heic; music: mp3) and our place `birthday-wish/<wishId>`. Cloudinary's folder mode decides the name: in **dynamic** mode `asset_folder` and `public_id_prefix` (the `folder` parameter is legacy there), in **fixed** mode `folder`. The mode is read once with the Admin API `config` call. Either way every public ID starts with `birthday-wish/<wishId>/`. It never signs parameters sent by the client.
3. **Upload** straight to the `uploadUrl` the route returns (`https://api.cloudinary.com/v1_1/<cloud>/<image|video>/upload`; Cloudinary stores audio as `video`), using XHR for progress, retry and a stall timeout.
4. **Save:** the form stores `{ url, publicId, width, height }`. On save, the server checks the URL host and that the public ID is in this wish's place, and verifies new assets with the Admin API (exists, format, `bytes` ≤ 10 MB for photos and ≤ 8 MB for MP3). `/demo/*.jpg` photos from the demo library are allowed as they are (used by "Start from sample").
5. **Clean up:** see "Assets in use" in §7. `deleteWish` also deletes everything under the prefix and the folder.
6. **Tests never reach Cloudinary:** `scripts/test-server.mjs` sets `MEDIA_FAKE_DIR`, and `lib/media.js` then signs uploads to `/api/fake-media/upload`, stores files in that temporary folder and serves them back. The route answers 404 when the variable is not set.
7. **Delivery:** `next/image` with `remotePatterns` for `res.cloudinary.com/<cloud>/image/upload/**`, `deviceSizes` capped at 2560 (the upload size) and `minimumCacheTTL` 31 days (photo addresses never change their content). No photo is in the page's HTML as eager or preloaded: the first two prints switch to eager after the window `load` event, three more one screen before the scene, then three ahead of each print, so on slow data photos never compete with the scripts the gate needs. Cropping uses `object-position` from `focalPoint`. Demo photos are local JPEGs in `public/demo/` and go through the same optimiser; every print sets `sizes` so phones never fetch the 1600 px original.

## 9. Animation layers

One client root, `WishExperience`, owns Lenis, the story ScrollTrigger and four layers:

| z | Layer | What | Driven by |
| :- | :- | :- | :- |
| 0 | **Sky** | Fixed, `100lvh` tall. A stack of six solid layers (one per colour stop) whose opacities blend the top colour; the same stack under a bottom mask for the horizon; a faint night-glow overlay. Later: static star field and sun | One ScrollTrigger over the whole story → story minute → `skyLayers(minute)` (opacity only) |
| 10 | **Particles** | One fixed `<canvas>`, pixel ratio ≤ 2, one loop on `gsap.ticker` | Locked twinkles, gate sparks, name stars. Runs only while one of those is visible and the tab is visible |
| 20 | **Scenes** | One `<section>` per present scene (height from `story.js`) with a `sticky top-0 h-svh` stage | One scrubbed timeline per scene, scoped with `useGSAP` |
| 30 | **Interface** | Story clock, sound button, scroll hint, lightbox | Story minute (clock), audio state |

- `story.js` turns the `PublicWish` into the present scenes with `{ id, heightSvh, keys }` (keys map local progress to story minutes). It also provides `minuteAt(y, metrics)`, `positionAt` and `scrollForPosition` (scene plus local progress, used to keep her in place across resizes), `skyAt(minute)` (top and horizon colours), `skyLayers(minute)` (layer opacities), `textModeAt(minute)` and `formatClock`. It is pure and unit-tested.
- **Metrics** come from the DOM on every ScrollTrigger refresh: each section's top, its active length (section height minus the sticky stage's height) and its hand-off length (one stage height). Each scene timeline uses the same active length (`end: () => '+=' + active`), so the clock, the sky and the scene always agree. The last scene ends where scrolling ends, measured with the largest viewport (the sky's `100lvh`), so a hidden address bar cannot leave the story short of 6:40. In reduced motion there is no sticky stage and no hand-off: a reading line slides from the top of the screen at the page top to the bottom at the page end (scroll scaled by scrollable ÷ total), so every section, the last included, is crossed completely.
- **Resize and rotation:** her position is tracked as `{ scene, local, handoff }`. It is frozen while a refresh is pending, then restored after ScrollTrigger re-measures (calling `lenis.resize()` first, because Lenis re-reads the page height 250 ms after a resize, later than ScrollTrigger's 200 ms refresh), so a rotation keeps her in the same scene at the same point. Address-bar changes cause no refresh (`ignoreMobileResize`, `svh` sections and a `100lvh` sky).
- Per-frame updates write CSS variables and text through refs or `gsap.quickSetter`, never React state.
- **CSS loops pause out of sight:** a scene more than half a screen off screen gets `data-offscreen` (an IntersectionObserver in `SceneSection`) and every CSS animation inside it pauses; the sky's lantern lights flicker only while lit (`data-lit`, set by the sky painter). The endless lantern, lamp and candle loops otherwise ran during every scene and pushed the name in stars from 17 to 33 ms a frame at 4x CPU. Nothing is marked before hydration.
- The text colour is a CSS variable `--fg` on the story root: light, then transparent during the text-free window, then dark.
- **Gate lock:** the story root renders `data-gate="locked"` from the server, and CSS `html:has([data-gate="locked"])` hides overflow before any JavaScript runs (overflow on the root element does not break sticky). `lenis.stop()` runs until the tap. `history.scrollRestoration = 'manual'` is stored on the history entry, and the story scrolls to the top before its first paint, so a reload starts cleanly at the gate. The server HTML already carries the 11:59 sky and clock, so nothing flashes.
- **Next 16 Activity:** with Cache Components, a page you navigate away from stays mounted but hidden, and its effects are cleaned up. All GSAP, Lenis, audio and canvas work must start in effects (`useGSAP`) and stop in their cleanup.
- **Live preview:** `/admin/preview` renders `WishExperience` in an iframe (its own window, scroll and ScrollTriggers), silent and never locked. The editor posts a `PublicWish` built with `buildPublicWish()`, debounced 400 ms, with `targetOrigin = location.origin`, and `{ type: 'jump', scene }` for the scene buttons. The iframe checks `event.origin`, remounts the story on each change and puts her back in the same scene.

## 10. Environment variables

| Name | Secret | Used by | Needed for |
| :- | :- | :- | :- |
| `MONGODB_URI` | yes | `lib/db.js` | `/admin`, `/w/[slug]` |
| `SESSION_SECRET` | yes (≥ 32 random chars) | `lib/session.js`, `lib/rate-limit.js` | `/admin`, drafts |
| `CLOUDINARY_CLOUD_NAME` | no, server-read | `lib/media.js`, `next.config.mjs` (`remotePatterns`) | uploads, photos |
| `CLOUDINARY_API_KEY` | no (sent with signed uploads) | `lib/media.js` | uploads |
| `CLOUDINARY_API_SECRET` | yes | `lib/media.js` | signing, deletes |
| `NEXT_PUBLIC_SITE_URL` | no | `lib/site-url.js`: share links, `metadataBase` | links and previews. Inlined at build. Missing, or `localhost` on Vercel → `https://` + `VERCEL_PROJECT_PRODUCTION_URL` (set by Vercel at build and runtime) |
| `MEDIA_FAKE_DIR` | test only | `lib/media.js` | set by `scripts/test-server.mjs`; never in production |

`/w/demo` needs none of them. The story tests' server (port 3210) runs with all five secrets set to empty strings (`NO_SECRETS` in `playwright.config.mjs`), so `.env.local` can never fill them in and the tests prove the demo needs none. `lib/env.js` reports the missing ones by name to `SetupMessage`. Values live only in `.env.local` (git-ignored); `.env.example` lists the names. `npm run check:env` loads `.env.local` and prints only "set" or "missing" per name, then "ok" or a plain reason for MongoDB and Cloudinary, never a value.

## 11. Checks and tests

- `npm run check` (`scripts/check.mjs`, Node, cross-platform): ESLint, then fail on any `.ts`, `.tsx`, `.mts` or `.cts` file in `src/`, then `next build`.
- Stop hook (`.claude/hooks/lint-on-stop.mjs`): runs ESLint and blocks Claude from finishing while it fails.
- Playwright, one config (`playwright.config.mjs`). The admin projects (`admin`, `admin-webkit`) run against `scripts/test-server.mjs` on port 3211: an in-memory MongoDB (`mongodb-memory-server`, dev only), fake media and dummy secrets, so tests never touch the real database or Cloudinary. Main projects:
  - `unit` (`tests/unit`, no browser): story time, sky, clock, public wish, and source rules (no `vh` units, no `dangerouslySetInnerHTML`).
  - `e2e` (`tests/e2e`) against `next start`: reverse scrolling, reload, rotation and resize, skipped scenes, reduced motion, the locked page source, sideways overflow, console errors, and screenshots of each scene at 0, 50 and 100% at 360×800, 390×844, 768×1024 and 1440×900 into `screenshots/` (git-ignored).
- `window.__midnight` is a small read-only test hook (story snapshot and scene positions). It exposes nothing beyond what the page already shows.
- Phase 5 additions: `phones.spec.js` (photos held back 12 s: the gate still opens at once; four in-app browser user agents with the mic refused; keyboard alone to the last button; screen-reader structure), `link-preview.spec.js` (preview tags on every wish page, the card's size, robots.txt, security and noindex headers, and no browser warnings, which the shared helper does not catch), `tests/admin/speed.spec.js` (15 phone-sized photos through the real editor, then her visit as a Pixel 7 on slow 4G with a 4x slower CPU; Chromium only) and `review.spec.js` (opt-in with `REVIEW=<label>`: every scene at 0–100% in 10% steps on phone and desktop, contact sheets, the small pages, a reduced-motion pass).

## 12. Production (Vercel)

- **Headers** (`next.config.mjs`, every page): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN` plus CSP `frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'` (the admin preview iframe is same-origin, nobody else can frame a wish), `Permissions-Policy: microphone=(self), camera=(), geolocation=()` (the candle's mic keeps working), HSTS, no `X-Powered-By`. No `Cross-Origin-Opener-Policy`: without COEP (which would block photos) Safari warns about it on every navigation. No full script CSP: Next's inline scripts would need a per-request nonce, which disables the prerendered shells. `/w/*` and `/admin/*` also get `X-Robots-Tag: noindex, nofollow`.
- **Database:** one cached connection per function instance (`globalThis`), `maxPoolSize: 10`, `minPoolSize: 0`, `maxIdleTimeMS: 60 s`, `serverSelectionTimeoutMS: 8 s`, `bufferCommands: false`; a failed connect is forgotten so the next request retries. Atlas Network Access must allow `0.0.0.0/0` (Vercel has no fixed IPs).
- **Site address:** `lib/site-url.js` (unit-tested). Link previews need an absolute `https://` og:image, which `metadataBase` gives.
- **Images:** see §8, step 7. `CLOUDINARY_CLOUD_NAME` is read by `next.config.mjs` at build time, so changing it needs a redeploy (the README says so).
