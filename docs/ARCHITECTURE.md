# ARCHITECTURE: how it fits together

Stack (fixed): Next.js 16 App Router (JavaScript only) with Cache Components and Partial Prefetching on, Tailwind CSS v4, GSAP (ScrollTrigger, SplitText, DrawSVG, Flip) with `@gsap/react`, Lenis, Canvas 2D, MongoDB with Mongoose, Cloudinary, zod, Playwright.

Rule homes: code style and git in `.claude/rules/general.md`; animation in `.claude/rules/animation.md`; data and security in `.claude/rules/data-security.md`. This file describes structure and flows only.

## 1. Folder tree (target)

```text
src/
  app/
    layout.js                 fonts (Rozha One, Mukta, Kalam), <html>, base metadata
    globals.css               @theme tokens (docs/DESIGN.md), base styles, Lenis CSS; imports
                              scenes.css, photo-line.css, lightbox.css, lanterns.css and letter.css
    page.js                   /  landing: the idea, "see the demo", "create a wish"
    not-found.js              shared "not found" (also used for drafts and unpublished wishes)
    robots.js                 disallow /w/ and /create
    w/
      layout.js               noindex/nofollow, generic title "Something is waiting for you"
      opengraph-image.js      static generated night-sky preview (no wish data)
      demo/page.js            /w/demo (no database, no keys)
      demo/[variant]/page.js  /w/demo/hindi, /long-name, /one-photo, /fifteen-photos, /empty, /locked,
                              /age-hidden, /older, /theme-rose, /theme-jasmine, /no-reply,
                              /two-photos, /no-captions, /long-reasons, /short-letter,
                              /long-letter, /sender-start, /sender-never, …
      [slug]/page.js          /w/[slug]
    create/
      layout.js               noindex; shows SetupMessage when env vars are missing
      page.js                 passcode form, or the wish list plus a new-wish form
      [id]/page.js            edit, publish, unpublish, delete (id = Mongo _id, not the slug)
      preview/page.js         iframe target for the live preview (receives data by postMessage)
    api/upload/sign/route.js  POST: signs a Cloudinary upload (session required)
  actions/
    auth.js                   login (rate-limited), logout
    wishes.js                 createDraft, saveDraft, publish, unpublish, deleteWish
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
    creator/                  CreatorForm, steps/ (Her, Photos, Reasons, Letter, Finish),
                              PhotoUploader, LivePreview, PasscodeForm, SetupMessage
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
    env.js                    server-only: which env vars are missing
    db.js                     server-only: cached Mongoose connection on globalThis
    wishes.js                 server-only: getWishBySlug (cached), creator reads, toPlain
    session.js                server-only: sign/verify cookie, requireCreator, isCreator
    cloudinary.js             server-only: sign params, verify assets, destroy
  models/
    Wish.js, LoginAttempt.js
public/demo/                  free-licence demo photos (JPEG) and CREDITS.md
scripts/check.mjs             npm run check
scripts/webm-to-mp4.mjs       turns a Playwright WebM recording into an MP4 (uses the installed Google Chrome)
tests/                        Playwright: unit/ (pure lib) and e2e/ (Chromium and WebKit; the
                              screenshot tours, showcase video and the 4x CPU `perf` project,
                              which runs alone after the others, are Chromium only)
```

## 2. Routes

| Route | Rendering | Data | Notes |
| :- | :- | :- | :- |
| `/` | static | none | Links to `/w/demo` and `/create` |
| `/w/demo` | static shell + request-time unlock check | `demo-wish.js` | Works with no env vars |
| `/w/demo/[variant]` | `generateStaticParams` over the variants | `demo-variants.js` | Test cases; `locked` has `unlockAt` far in the future |
| `/w/[slug]` | static shell, wish streams behind `<Suspense>` | MongoDB (cached) | Drafts only for the creator; else `notFound()` |
| `/create` | shell + session read behind `<Suspense>` | MongoDB (uncached) | Setup message if env vars are missing |
| `/create/[id]` | same | MongoDB (uncached) | Edit, publish, unpublish, delete |
| `/create/preview` | client-only | postMessage from the parent | Same origin only |
| `/api/upload/sign` | Route Handler, `POST` | none | Session first, then zod |

`/w/demo` and `/w/demo/[variant]` are static segments, so they win over `[slug]`. A `nanoid(12)` slug can never be `demo`.

## 3. Server and client boundaries

- **Server only** (`import "server-only"`): `lib/db.js`, `lib/wishes.js`, `lib/session.js`, `lib/cloudinary.js`, `lib/env.js`, `models/*`, `actions/*`, the sign route.
- **Shared, pure** (no secrets, no DOM): `lib/schema.js`, `lib/story.js`, `lib/public-wish.js`, `data/*`.
- **Client** (`'use client'`): `WishExperience` and everything it renders, `Locked`, the creator form, `lib/gsap.js`, `lib/audio.js`, `lib/particles.js`.
- **The only wish data that crosses to the browser is a `PublicWish`**, built by `buildPublicWish()`: resolved text (defaults filled in), `age` or null, `flowerCount`, `sender` `{ name, at }`, photos without `publicId`, reasons, letter, final message, music `{ kind, url }`, reply `{ number, text }` or null, theme, and the list of present scenes. No `_id`, `publicId`, timestamps or status.

## 4. Data model

```js
// models/Wish.js (Mongoose); field rules in docs/PRD.md §4
{
  slug: { type: String, unique: true, index: true },      // nanoid(12)
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  name, nickname, relationship, birthDate /* 'YYYY-MM-DD' string */, showAge,
  senderName, revealSender, gateLine,
  photos: [{ url, publicId, width, height, caption, date, focalPoint: { x, y } }],
  reasons: [String], letter, finalMessage,
  music: { kind, url, publicId, bytes },
  replyWhatsApp, unlockAt /* Date (UTC) | null */, unlockTimeZone /* default 'Asia/Kolkata' */,
  theme, scenes: { photos, lanterns, letter, candle },
  publishedAt,
}  // timestamps: true

// models/LoginAttempt.js
{ key /* sha256(ip + SESSION_SECRET) */, count, expiresAt /* TTL index, 15 min */ }
```

`birthDate` is a plain date string so no time zone can shift it by a day.

## 5. Unlock flow (the surprise must not leak)

1. `w/[slug]/page.js` is not async. It renders `<Suspense fallback={<NightShell />}><WishPage params={params} /></Suspense>`. The fallback (an empty night sky) is the static shell.
2. `WishPage` (server): `await params` → `await connection()` → `getWishBySlug(slug)` → missing → `notFound()`. Draft → `isCreator()` or `notFound()`.
3. `now = Date.now()`. If `unlockAt` is set and `now < unlockAt`, render only `<Locked unlockAt={iso} serverNow={now} />`. Nothing else from the wish is rendered or passed as props, so nothing is in the HTML or the RSC payload.
4. Otherwise render `<WishExperience wish={buildPublicWish(wish, now)} />`.
5. `Locked` runs the countdown with `offset = serverNow − Date.now()` (the phone's clock may be wrong). At zero it calls `router.refresh()`; if the server still says locked, it retries after 5 s.
6. Metadata and the OG image for `/w/*` are static and generic, and never read the database.
7. Proof (acceptance item 25): fetch `/w/demo/locked` and search the HTML for the demo name.

## 6. Caching

- `getWishBySlug(slug)`: `'use cache'`, `cacheLife('hours')`, `cacheTag('wish:' + slug)`, `.lean()`, then `toPlain()` (`_id` → string, Dates → ISO strings). Returns the plain object, or `null` when missing (thrown errors lose their type across the cache boundary).
- Server actions call `updateTag('wish:' + slug)` after every save, publish, unpublish and delete (`updateTag` works only in Server Actions).
- Creator reads (`/create`, `/create/[id]`) are uncached, behind `<Suspense>`, so the editor always sees fresh data.
- On serverless the runtime `use cache` store is per instance and short-lived. Correctness relies on the tags, not on hit rate.
- `Date.now()` is only read after `connection()`, never inside a cached function.

## 7. Creator session and actions

- Cookie `bw_session` = `base64url(payload).base64url(HMAC-SHA256(payload, SESSION_SECRET))`, payload `{ v: 1, exp }`. Set as `httpOnly`, `secure` in production, `sameSite: 'lax'`, `path: '/'`, 30 days. Verified with `timingSafeEqual`. Uses `node:crypto`, with no session library.
- `login(passcode)`: check `LoginAttempt` first (5 failures per 15 min per hashed IP), compare SHA-256 digests with `timingSafeEqual`, then set the cookie.
- Every action: `await requireCreator()` → zod `safeParse` → database write → `updateTag` → return `{ ok, data | errors }` (expected failures are returned, not thrown).
- Autosave: the form debounces 800 ms. The first change calls `createDraft` and then `router.replace('/create/' + id)`.

## 8. Upload flow (Cloudinary, signed, direct from the browser)

1. **Prepare in the browser:** check type and size. Decode with `createImageBitmap`. For HEIC, decode natively where the browser can (Safari); otherwise upload the original HEIC (≤ 10 MB) and let Cloudinary convert it on delivery. Resize to at most 2560 px on the long edge and encode as JPEG at quality 0.85.
2. **Sign:** `POST /api/upload/sign` with `{ kind: 'photo' | 'music', wishId }`. The route checks the session, validates with zod, and signs only a fixed set: `timestamp`, our folder `birthday-wish/<wishId>`, and the allowed formats (photo: jpg, png, webp, heic; music: mp3). It never signs parameters sent by the client.
3. **Upload** straight to `https://api.cloudinary.com/v1_1/<cloud>/<image|video>/upload` (Cloudinary stores audio as `video`), using XHR for progress.
4. **Save:** the form stores `{ url, publicId, width, height }`. On save, the server checks the URL host and folder, and verifies new assets with the Admin API (exists, in our folder, format, `bytes` ≤ 10 MB for photos and ≤ 8 MB for MP3).
5. **Clean up:** photos removed from a wish are destroyed on save. `deleteWish` destroys every photo, the music and the folder.
6. **Delivery:** `next/image` with `remotePatterns` for `res.cloudinary.com/<cloud>/image/upload/**`. The first two prints use `preload` (the `priority` prop is deprecated in Next 16), the rest are lazy. Cropping uses `object-position` from `focalPoint`. Demo photos are local JPEGs in `public/demo/` and go through the same optimiser; every print sets `sizes` so phones never fetch the 1600 px original.

Exact Cloudinary parameter names (`folder` versus `asset_folder`, size limits) are checked against the current Cloudinary docs in Phase 4.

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
- The text colour is a CSS variable `--fg` on the story root: light, then transparent during the text-free window, then dark.
- **Gate lock:** the story root renders `data-gate="locked"` from the server, and CSS `html:has([data-gate="locked"])` hides overflow before any JavaScript runs (overflow on the root element does not break sticky). `lenis.stop()` runs until the tap. `history.scrollRestoration = 'manual'` is stored on the history entry, and the story scrolls to the top before its first paint, so a reload starts cleanly at the gate. The server HTML already carries the 11:59 sky and clock, so nothing flashes.
- **Next 16 Activity:** with Cache Components, a page you navigate away from stays mounted but hidden, and its effects are cleaned up. All GSAP, Lenis, audio and canvas work must start in effects (`useGSAP`) and stop in their cleanup.
- **Live preview:** `/create/preview` renders `WishExperience` in an iframe (its own window, scroll and ScrollTriggers). The form posts a `PublicWish` built with `buildPublicWish()`, debounced 400 ms, with `targetOrigin = location.origin`. The iframe checks `event.origin`.

## 10. Environment variables

| Name | Secret | Used by | Needed for |
| :- | :- | :- | :- |
| `MONGODB_URI` | yes | `lib/db.js` | `/create`, `/w/[slug]` |
| `CREATOR_PASSCODE` | yes | `actions/auth.js` | `/create` |
| `SESSION_SECRET` | yes (≥ 32 random chars) | `lib/session.js` | `/create`, drafts |
| `CLOUDINARY_CLOUD_NAME` | no, server-read | `lib/cloudinary.js`, `next.config.mjs` (`remotePatterns`) | uploads, photos |
| `CLOUDINARY_API_KEY` | no (sent with signed uploads) | `lib/cloudinary.js` | uploads |
| `CLOUDINARY_API_SECRET` | yes | `lib/cloudinary.js` | signing, deletes |
| `NEXT_PUBLIC_SITE_URL` | no | share links, `metadataBase` | links and previews |

`/w/demo` needs none of them. `lib/env.js` reports the missing ones by name to `SetupMessage`. Values live only in `.env.local` (git-ignored); `.env.example` lists the names.

## 11. Checks and tests

- `npm run check` (`scripts/check.mjs`, Node, cross-platform): ESLint, then fail on any `.ts`, `.tsx`, `.mts` or `.cts` file in `src/`, then `next build`.
- Stop hook (`.claude/hooks/lint-on-stop.mjs`): runs ESLint and blocks Claude from finishing while it fails.
- Playwright, one config (`playwright.config.mjs`) with two projects:
  - `unit` (`tests/unit`, no browser): story time, sky, clock, public wish, and source rules (no `vh` units, no `dangerouslySetInnerHTML`).
  - `e2e` (`tests/e2e`) against `next start`: reverse scrolling, reload, rotation and resize, skipped scenes, reduced motion, the locked page source, sideways overflow, console errors, and screenshots of each scene at 0, 50 and 100% at 360×800, 390×844, 768×1024 and 1440×900 into `screenshots/` (git-ignored).
- `window.__midnight` is a small read-only test hook (story snapshot and scene positions). It exposes nothing beyond what the page already shows.
