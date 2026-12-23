# DESIGN: how it looks and moves

The one idea: **her birthday begins at midnight, and scrolling moves time forward until sunrise.** Every colour, easing and object below serves that night. If an effect does not belong to it, leave it out.

Animation code rules (GSAP, Lenis, canvas, reduced motion) live in `.claude/rules/animation.md`. This file covers the look, the timing and the storyboards.

## 1. Colour tokens

Defined once in `@theme` in `src/app/globals.css`. Contrast ratios below were measured (WCAG formula).

### Sky stops (keyed to story time, see §5)

| Token | Hex | Story time | Light text `#F4EDE0` | Dark text `#2A1E1A` |
| :- | :- | :- | :- | :- |
| `sky-ink` | `#0C1226` | 11:59 PM to 12:00 AM | 15.96 | – |
| `sky-deep` | `#1B2B4B` | 2:30 AM | 12.07 | – |
| `sky-predawn` | `#2C4163` | 5:30 AM until the dark hold ends (5:46) | 8.83 | – |
| `sky-rose` | `#C98A8F` | 5:50 AM | – | 5.79 |
| `sky-peach` | `#F3B98D` | 6:00 AM | – | 9.34 |
| `sky-morning` | `#FBE9C9` | 6:10 AM onwards | – | 13.55 |

- The sky has a top colour and a horizon colour. At night the horizon carries a faint lighter glow, which fades to nothing by 5:30.
- **From 5:30 until the dark hold ends at 5:46, the whole sky, top and horizon, is exactly `predawn`.** Nothing brightens before the flame is out.
- After 5:46 the horizon starts to lead the top. The lead grows from 0 to 5 story minutes between 5:46 and 5:56, so dawn starts low and spreads upward. (Unit-tested in `tests/unit/story.spec.js`.)
- The sky is drawn as stacked solid-colour layers whose opacities blend between stops, so it animates by opacity only (`docs/ARCHITECTURE.md` §9).
- **Text-free window:** from the candle going out (about 5:44) until 5:50, neither text colour is readable, so no text, clock included, is shown.

### Fixed colours

| Token | Hex | Use |
| :- | :- | :- |
| `text-light` | `#F4EDE0` | All text up to `predawn` |
| `text-dark` | `#2A1E1A` | All text from `rose` onwards, and ink on paper |
| `glow` | `#F6A93B` | Bulbs, lamp, lantern light, flame. Light only, never text on light skies (1.1 to 1.7:1) |
| `paper` | `#F4EDE0` | Prints, letter, lantern paper, reason scrolls |
| `paper-ink` | `#3B2A20` | Letter and caption ink on paper (11.7:1) |
| `star` | `#FFF6E0` | Stars and particles |

### Theme accents (change accent and flower, never the sky)

| Theme | Accent | Text on accent | Flower |
| :- | :- | :- | :- |
| `marigold` (default) | `#E8912D` | `#2A1E1A` (6.56) | Marigold: layered round ruffled petals, deep orange centre |
| `rose` | `#B23A4E` | `#FFF8EE` (5.52) | Rose: spiral cup of 5 to 7 petals |
| `jasmine` | `#4F6E41` | `#FFF8EE` (5.47) | Jasmine: white five-point star petals; the accent is the leaf green |

Buttons on the morning sky get a 2 px `text-dark` border (an ink stamp, not a glow), because marigold is only 2.07:1 against `sky-morning`. Theme data lives in `src/data/themes.js`.

## 2. Type

Loaded with `next/font/google`, subsets `latin` + `devanagari`, `display: 'swap'`, exposed as CSS variables.

| Role | Font | Weight | Size (fluid) | Line height |
| :- | :- | :- | :- | :- |
| Her name, gate clock | Rozha One | 400 (only weight) | name `clamp(3rem, 14vw, 9rem)`, clock `clamp(5rem, 28vw, 14rem)` | 1.0 |
| Big lines (`display`) | Rozha One | 400 | `clamp(2rem, 8vw, 4.5rem)` | 1.1 |
| Heading (`title`) | Mukta | 600 | `clamp(1.5rem, 5vw, 2.5rem)` | 1.2 |
| Body | Mukta | 400 | `1.0625rem` (17 px) | 1.6 |
| Small, clock pill | Mukta | 500, `tabular-nums` | `0.875rem` | 1.4 |
| Letter | Kalam | 400 | `clamp(1.125rem, 4.5vw, 1.5rem)` | 1.75 |
| Captions, lantern labels | Kalam | 400 | `1rem` | 1.5 |

- Hindi text uses the same families. Never split Devanagari by character (see the animation rules).
- The longest names (40 characters) wrap to two lines in the name scene and the gate.

## 3. Space, layout, touch

- Spacing scale: 4 px base (`1 = 4px`), using Tailwind's default scale. Stage padding is `max(1.25rem, env(safe-area-inset-*))`.
- Breakpoints, mobile first: 360 (design base), 390, 768 (`md`), 1024 (`lg`), 1440 (`xl`), plus phone landscape (`(orientation: landscape) and (max-height: 500px)`).
- Desktop uses its width. There is no phone column in the middle: the photo line shows more prints, the letter sits beside its lamp, and the garden field is wider.
- Touch targets are at least 44 × 44 px. The gate's target is the whole stage.
- Interface layer, inside the safe areas: the sound button sits top-left and is always visible. The story clock sits top-right and is visible at all times **except during the text-free window** (5:44 to 5:50), when it fades out with the rest of the text.

## 4. Motion tokens

| Token | GSAP ease | CSS equivalent | Use |
| :- | :- | :- | :- |
| `ease-sky` | `none` + scrub `1.2` | – | Sky colour and sun. Heavy, follows scroll with lag |
| `ease-heavy` | `power3.inOut` | `cubic-bezier(.65,0,.35,1)` | Big objects: paper unfold, stars gathering, auto-scroll |
| `ease-light` | `back.out(1.7)` | `cubic-bezier(.34,1.56,.64,1)` | Small objects: bulbs, pegs, buttons, petals |
| `ease-ink` | `power1.out` | `cubic-bezier(.25,.46,.45,.94)` | Text and ink reveals |
| `ease-burst` | `expo.out` | `cubic-bezier(.16,1,.3,1)` | Gate light burst, flame snuffing |

| Duration | Value | Use |
| :- | :- | :- |
| `quick` | 0.24 s | Taps, toggles |
| `base` | 0.5 s | Small object moves |
| `slow` | 0.9 s | Clock flip, lightbox |
| `heavy` | 1.6 s | Light burst, music fade-in |
| `dark-hold` | 1.0 s | Darkness after the flame |
| `auto-sunrise` | 6 s | Auto-scroll from flame-out into the garden |

Scene timelines use `scrub: 0.6`. Every scene has at least one **still beat**, a stretch of scroll where nothing moves, so the next moment lands. No two scenes enter the same way.

## 5. Story time and scroll length

Section height includes the 100 svh sticky stage. Scroll length = height − 100 svh.

| # | Scene | Starts at | Section height | Notes |
| :- | :- | :- | :- | :- |
| 1 | Gate | 11:59 PM | 150 svh | Clock is 11:59 until the tap, then 12:00. Scroll locked until the tap |
| 2 | Name in stars | 12:00 AM | 350 svh | Peak 1 |
| 3 | Photo line | 1:00 AM | 100 + clamp(60 × photos, 150, 900) svh | Intro 40, still beat 30; each rest at the centre is 0.8 × a move |
| 4 | Lanterns | 2:30 AM | 100 + Σ(36 rise + 12 unroll + open + 10 roll-up) + 30 float + 40 still svh | open = max(50, reading time of the reason). Skipped if no reasons or switched off |
| 5 | Letter | 4:00 AM | 100 + clamp(34 + 8 × estimated lines + 50, 150, 760) svh | Lines estimated at 38 characters, + 3. Skipped if no letter or switched off |
| 6 | Candle | 5:30 AM | 400 svh | Peak 2. Without the candle it becomes a 200 svh *dawn bridge* (horizon only) |
| 7 | Garden | 6:10 AM | 300 svh | Clock runs to 6:40 |

- The clock interpolates linearly from a scene's start time to the **next present scene's** start time. A skipped scene's hours fold into the previous scene, so the clock never jumps and the sky (keyed to story time) stays correct.
- The dawn segment (5:30 to 6:10) always exists, because the rule of no text between `predawn` and `rose` needs a text-free stretch. The dawn bridge runs 5:30 to 5:46 over its first 25%, then 5:46 to 6:10.
- Inside the candle scene, story time is not linear: 0 to 50% of the scene is 5:30 to 5:44 (sky stays `predawn`), the dark hold 50 to 58% covers 5:44 to 5:46 (still `predawn`), and 58 to 100% runs 5:46 to 6:10 (dawn).
- **Reading model** (`src/lib/pacing.js`): a normal scroll is one screen every 5 s, and she reads about 24 characters a second after 0.5 s to find the words. So a reason of *c* characters needs 20 × (0.5 + *c* ÷ 24) svh of scroll; 140 characters need about 127 svh. A lantern's reason stays fully open, alone and still for at least that long. The plans in `pacing.js` give both the section height and the timeline beats, so the two cannot disagree.
- Lengths at 390 × 844 with the demo (8 photos, 5 reasons, a 13-line letter): photos 580, lanterns 781, letter 352 svh; the whole story is about 29 screens. Ten 140-character reasons make the lanterns about 2,020 svh.
- Between two scenes there is one screen of hand-off, where the sticky stage scrolls away and the next one arrives. Story time holds still during it.
- **Reduced motion drops these heights.** Each scene is only as tall as its content, at least one screen (`min-height: 100svh`), with no sticky stage and no empty scrolling. The clock and sky then map across each section's full height. This is done in CSS, so it is right from the first paint.

## 6. Storyboards

Each storyboard gives the start state, then the stage at 0, 25, 50, 75 and 100% of that scene's scroll, then the phone notes and the reduced-motion version. "RM" means reduced motion: no smooth scrolling, no scrub, no particles, and every scene a still, complete picture at its natural height (at least one screen) with simple fades.

### 0. Locked (only when `unlockAt` is in the future)

- **Start:** ink sky, static star field, a few stars twinkling. Centre: "Something is waiting for you" (display) and a countdown `02 : 14 : 05 : 33` (Rozha One numerals) with small labels days / hours / min / sec. No wish data at all.
- **Interaction:** a tap anywhere makes a star bloom and twinkle at the tap point (a small CSS star, removed when its 1.6 s animation ends, at most six at once; none in RM). At zero: "It's time" and the route refreshes.
- **Small pages:** home, not found, the database error and the error pages share the same night (`NightBackdrop`: the story's star field, seven twinkling stars, a faint horizon glow) and the same type, so nothing around the story looks like a different site.
- **No scroll story:** this is a single screen.
- **Phone:** the countdown sits in one row at 360 px with 2.5rem numerals. **RM:** stars static; the countdown updates without a tick animation.

### 1. The gate (11:59 PM), peak lead-in

- **Start:** ink sky. A huge clock `11:59` in Rozha One, the colon blinking every second. Under it the admin's `gateLine` (body, light). If `revealSender = start`, "from {senderName}" in small text. A quiet hint "tap anywhere" breathes slowly; it fades in only once the page can answer a tap (after hydration), so on slow data she is never told to tap a page that cannot respond yet. Scroll is locked.
- **Tap:** the digits flip card-style to `12:00` (`slow`, `ease-burst`). Warm light spreads as a `clip-path: circle()` from the tap point (`heavy`), then settles into the night. About 60 sparks from the shared canvas. The music fades in over 1.6 s. Scroll unlocks and the hint becomes a small falling line, meaning "scroll".
- **0%:** clock 12:00, centred. **25%:** the gate line fades and drifts up 12 px. **30 to 92%:** the big clock shrinks and travels toward the top-right corner, landing on the story clock pill, which takes over (crossfade at 86%). **100%:** the night sky, the corner clock reads 12:00, and the name's first stars are already stirring in the hand-off.
- **Phone:** clock `28vw`; the gate line is at most 2 lines. **RM:** the digits crossfade, there is no burst, and the clock fades into the corner.

### 2. Her name in stars (12:00 to 1:00 AM), peak 1

- **Start:** 700 (phone) to 1,600 (desktop) stars scattered across the stage, dim. "Happy birthday" hidden.
- **0%:** the stars start drifting toward their targets, sampled from her name drawn offscreen.
- **25%:** most stars are in flight on curved paths, the nearest arriving first, and brightening.
- **35% (peak):** her name is fully formed in stars. A twinkle passes along it from left to right, and "Happy birthday" inks in below.
- **50%:** **still beat.** The name holds. Only a soft twinkle, and stars move away from her finger and spring back. A finger pushes while it touches; a mouse pushes while it moves and lets go after about 0.7 s at rest, so the cursor that clicked "tap anywhere" never leaves a hole in her name.
- **75%:** the stars loosen and rise outward. "Happy birthday" fades word by word.
- **100%:** the stars have settled, dim and smaller, as a loose field in the upper sky (end points folded back inside the stage, never clamped, so no star piles up on an edge). They fade out over the first half of the hand-off while the photo line's string and first print ride in. The clock reads 1:00.
- **Phone:** the name fits 86% of the width; names over about 12 characters wrap at a space onto two lines. **Desktop:** larger name, denser stars. **RM:** her name set in Rozha One over a static star texture, with "Happy birthday" below. Fade only.
- **Long names (plan for Phase 2):** 700 stars spread over 40 characters is about 17 per letter, too few to read. Four measures, in order:
  1. Wrap into at most two balanced lines, so each glyph is drawn larger.
  2. Scale the star budget with the name's ink area: up to about 1,100 on phones and 2,200 on desktop for the longest names, still one shared canvas loop.
  3. Draw stars slightly larger for long names (1.6 to 2.4 px), so strokes read as lines.
  4. Fade a faint ghost of the name in Rozha One (opacity ≤ 0.2) under the stars during the hold, as a safety net that keeps the stars the hero.
- **Readability test (Phase 2):** rasterise the star targets at their drawn radius and compare them with the text mask. The overlap (IoU) must be at least 0.55, and every character's box must hold at least 12 stars, for `Ananya`, `अनन्या` and the 40-character name at 360 px and 1440 px. Screenshots confirm it.

### 3. The photo line (1:00 to 2:30 AM)

- **Start:** a single string (quadratic sag between pegs, deeper toward the ends) with a bulb in every gap. Prints are cream, *undeveloped*, and hang from pegs. Each keeps its own aspect ratio (clamped 0.6 to 1.6) and is cropped around `focalPoint` (`object-position`).
- **0%:** the string is already there and the first print peeks in from the right (its left edge at 88% of the width), so both ride in with the stage during the hand-off; the print then slides to the centre.
- **25%:** the track moves left; print 1 reaches the centre. Its bulb switches on, the cream layer fades, then the grey copy fades, and the colour has developed.
- **50%:** the middle prints develop one by one. Prints swing on their pegs with scroll speed (±8°, springing back).
- **75%:** later prints. Developed prints stay in colour and their bulbs stay lit.
- **100%:** the last print is centred and developed. **Still beat**: the whole lit line rests.
- **Loading:** the first two prints start loading as soon as the page has loaded (none is in the HTML as eager or preloaded, so photos never hold up the gate on slow data); three more start loading before the scene, and the next three ahead of each print she reaches. A print develops only after its photo has loaded; a failed photo stays a blank cream print with its caption.
- **Tap a print:** it grows from the print into a full-screen view of the whole, uncropped photo (the crop opens out as it grows), with its caption (Kalam) and date ("12 March 2026"); empty ones leave no gap. Close by tap, Esc, swipe down (it follows the finger and springs back on a short drag), or simply scrolling (never trap her). It shrinks back into its print and she is in exactly the same place. Keyboard: Tab brings the next print to the centre, Enter opens, Esc closes and focus returns to the print.
- **Phone:** print height 46 svh, one print in focus. **Desktop:** 55 svh, two or three visible. **Landscape:** 60 svh. **RM:** a vertical gallery of developed prints with captions; tapping still opens the full view (fade).

### 4. Lanterns (2:30 to 4:00 AM)

- **Start:** deep sky. Closed paper lanterns wait below the stage, one per reason, each labelled in Kalam ("one", "two", …).
- **Lanterns:** paper with ribs, folds and a burner whose light flickers; each has its own shape, tilt, size and flicker rate.
- **0%:** lantern 1's crown and glow already show at the bottom edge (they ride in with the stage), and it rises, its inner light flickering.
- **25%:** lantern 1 opens by itself as it passes the middle (unless she tapped it first): a paper scroll unrolls below it from a wooden roller (`clip-path`) with the reason in `paper-ink`. It stays fully open and still for the reason's reading time (§5).
- **50%:** the scroll rolls up and lantern 1 floats high and small, then hands over to a warm dot in the sky (painted by the sky with story time, so it reverses exactly). The dots dim a little by 5:30 and fade with the stars at dawn. The next lantern rises while the last floats away, so only one reason is ever open.
- **75%:** later lanterns.
- **100%:** every lantern is a dot in the sky. **Still beat.**
- **Tap:** opens that lantern at once. If she keeps scrolling, it continues as if opened by scroll. Scrolling back up resets it.
- **Phone:** one lantern in focus, scroll text at most 80vw. **Desktop:** lanterns spread across the width, two in focus. **RM:** lanterns in a column with every scroll open.

### 5. The letter (4:00 to 5:30 AM)

- **Start:** the stage arrives dark. In the first moment of the scene an arm lamp (SVG, clamped to the right edge) fades in and switches on, casting a warm cone (opacity only), and a folded page appears in the light.
- **0%:** the page unfolds (the top half swings up and flat, transform only).
- **25%:** "Dear {nickname or name}," and the first lines ink in, revealed by `clip-path` from the left, one line at a time.
- **50%:** lines keep inking at her scroll speed. The page slides up so the newest line stays near 55% of the screen height.
- **75%:** last lines, then the sign-off "— {senderName}" **only if `revealSender = start`**. With `end` or `never` the letter is unsigned, and a hand-drawn flourish (DrawSVG) closes it either way, so it still ends.
- **100%:** the whole letter is readable. **Still beat**: the lamp hums.
- **Shade:** below the newest line the blank page falls into a warm shadow (brown, at most 34%), so the lamp seems to light the words she is reading, never a grey slab of paper.
- **Lamp:** it hangs above the page. Where it hangs over the page (phones, tablets) it rises with the page as the page slides up, so read lines never slide under it; beside the page (desktop) it stays.
- **Lines:** SplitText by line only (any script), each line revealed by `clip-path` (right to left for RTL), its share of the ink weighted by its length. Blank lines in the letter stay as gaps. A page that fits on screen is centred under the lamp; a longer page slides up so the newest line stays near 55%.
- **Phone:** page 92vw. **Desktop:** page about 640 px beside the lamp, in a dark room with a window showing the same sky (and the lanterns' lights). **RM:** the open page with all text, fade in.

### 6. The candle (5:30 to 6:10 AM), peak 2

- **Start:** almost dark. A small cake with one lit candle; the flame is the only light. "Make a wish, {nickname or name}" (display, light) and the hint "tap the flame, or blow". A secondary button "blow with mic".
- **0%:** the cake rises out of the dark into the flame's light.
- **25%:** **still beat.** The flame breathes; the vignette closes in.
- **45%:** the flame leans and shrinks, as if from a breath.
- **50% (flame out):** the flame snuffs (`ease-burst`), a smoke thread draws upward (DrawSVG), all text and the clock fade out.
- **50 to 58%:** **darkness.** Nothing moves for about one second of scroll.
- **75%:** a rose band glows at the horizon and widens; the sky passes `rose` (5:50). The cake sinks into a backlit silhouette, the stars thin out.
- **100%:** `peach` to `morning`. The silhouette stays (it rides out with its stage in the hand-off, never vanishing into a blank screen). The sun waits just under the bottom edge, only its halo warming the sky, and comes up from behind the garden's back hill as the hills arrive: never a disc resting on the bare bottom edge. The garden begins.
- **Tap, hold or blow:** the page scrolls quickly to the flame-out point (the scrub snuffs the flame), waits `dark-hold`, then scrolls slowly over 6 s into the garden. Any touch or wheel during the auto-scroll hands control back to her.
- **Mic:** asked only after she taps "blow with mic". A sustained loud level for about 300 ms counts as a blow. The mic stops when the flame is out. Nothing is recorded.
- **Phone:** cake about 40% of the width at the lower third. **RM:** a tap snuffs the flame with a fade; after one second the sky shows the sunrise state and a "see the sunrise" button jumps to the garden.

### 7. Sunrise garden (6:10 to 6:40 AM)

- **Start:** morning sky, the sun's rim just over the back hill (it rose with the hills in the hand-off), a field of layered hills (SVG). Buds in rows with depth: N = her age if it is shown (`ageMode` not `hidden`) and 1 to 60, otherwise 24.
- **0%:** the sun climbs slowly (`ease-sky`).
- **25%:** the flowers open in a wave from left to right: each stem draws, then the petals unfold (`ease-light`). If the age is shown, "{age} flowers for {age} years" appears in dark display type.
- **50%:** all open. **Still beat.** A few petals drift.
- **75%:** `finalMessage` inks in word by word; "— {senderName}" if `revealSender = end`.
- **100%:** buttons: "Reply on WhatsApp" (if a number is set) and "Watch again", which scrolls back to the name scene over about 3.5 s so the sky rewinds to midnight. The clock reads 6:40.
- **Phone:** about 3 rows of flowers; the message sits over the field, and the sun stops low (about 54% down), in the open band above the hills, never behind the words. **Desktop:** a wide field, with the message beside the sun. **RM:** all flowers open, message and buttons visible.

## 7. Artwork

- Everything is drawn in code as SVG or canvas: string, bulbs, pegs, prints, lanterns, lamp, paper, cake, flame, smoke, hills, sun and flowers. There are no image assets besides the user's photos and the demo's stock photos (`public/demo/`, rules in `.claude/rules/general.md`).
- Style: flat shapes with soft paper texture (SVG noise at low opacity), warm light as radial gradients that animate by opacity only.
- **Avoid:** pink and purple gradients, floating heart emoji, glass cards, glowing borders, emoji used as artwork, stock pictures, and the same fade-up entrance on every section. No characters from films or brands.

## 8. Sound

- The built-in track is an original music-box loop in Web Audio: about 16 bars, pentatonic, bell-like sine partials with a fast attack and long decay, and a soft low drone. It fades in from the gate tap and pauses when the tab is hidden.
- A short soft "flick" plays on the gate flip; the candle snuff is silence (the music dips to about −18 dB, close to silence, through the darkness, then swells back with the sunrise). Changed in Phase 2 from 6 dB, which did not read as quiet.
- The mute button is always visible, `aria-pressed`, at least 44 px. Only a wish with no music at all (`music: none`) hides it, because then nothing plays.

## 9. Admin side

Calm and plain, so her night stays the only show. One person uses it, often on a phone.

- **Paper, not night:** `--admin-bg #f6f0e6`, cards `#fffbf5`, lines `#ddcfbb`, ink `#2a1e1a`, muted `#64544a`, the marigold accent `#e8912d` for the one main button on a screen, focus ring `#1b2b4b` (3 px). Error `#a12c2c`, ok `#2f6b3a`, warning `#8a4b0b`. Every text colour is at least 4.5:1 on the card and the page.
- **Type:** Rozha One for page and section titles (the wish's display face, small doses), Mukta for everything else, 16 px base so iPhone never zooms into a field.
- **Layout:** one column on phones, with Edit / Preview tabs. From 1024 px the form sits left and the phone preview (390 × 844, scaled to fit) stays beside it. Grid tracks are `minmax(0, 1fr)`, so wide content never scrolls the page sideways. The header and section nav are sticky and solid (no see-through bars).
- **Fields:** a visible label above, hint and counter below, the problem in red right under the field and a dot on its section in the nav. Counters count characters as people do (graphemes). Textareas grow with their text.
- **Buttons:** at least 44 px, pill shaped. Primary is marigold; quiet buttons are plain text; anything that cannot be undone asks first in a native `<dialog>` whose safe choice ("Keep it") has focus.
- **Status in words, never colour alone:** Draft / Scheduled / Live chips; Saved / Saving… / Not saved (with the reason, shortened on phones).
- `src/app/admin/admin.css` is in Tailwind's `components` layer, so utility classes on the same element win.
