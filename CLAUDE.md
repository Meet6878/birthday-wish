@AGENTS.md
@docs/MEMORY.md

# Midnight to Sunrise

A birthday surprise site. The admin fills in one editor and gets a private link. She opens it on her phone and scrolls through one night: **11:59 PM at the top, sunrise at the bottom, and her scroll is the only thing that moves time.** Protect that idea: an effect that does not belong to that night is cut.

## How we work

- Build in the phases of `docs/PROMPT.md` §11. Finish one phase, prove it, update `docs/MEMORY.md`, then **stop and wait for the user's OK**.
- **Proof** means `npm run check` passing, Playwright screenshots you have opened and looked at, no browser console errors, and no sideways scroll. "It should work" is not proof.
- At the end of every phase follow the git steps in `.claude/rules/general.md`: Claude commits on `main` once the user approves the phase; the user pushes. Claude never pushes.
- If something is unclear and a wrong guess would be expensive, ask. Otherwise decide, and record the decision and its reason in `docs/MEMORY.md`.

## Hard rules

1. Before writing Next.js code, read the matching guide in `node_modules/next/dist/docs/`. This is Next 16 with Cache Components; your memory of older versions is wrong.
2. Before writing GSAP code, read the matching skill in `.claude/skills/gsap-*` (react, scrolltrigger, plugins, performance).
3. The stack is fixed (`docs/ARCHITECTURE.md`). Ask before adding any package.
4. The repo is public: no real personal data in tracked files (details in `.claude/rules/general.md`).
5. `/w/demo` must always work with no database and no env vars.
6. Scene behaviour (never trap her, reverse cleanly, skip empty scenes) is defined in `docs/PRD.md` §3 and enforced in `.claude/rules/animation.md`.

## Commands

```bash
npm run dev        # dev server on http://localhost:3000
npm run build      # production build
npm start          # serve the production build
npm run lint       # ESLint
npm run check      # lint + no .ts/.tsx in src/ + production build (must pass every phase)
npm run check:env  # "set"/"missing" per env var, then MongoDB and Cloudinary "ok" (never prints values)
npm run create-admin  # the user runs this: create the admin or reset the password
npx playwright test   # from Phase 1: screenshots and checks against the production build
```

## Folder map

```text
src/app/          routes: /, /w/demo, /w/demo/[variant], /w/[slug], /admin/login, /admin, /admin/wishes/[id], /admin/preview, /admin/account, /api/upload/sign
src/actions/      server actions (auth, wishes)
src/components/   wish/ (root, sky, clock, sound, canvas), scenes/ (8 scenes), art/ (SVG pieces), admin/ (login, dashboard, editor)
src/data/         demo-wish.js, demo-variants.js, default-copy.js, themes.js
src/lib/          gsap.js, story.js, public-wish.js, schema.js, audio.js, particles.js, db.js, wishes.js, session.js, cloudinary.js, env.js
src/models/       Wish.js, AdminUser.js, LoginAttempt.js
scripts/          check.mjs, check-env.mjs, create-admin.mjs, test-server.mjs, webm-to-mp4.mjs
tests/            Playwright specs; screenshots go to screenshots/ (git-ignored)
.claude/          settings.json (deny rules, lint Stop hook), hooks/, rules/, skills/ (GSAP)
```

## Which doc to read when

| You are about to… | Read |
| :- | :- |
| Decide what a feature does, check a field limit or an edge case | `docs/PRD.md` (acceptance checklist in §7) |
| Add a route, touch data, uploads, unlock or caching | `docs/ARCHITECTURE.md` |
| Style anything or build a scene | `docs/DESIGN.md` (tokens, scroll lengths §5, storyboards §6) |
| Check the original brief, phases or test cases | `docs/PROMPT.md` |
| Write any code | `.claude/rules/general.md` (always loaded) |
| Work in `src/components/**` or the animation libs | `.claude/rules/animation.md` (loads automatically) |
| Work in `src/app`, `src/lib`, `src/models`, `src/actions` | `.claude/rules/data-security.md` (loads automatically) |

## Test cases (every phase that touches the wish)

Names `Ananya`, `अनन्या` and a 40-character name; 1 and 15 photos of mixed shapes; no reasons, no letter, age hidden; reduced motion on; unlock time in the future (search the page source for the name). Viewports 360×800, 390×844, 768×1024, 1440×900, each scene at 0, 50 and 100%.
