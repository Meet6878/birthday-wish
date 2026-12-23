# PRD: Midnight to Sunrise

A birthday surprise website. The admin (the person making the wish) fills in one editor and gets a private link. She opens it on her phone, usually from WhatsApp or Instagram, and scrolls through one night: midnight at the top, sunrise at the bottom. Scrolling is the only thing that moves time.

Look, timing and storyboards: `docs/DESIGN.md`. How it is built: `docs/ARCHITECTURE.md`. The original brief: `docs/PROMPT.md`.

## 1. Users

| User | Context | Wants |
| :- | :- | :- |
| **Admin** (one person, signs in with email and password) | Desktop or phone, a few evenings before her birthday | To make something that feels hand-made and personal without design skills, and to be sure nothing leaks early |
| **Birthday girl** (the recipient) | Phone, in a WhatsApp or Instagram in-app browser, often at midnight, sometimes on slow data | A surprise that feels personal, never confusing, never stuck, and readable at her own pace |

There is one admin user per deployment, created in the terminal with `npm run create-admin` (no sign-up page). The admin can make several wishes.

## 2. User stories

### Admin

1. I sign in at `/admin/login` with my email and password and stay signed in on this device for 30 days. I can sign out, and changing my password signs out my other devices.
2. My dashboard lists every wish with her name, first photo, status (draft, scheduled, live) and last edit. From there I create, edit, preview, copy the link, share on WhatsApp, duplicate, unpublish or delete (with a confirmation). "Start from sample" makes a draft full of dummy text and the demo photos.
3. I fill in her name, nickname, relationship and her age: from her birth date, typed in (when I don't know the year), or hidden. Default text matches the relationship.
4. I add 1 to 15 photos at once from my phone or computer, including iPhone HEIC photos, with progress and retry; reorder by dragging or with up/down buttons; add a caption and date; set the focal point; replace or remove.
5. I write up to 10 reasons (add, edit, reorder, remove), a letter and a final message, with character counters, or leave them empty to skip those scenes.
6. I can rewrite the gate line, the "Happy birthday" line, the candle prompt, the flowers line, the letter greeting and the WhatsApp reply text; each shows the default and has "use default".
7. I choose a theme (with small previews), music (built-in, my own MP3 up to 8 MB, or none), which middle scenes to show, my name and when to reveal it, her WhatsApp number, and an optional unlock date, time and time zone (default Asia/Kolkata).
8. Everything autosaves with a clear saved / saving / not saved state. A phone-sized live preview sits beside the form on desktop and in a tab on phones, with a button to jump to each scene.
9. Publishing shows a checklist of anything missing, then the link, copy and WhatsApp share. Edits to a live wish stay private until I press "Update live wish". The link never changes. Delete also removes the photos and music from Cloudinary.

### Birthday girl

9. The WhatsApp link preview says "Something is waiting for you" over a night sky and spoils nothing.
10. If I open it too early I see a countdown, and nothing about the wish is in the page.
11. One tap on the 11:59 clock starts the night: the clock turns to midnight and music begins. From then on, my scroll controls time.
12. I see my name written in stars, the photos developing on a string of lights (tap to open one), lanterns carrying reasons (tap to open, or just keep scrolling), and a letter that inks in at my reading speed.
13. I blow out the candle by tapping, holding, or blowing into the mic, and my wish brings the sunrise.
14. In the garden one flower opens for every year, then the final message and who it is from. I can reply on WhatsApp or watch again.
15. With reduced motion turned on, I still get every word, photo and button as calm still scenes.

## 3. Scenes

| # | Story time | Scene | Present when |
| :- | :- | :- | :- |
| 0 | before the day | Locked | `unlockAt` is in the future (replaces the whole story) |
| 1 | 11:59 PM | The gate | always |
| 2 | 12:00 AM | Her name in stars | always |
| 3 | 1:00 AM | The photo line | `scenes.photos` on (photos are required) |
| 4 | 2:30 AM | Lanterns | `scenes.lanterns` on and at least 1 reason |
| 5 | 4:00 AM | The letter | `scenes.letter` on and the letter is not blank |
| 6 | 5:30 AM | The candle | `scenes.candle` on; otherwise a text-free dawn bridge |
| 7 | 6:10 AM | Sunrise garden | always |

Scenes 2 and 6→7 are the peaks. Scene rules:

- **Never trap her:** every tap interaction also completes by scrolling. The gate is the only exception.
- Scrolling back up reverses each scene cleanly.
- Skipped scenes close their gap in both the scroll and the clock.

## 4. Fields and limits

Validation lives in one zod schema (`src/lib/schema.js`) used by the form and the server. Limits marked * are our choice (the brief did not set them).

| Field | Type | Rules |
| :- | :- | :- |
| `name` | string | Required, trimmed, 1–40 characters (counted as graphemes), any language |
| `nickname` | string | Optional, ≤ 30 * |
| `relationship` | enum | `crush` (default *), `girlfriend`, `friend`. Changes default text only |
| `ageMode` | enum | `birthDate` (default *), `typed`, `hidden` |
| `birthDate` | `YYYY-MM-DD` string | Used when `ageMode` is `birthDate`. Not in the future, year ≥ 1900 * |
| `ageYears` | integer | Used when `ageMode` is `typed`: the age she is turning, 1–120 * |
| (age shown) | | Only when the resulting age is 1–60, else 24 flowers and no number |
| `senderName` | string | Optional, ≤ 40 * |
| `revealSender` | enum | `start`, `end` (default *), `never`. `start`: "from {senderName}" at the gate and the letter signed. `end`: the letter is not signed; the name first appears in the garden. `never`: the name is shown nowhere and is not sent to the page. Empty `senderName` behaves as `never` |
| `gateLine` | string | Optional, ≤ 90 * (default from copy) |
| `texts` | object | Optional overrides, empty = default from copy: `happyBirthday` ≤ 40 *, `candlePrompt` ≤ 80 *, `flowersLine` ≤ 80 *, `letterGreeting` ≤ 60 *, `replyText` ≤ 200 *. `{name}`, `{age}` and `{sender}` are filled in |
| `photos[]` | array | 1–15 items to publish (a draft may have 0): `url` (our Cloudinary folder, or a `/demo/` photo for samples), `publicId`, `width`, `height` (positive integers), `caption` ≤ 80 *, `date` optional `YYYY-MM-DD`, `focalPoint` `{x, y}` in 0–1 (default 0.5, 0.5) |
| `reasons[]` | array | 0–10 strings, each 1–140 characters, blanks dropped |
| `letter` | string | ≤ 2,000 characters, line breaks kept |
| `finalMessage` | string | ≤ 200 (default from copy when empty) |
| `music` | object | `{ kind: 'builtin' \| 'upload' \| 'none' }`; `upload` adds `url`, `publicId`, `bytes` ≤ 8 MB, MP3 only |
| `replyWhatsApp` | string | Optional, international format, stored as 8–15 digits * |
| `unlockAt` | Date or null | Optional; entered as local date and time plus `unlockTimeZone` (IANA name, default `Asia/Kolkata`), stored in UTC |
| `theme` | enum | `marigold` (default), `rose`, `jasmine` |
| `scenes` | object | `{ photos, lanterns, letter, candle }`, all default `true` |
| `slug` | string | `nanoid(12)`, created once, never derived from her name |
| `status` | enum | `draft` (default) or `published`. A published wish has a separate `live` copy that only "Publish" and "Update live wish" change |

**Default text** lives in `src/data/default-copy.js`, per relationship. `crush` is light and warm with no pressure, and never says "love", "mine" or "forever" unless the admin types it. `girlfriend` can be openly romantic. `friend` is funny and fond. The UI copy is English; names and user text can be in any language.

**Her age** (mode `birthDate`) is counted to the occurrence of her birthday nearest the reference date: `unlockAt` if set, otherwise the request time in `unlockTimeZone`. A 29 February birthday falls on 28 February in non-leap years. In mode `typed` the typed number is used as it is.

## 5. Edge cases

- **Names:** `Ananya`, `अनन्या`, 40 characters, names with spaces, right-to-left scripts (`dir="auto"` on all user text), emoji.
- **Photos:** 1 photo; 15 photos; tall, wide and square mixed; panoramas wider than 1.6:1 (cropped around the focal point); HEIC from iPhone; files over 10 MB after shrinking (rejected with a message); non-images (rejected).
- **Empty content:** no reasons, no letter, all middle scenes off (the story is gate, name, dawn bridge, garden), no birthday, age hidden, age out of range, no sender name, no WhatsApp number (reply button hidden).
- **Time:** unlock time passes while the page is open (the route refreshes); the phone's clock is wrong (the countdown uses the server time offset); viewed days before or after the birthday; 29 February.
- **Status:** a draft link opened by anyone but the signed-in admin, an unpublished wish and a deleted wish all show the same "not found" page. Edits to a live wish are not visible until "Update live wish".
- **Setup:** missing env vars (`/admin` names them; `/w/demo` still works); database down (the wish page shows a gentle "couldn't load, try again" message, not a crash); no admin user yet (the login page says to run `npm run create-admin`, without saying whether an email exists).
- **Device:** reduced motion; mic denied, missing or blocked in an in-app browser (tap works the same); autoplay blocked (sound only starts from the gate tap); iPhone silent switch; tab hidden (music and canvas pause); rotation and address-bar resizes (no jumps); slow 3G (the gate works before photos load); reload mid-story (starts again at the gate).
- **Admin:** autosave fails or goes offline (visible "not saved, retrying" state); the session expires while editing (her typed text stays, a sign-in dialog appears, then the save goes through); upload fails, stalls or the file is too big (message and retry per photo); two tabs editing (last write wins); wrong email or password (one message for both); 5 failures in 15 minutes (locked out for the rest of the window).

## 6. Out of scope

Sign-up pages, more than one admin user, password reset by email (the terminal script resets it), payments, view tracking or read receipts, storing her replies, video, UI translations, email or SMS delivery, editing on the wish page, offline or PWA mode, push notifications, custom domains, and merging edits from two tabs.

## 7. Acceptance checklist

A phase is done when the items it touches pass, proven as described in `CLAUDE.md` ("How we work").

**Story and scroll**

1. `/w/demo` works with no database and no env vars, and shows every scene.
2. The sky moves through `ink → deep → predawn → rose → peach → morning` with story time, and reverses exactly when scrolling up.
3. The corner clock shows 11:59 PM before the gate tap, 12:00 AM after it, and 6:40 AM at the bottom. It never jumps when scenes are skipped.
4. Scroll is locked until the gate tap; after the tap, nothing ever blocks scrolling.
5. Each scene's section has the height from `docs/DESIGN.md` §5, and no page scrolls sideways at any size.
6. No text (clock included) is visible between the flame going out and the `rose` stop. Elsewhere all body text is at least 4.5:1.

**Scenes**

7. Gate: tap flips the clock, light spreads from the tap point, music starts, scroll unlocks.
8. Name in stars: works for `Ananya`, `अनन्या` and a 40-character name. At most 700 stars on phones and 1,600 on desktop (long names may raise the cap, following `docs/DESIGN.md` §6, scene 2). Stars move away from the finger.
9. Photo line: each print develops at the centre and its bulb lights, never before its photo has loaded; a failed photo stays a blank print with its caption. Tap opens it full screen, uncropped, with caption and date. Tap, Esc, swipe down or scrolling closes it and returns her to the same place. Works with 1, 2, 8 and 15 photos of mixed shapes.
10. Lanterns: one per reason; tap opens; scrolling past opens it too; opened lanterns stay in the sky until dawn. Every reason stays fully open, alone and uncut long enough to read 140 characters at a normal scroll (`docs/DESIGN.md` §5). Skipped when there are no reasons.
11. Letter: lines ink in with scroll; line breaks kept; Hindi is never split by character; the newest line stays near the middle of the screen, from a 2-line letter to 2,000 characters. Signed only when `revealSender` is `start`. Skipped when empty.
12. Candle: tap, hold or mic puts the flame out, then one second of darkness, then the page scrolls itself into the sunrise, and any touch takes control back. Scrolling alone does the same.
13. Garden: one flower per year (24 when the age is hidden or out of 1–60, and no number shown), the final message, the sender's name when `revealSender` is `end`, the WhatsApp reply (pre-filled) and watch again.

**Sound and device**

14. Music starts only from the gate tap, pauses when the tab is hidden, and the mute button is always visible.
15. The mic is requested only after "blow with mic", is never recorded, and stops when the flame is out.
16. Reduced motion: no smooth scroll, scrubbing or particles; every scene is a still, complete picture; all content and buttons remain.
17. Screenshots at 360×800, 390×844, 768×1024 and 1440×900 at 0, 50 and 100% of every scene show nothing empty, cramped, overlapping or cut off.
18. The browser console has no errors or warnings from our code.
19. On a mid-range phone profile (4× CPU slowdown): main content visible under 2.5 s, layout shift under 0.1, smooth scrolling.

**Data and security**

20. `/admin` without env vars shows a setup message naming the missing variables.
21. Login rate-limits attempts and uses one message for a wrong email or password; the session cookie is signed, `httpOnly`, `sameSite=lax` and lasts 30 days; changing the password signs out other devices.
22. Every admin page, server action and the upload-signing route refuse requests without a valid session (checked on the server), and validate input with zod.
23. Drafts autosave; publish, update live, unpublish, duplicate, edit and delete work; delete removes the Cloudinary photos and music. Edits to a live wish stay private until "Update live wish".
24. Uploads are signed for our folder only; photos are shrunk in the browser; HEIC is handled; MP3 over 8 MB is rejected.
25. With `unlockAt` in the future, the page source contains no name, photo URL, letter or reason (checked by searching the HTML), and the page refreshes itself when the countdown ends.
26. Wish pages are `noindex, nofollow`; the link preview never shows her photos or text.
27. No user text is rendered with `dangerouslySetInnerHTML`; no secret reaches the browser bundle.
28. `git status --short` shows no real names, photos, numbers, letters, keys or `.env` files.

**Admin**

29. There is no sign-up page and no default email or password in the code; `npm run create-admin` creates the admin or resets the password (hidden prompt, at least 10 characters).
30. The dashboard shows every wish (name, first photo, draft / scheduled / live, last edit) with create, edit, preview, copy link, WhatsApp share, duplicate, unpublish and delete with confirmation, and a friendly empty state.
31. Every field of the wish is editable in the editor (sections 1–8), with messages beside the field that has the problem, and the editor works on a 390 px phone and with the keyboard only.
32. The live preview updates as she types and can jump to each scene.
33. Automated tests use an in-memory database and a fake upload service, never the real MongoDB or Cloudinary.
