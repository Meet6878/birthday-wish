# Build prompt: "Midnight to Sunrise", an animated birthday wish website

You are building a birthday surprise website. The creator fills in one form (name, photos, message and so on) and gets a private link to send to his crush or girlfriend. She opens it on her phone, usually from WhatsApp or Instagram, and scrolls through a cinematic animated story.

Be ambitious. This should feel hand-made by a motion designer, with every scene finished: empty states, error states, touch behaviour, sound and loading included.

## How to work

- Work in the phases at the end of this file. Finish one, show me proof that it works, update `docs/MEMORY.md`, then stop and wait for my OK.
- In Phase 0, scaffold the project and write the docs only. No feature code.
- If something is unclear and a wrong guess would be expensive, ask me. Otherwise pick the sensible option and record it in `docs/MEMORY.md`.
- Your knowledge of these libraries may be old. Read the installed docs in `node_modules/next/dist/docs/` before writing Next.js code, and use the GSAP skills before writing GSAP code.

## Repository and git

- This folder is a clone of https://github.com/Meet6878/birthday-wish (branch `main`). It starts empty apart from `docs/PROMPT.md`. Build in the root of this folder, not in a subfolder. If a Next.js app is already here, do not scaffold again.
- **You commit, I push with GitHub Desktop** (rule changed after Phase 0). You may run `git add` and `git commit` on the `main` branch, once at the end of each phase after I approve it. Never run `git push`, `git reset`, `git checkout`, `git stash` or `git rebase`, never create branches, and never change the remote. Reading with `git status`, `git diff` and `git log` is fine.
- At the end of every phase, propose a commit message: a **Summary** of up to 60 characters and a short **Description**. After I approve the phase, commit with it and show me `git log --stat -1` and `git status`.
- **The repository is public.** Never put real names, photos, phone numbers, letters, keys or passwords in any file that git tracks. The demo wish uses a made-up person. Real data lives only in MongoDB, Cloudinary and `.env.local`.
- Before you end a phase, run `git status --short` and tell me if anything is listed that should not be pushed.
- Right after scaffolding, add these lines to the end of `.gitignore`. The default file hides `.env.example` and does not hide the rest:

```text
!.env.example
.claude/settings.local.json
CLAUDE.local.md
/test-results/
/playwright-report/
/screenshots/
```

---

## 1. Tech stack (fixed)

| Need | Use |
| :- | :- |
| Framework | Next.js, latest stable, App Router, **JavaScript only** (`.js` / `.jsx`, no TypeScript files) |
| Styling | Tailwind CSS v4. Tokens live in `@theme` in `globals.css`; there is no `tailwind.config.js` |
| Scroll animation | `gsap` with ScrollTrigger, SplitText, DrawSVGPlugin and Flip. All are free and included in the `gsap` package |
| GSAP in React | `@gsap/react` (`useGSAP`) |
| Smooth scroll | `lenis` (`lenis/react`) |
| Particles | Plain Canvas 2D written by us. No Three.js |
| Database | MongoDB with `mongoose` |
| Photos | Cloudinary, signed uploads straight from the browser. MongoDB stores only the URL and details, never image data |
| Validation | `zod`, shared by the form and the server |
| Tests | `@playwright/test` |

Do not add another animation library, UI kit or state library. If you think one is needed, ask first.

### Setup commands

Run these in order. `create-next-app` refuses to run if `CLAUDE.md` or other loose files are already in the root folder, so scaffold **before** creating `CLAUDE.md`. The `docs/` folder is allowed to exist.

```bash
npx create-next-app@latest . --js --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
npm i gsap @gsap/react lenis mongoose zod cloudinary nanoid server-only
npm i -D @playwright/test
npx playwright install chromium
npx skills add greensock/gsap-skills --agent claude-code --skill '*' -y
```

---

## 2. The idea

**Her birthday begins at midnight, and scrolling moves time forward until sunrise.**

One sky sits behind the whole page. At the top it is 11:59 PM. At the bottom the sun is up. A small clock in the corner shows the story time and moves with the scroll. Every scene belongs to an hour of that night, and the light in each scene comes from something in it: stars, a string of bulbs, lanterns, a lamp, a candle, then the sun.

This is the one big idea. Protect it. If an effect does not belong to that night, leave it out.

### What I liked in my reference recording

I recorded two birthday-site ads. This is what they show, so you don't need the video:

- A tap on a heart, then a full-screen colour burst into "Happy Birthday"
- A tree that grows and fills with heart-shaped blossom next to her name and age
- A cake that builds layer by layer, then candles to blow out
- Balloons to pop, each one revealing "Reason no. 1, 2, 3..."
- Polaroid photos on a string of lights that you swipe through
- A letter that writes itself, then a final screen with a "say thanks" button

Keep the feeling: personal, playful, one surprise after another. Do **not** copy the scenes, layouts, text, colours or characters. Those sites move forward by tapping "next". Ours is driven by scroll.

### Technique references

Study these for technique only. If a page won't open, carry on without it.

- Sticky stage where scroll advances time: https://tympanus.net/codrops/2026/03/02/sticky-grid-scroll-building-a-scroll-driven-animated-grid/
- Drawing SVG paths on scroll: https://tympanus.net/codrops/2026/05/21/creating-scroll-driven-svg-map-animations-with-gsap
- Photo that expands to full screen with Flip: https://tympanus.net/codrops/2026/07/30/building-an-infinite-gsap-scroll-gallery-with-parallax-and-flip-transitions/
- Horizontal photo story for couples: https://www.awwwards.com/inspiration/love-stories-ruslan-slavniy
- Sky that changes with scroll: https://dev.to/toru/learning-gsap-with-a-day-to-night-scroll-animation-2j48

---

## 3. The scenes

| # | Story time | Scene | What happens | Touch or tap |
| :- | :- | :- | :- | :- |
| 0 | before the day | **Locked** | Only if an unlock time is set. A live countdown under a quiet starry sky. No name, photo or text from the wish is sent to the browser yet | Tapping the sky makes a star twinkle |
| 1 | 11:59 PM | **The gate** | A large clock reads 11:59 and the colon blinks. One line in the creator's words. Scroll is locked | One tap: the clock flips to 12:00, light spreads from the tap point, music starts, scroll unlocks |
| 2 | 12:00 AM | **Her name in stars** | Scattered stars gather to spell her name, hold, then drift apart as she scrolls on. "Happy birthday" appears below | Stars move gently away from her finger |
| 3 | 1:00 AM | **The photo line** | A horizontal journey along one string of bulbs. Photos hang from pegs like prints in a darkroom. Each starts blank and *develops* into full colour as it reaches the centre, and its bulb switches on. Prints swing with scroll speed | Tap a photo to open it full screen with its caption and date |
| 4 | 2:30 AM | **Lanterns** | Paper lanterns rise, one per reason. An opened lantern unrolls its message, then floats up and stays in the sky | Tap to open. Scrolling past also opens it |
| 5 | 4:00 AM | **The letter** | A folded page opens under lamp light. Ink appears line by line with her scroll, so she sets the reading speed | None. Let her read |
| 6 | 5:30 AM | **The candle** | A cake, one candle, everything else nearly dark. When the flame goes out there is one second of darkness, then the horizon starts to glow. **Her wish brings the sunrise.** If she tapped or blew, scroll the page slowly into scene 7 for her, so scroll stays the only thing that controls time | Tap or hold the flame, or use the optional "blow with mic" button |
| 7 | 6:10 AM | **Sunrise garden** | The sun comes up over a field. One flower opens for every year of her life, then the final message and the sender's name | Reply on WhatsApp, or watch again |

Scene 2 and the moment from scene 6 into scene 7 are the two peaks. Spend the most effort there and keep the scenes around them calmer.

Rules for every scene:

- **Never trap her.** Any tap interaction must also complete itself if she keeps scrolling. The gate is the only exception.
- Scrolling back up must reverse the scene cleanly.
- If a scene has no content (no reasons, or no letter), skip it and close the gap in the timeline and the clock.

---

## 4. What must be dynamic

Nothing personal may be hard-coded. Everything below comes from MongoDB and is edited in the creator form.

| Field | Details |
| :- | :- |
| `name` | Required, 1 to 40 characters, any language |
| `nickname` | Optional, used in the letter and the finale |
| `relationship` | `crush`, `girlfriend` or `friend`. Changes the default text only |
| `birthDate`, `showAge` | Used for her age and the number of flowers. If the age is hidden or not between 1 and 60, grow 24 flowers and never show a number *(changed in Phase 4: `ageMode` is `birthDate`, `typed` (`ageYears`) or `hidden`)* |
| `senderName`, `revealSender` | `start`, `end` or `never` |
| `gateLine` | One short line on the gate |
| `photos[]` | 1 to 15, each with `url`, `publicId`, `width`, `height`, `caption`, `date`, `focalPoint`. Drag to reorder |
| `reasons[]` | 0 to 10, up to 140 characters each |
| `letter` | Up to 2,000 characters. Keep the line breaks |
| `finalMessage` | Up to 200 characters |
| `music` | Built-in, uploaded MP3 (up to 8 MB), or none |
| `replyWhatsApp` | Optional number in international format, opened with a `wa.me` link and a pre-filled message |
| `unlockAt` | Optional date and time, plus time zone. Default zone `Asia/Kolkata` |
| `theme` | `marigold` (default), `rose` or `jasmine`. Changes the accent colour and flower type, not the sky |
| `scenes` | On or off for scenes 3 to 6 |
| `slug` | Random `nanoid(12)`. Never build it from her name |
| `status` | `draft` or `published` |

**Tone by relationship.** For `crush`, default text is light and warm with no pressure: small things he noticed, no "love", "mine" or "forever" unless he types it himself. For `girlfriend` it can be openly romantic. For `friend` it is funny and fond. Put all default text in `src/data/default-copy.js`.

---

## 5. Pages

- `/` : a short page that explains the idea, with buttons to see the demo and to create a wish
- `/create` : the creator form behind one passcode (`CREATOR_PASSCODE`). Steps: Her, Photos, Reasons, Letter, Finish. Saves a draft as he types. Has a phone-sized live preview, and at the end a copy-link button and a share-to-WhatsApp button
- `/create/[id]` : edit, unpublish or delete. Delete also removes the photos from Cloudinary *(changed in Phase 4 at the user's request: one admin user with email and password, created by `npm run create-admin`; the admin side lives at `/admin/login`, `/admin`, `/admin/wishes/[id]` and `/admin/preview`; see `docs/ARCHITECTURE.md`)*
- `/w/[slug]` : the wish itself
- `/w/demo` : a full demo from `src/data/demo-wish.js`. It must work with **no database and no keys**, so I can see the animations right away. Draw simple placeholder pictures as SVG for its photos *(changed in Phase 2 at the user's request: free-licence stock photos, see `public/demo/CREDITS.md`)*

If environment variables are missing, `/create` shows a friendly setup message that names them instead of crashing.

```bash
# .env.example
MONGODB_URI=
SESSION_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

---

## 6. Design direction

**Sky.** One gradient, driven by total scroll progress, through these stops:

| Time | Token | Colour |
| :- | :- | :- |
| 12 AM | `ink` | `#0C1226` |
| 2:30 AM | `deep` | `#1B2B4B` |
| 5:30 AM, until the candle is out | `predawn` | `#2C4163` |
| 5:50 AM | `rose` | `#C98A8F` |
| 6 AM | `peach` | `#F3B98D` |
| 6:10 AM | `morning` | `#FBE9C9` |

Bulbs, lamp and flame use `#F6A93B`. Text is `#F4EDE0` up to `predawn` and `#2A1E1A` from `rose` onwards. Between those two stops neither colour is readable on the sky, so show no text there. Body text stays at 4.5:1 contrast or better everywhere else.

**Fonts.** Load with `next/font/google`, with the `latin` and `devanagari` subsets so English and Hindi names both look right: **Rozha One** for her name and the big lines, **Mukta** for normal text, **Kalam** for the letter and captions.

**Feel.** Paper, ink, light and warm bulbs. Use slow, heavy easing for the sky and quick, light easing for small objects. Leave moments where nothing moves, so the next one lands.

**Avoid.** Pink and purple gradients, floating heart emoji, glass cards, glowing borders, emoji used as artwork, stock pictures, and every section fading up in the same way.

**Artwork.** Draw everything in code as SVG or canvas: string, bulbs, pegs, lanterns, cake, flame, flowers. No characters from films or brands.

---

## 7. Animation rules

1. Register plugins once in `src/lib/gsap.js` and import GSAP only from there.
2. Create all animation inside `useGSAP(() => {...}, { scope: ref })`. Wrap click handlers that animate in `contextSafe`.
3. Lenis: `<ReactLenis root options={{ autoRaf: false }}>`, driven by `gsap.ticker` with `lagSmoothing(0)`. Call `ScrollTrigger.update` on its scroll event. Leave touch scrolling native (`syncTouch` off).
4. Build each scene as a **tall section with a `sticky top-0 h-svh` stage inside**, plus one scrubbed timeline. Do not use ScrollTrigger `pin` unless sticky cannot do it.
5. Never put `overflow: hidden` or `overflow: auto` on a parent of a sticky stage, because it breaks sticky. Use `overflow-x: clip`.
6. Use `svh` units, not `vh`, and set `ScrollTrigger.config({ ignoreMobileResize: true })`. The phone address bar must not make scenes jump.
7. Animate only `transform`, `opacity`, `clip-path` and SVG stroke. Never width, height, top, left or large blurs.
8. The photo line measures its own width with function-based values and `invalidateOnRefresh: true`. Refresh ScrollTrigger after photos and fonts load.
9. SplitText: use `autoSplit: true` and create the animation inside `onSplit`. Split Latin text by character if you like, but split **Hindi and other non-Latin text by word only**, because splitting characters breaks the joined line on top.
10. Name in stars: draw the name to an offscreen canvas, sample its pixels and use those points as star targets. This works for any language. Shrink long names to fit. Limit to about 700 stars on phones and 1,600 on desktop.
11. Use one shared canvas loop for all particles. Stop it when the tab is hidden or no particle scene is visible. Limit pixel ratio to 2.
12. `prefers-reduced-motion`: use `gsap.matchMedia()`. Turn off Lenis, scrubbing and particles, and show each scene as a still, complete picture with simple fades. All content and buttons must still be there.

---

## 8. Phone, sound and sharing

- Design at 360 px wide first, then adapt to 390, 768, 1024, 1440 and phone landscape. Use the extra desktop space properly. Don't show a phone-width column in the middle.
- It must work inside the WhatsApp and Instagram in-app browsers, on iPhone Safari, and on a mid-range Android.
- Touch targets are at least 44 px. Respect safe areas (`env(safe-area-inset-*)`).
- **Sound** starts only from the gate tap. The mute button is always visible. The built-in track is a simple original music-box loop made with the Web Audio API, so there are no copyright problems. Pause it when the tab is hidden.
- **Mic** is optional. Ask only after she taps "blow with mic". Never record or upload audio, and stop the mic when the candle is out. If it is refused or missing, tapping the flame does the same thing.
- **Link preview** for WhatsApp: a title like "Something is waiting for you" and a generated night-sky image. Never her photos or the message, so the surprise is safe.
- Load the first two photos early and the rest lazily, through `next/image` with Cloudinary in `remotePatterns`. Keep each photo's own shape and crop around `focalPoint`.

---

## 9. Data and security rules

- New Next.js projects have **Cache Components on**. Keep it on. Await `params` and read the database inside a component wrapped in `<Suspense>`, or the build fails.
- Read a wish with a `'use cache'` function plus `cacheTag('wish:' + slug)`, and call `updateTag` after every save, publish and delete. Return plain objects from it (`.lean()` and then serialise), never Mongoose documents.
- **The unlock time is checked on the server.** Call `await connection()`, compare the time, and if it is too early send only the locked state and `unlockAt`. Her name, photos and letter must not appear anywhere in the page source before then. When the countdown ends, refresh the route.
- Reuse one Mongoose connection stored on `globalThis`, and use `mongoose.models.Wish || mongoose.model(...)`.
- Files that use secrets start with `import "server-only"`. Only `NEXT_PUBLIC_*` values may reach the browser.
- Every server action and the upload-signing route must check the creator session first (signed, `httpOnly`, `sameSite=lax` cookie), then validate with zod. Limit passcode attempts. *(Phase 4: email + password login attempts.)*
- Sign only the upload settings we allow: our folder, images up to 10 MB, and one MP3 up to 8 MB. Shrink photos in the browser before upload, and handle HEIC files from iPhones.
- Render all user text as plain text. Never use `dangerouslySetInnerHTML`.
- Wish pages are `noindex, nofollow`, and drafts are visible only to the creator.

---

## 10. Project docs to create (Phase 0)

| File | Purpose | Notes |
| :- | :- | :- |
| `CLAUDE.md` | What you read every session | **Under 100 lines.** First line `@AGENTS.md`, because Next.js generates that file and Claude Code skips it once a `CLAUDE.md` exists. Then `@docs/MEMORY.md`, commands, folder map, the hard rules, and when to read each doc below. Write the other doc paths in backticks so they are not loaded every time |
| `docs/PRD.md` | What we build and why | Two users (creator and birthday girl), user stories, scene list, all fields with limits, edge cases, out of scope, and a numbered acceptance checklist |
| `docs/ARCHITECTURE.md` | How it fits together | Folder tree, routes, server and client boundaries, data model, upload flow, unlock flow, caching, animation layers (sky, scene, particles, interface), environment variables |
| `docs/DESIGN.md` | How it looks and moves | Colour tokens, type scale, spacing, easing and duration tokens, and a **storyboard for each scene**: start state, what happens at 0, 25, 50, 75 and 100% of its scroll, phone version, reduced-motion version |
| `docs/MEMORY.md` | What we have decided and done | Current phase, decisions with reasons, known problems, mistakes not to repeat, next step. Keep it under 100 lines and remove old entries |
| `.claude/rules/general.md` | Rules for all code | JavaScript only, naming, file size, comments, error handling, and the git rules above |
| `.claude/rules/animation.md` | Section 7 as rules | Add `paths:` frontmatter for `src/components/**` and `src/lib/gsap.js`, so it loads only when needed |
| `.claude/rules/data-security.md` | Section 9 as rules | Add `paths:` for `src/app/**`, `src/lib/**`, `src/models/**` and `src/actions/**` |
| `.claude/settings.json` | Rules that must always hold | Deny reading `.env` and `.env.local`. Deny `git push`, `reset`, `checkout`, `stash`, `rebase`, branch creation and remote changes (`git add` and `git commit` are allowed since Phase 0). Add a `Stop` hook that runs lint and blocks when it fails. Check the current Claude Code docs for the exact format |

Don't repeat the same rule in several files. Give each rule one home and point to it.

Suggested structure:

```text
src/
  app/            routes, layout, globals.css
  actions/        server actions
  components/
    wish/         WishExperience, Sky, StoryClock, SoundButton, ParticleCanvas
    scenes/       Locked, Gate, NameInStars, PhotoLine, Lanterns, Letter, Candle, Garden
    creator/      form steps, photo uploader, preview
  data/           demo-wish.js, default-copy.js, themes.js
  lib/            gsap.js, db.js, wishes.js, cloudinary.js, session.js, schema.js, audio.js
  models/         Wish.js
tests/
```

---

## 11. Phases

**Phase 0: Plan.** Scaffold with the commands in section 1, then write every file in section 10. Show me a short summary, the scene storyboard, any questions and the commit message. **Stop.**

**Phase 1: Stage.** Sky, story clock, Lenis with GSAP, scene shell, demo data, and all eight scenes as plain placeholders at the correct scroll length. Proof: the sky and clock move correctly from top to bottom and back up. **Stop.**

**Phase 2: The two peaks.** Gate, name in stars, candle into sunrise, and garden, fully finished with sound. **Stop.**

**Phase 3: The middle.** Photo line, lanterns and letter, fully finished. **Stop.**

**Phase 4: Real data.** MongoDB, passcode, creator form, uploads, live preview, publish, unlock time, edit and delete. **Stop.** *(Became "Admin and real data": admin user, dashboard, full editor; see `docs/PRD.md` §2.)*

**Phase 5: Polish.** Reduced motion, speed, link preview, all sizes, in-app browsers, README with deploy steps for Vercel, MongoDB Atlas and Cloudinary. **Stop.**

### Check your own work in every phase

Create `npm run check`, which runs lint, a search that fails on any `.ts` or `.tsx` file in `src/`, and the production build. Write it and any hook script in Node, so they work on Windows and Mac. Then use Playwright on the production build to save screenshots in `screenshots/` of each scene at 0, 50 and 100% of its scroll, at 360×800, 390×844, 768×1024 and 1440×900. **Open the screenshots and look at them.** Fix whatever looks empty, cramped, overlapping or cut off before you show me.

Test with these cases:

- Names: `Ananya`, `अनन्या`, and a 40-character name
- 1 photo and 15 photos, mixing tall, wide and square
- No reasons, no letter, age hidden
- Reduced motion on
- Unlock time in the future: search the page source to prove that the name is not there

A phase is done only when `npm run check` passes, the browser console has no errors, no page scrolls sideways, and you have shown me the command output and screenshots. "It should work" is not proof.

**Speed targets for the wish page** on a mid-range phone: main content visible in under 2.5 seconds, layout shift under 0.1, and scrolling that stays smooth with 4x CPU slowdown.

---

Start now with **Phase 0 only**.
