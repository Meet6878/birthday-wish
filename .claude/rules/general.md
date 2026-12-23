# General rules (all code, always loaded)

## Language and files

- JavaScript only. No `.ts`, `.tsx`, `.d.ts`, `.mts` or `.cts` files anywhere in `src/` (`npm run check` fails on them). Node scripts and config files are `.mjs`.
- Next.js route files keep their convention names with `.js` (`page.js`, `layout.js`, `route.js`). Components that contain JSX are `.jsx`; other modules are `.js`.
- Import with the `@/` alias (`@/lib/story`), not long relative paths.
- Add `'use client'` only to components that need the browser. Keep server-only code out of client files (see `.claude/rules/data-security.md`).

## Naming

- Components and their files: `PascalCase` (`NameInStars.jsx`). Hooks: `useThing.js`. Lib and data modules: `kebab-case.js` (`public-wish.js`, `default-copy.js`).
- Functions and variables: `camelCase`. Module constants: `UPPER_SNAKE_CASE`. CSS tokens: `kebab-case` (`--color-sky-ink`).
- Name things after the story (`flameOut`, `developPrint`, `storyMinute`), not after implementation details (`tl2`, `handleThing`).

## Size and structure

- Aim for files under 200 lines; split anything over 300. A scene is a folder or a component plus small helpers (art, hooks), not one giant file.
- Pure logic (time maps, validation, copy) lives in `src/lib` or `src/data` so it can be tested without a browser.

## Comments

- Explain *why*, not *what*. A short note at the top of any non-obvious module (what it owns, what it must never do).
- No commented-out code, no `TODO` without a phase or issue reference.

## Errors

- Expected failures (validation, not found, wrong password, failed upload) are returned as values such as `{ ok: false, error }` and shown as friendly, specific messages.
- Unexpected failures throw and are caught by an error boundary (`error.js` or `catchError`). Never swallow an error silently.
- Server logs may include the route and an error code, never personal data (names, letters, numbers, photo URLs).

## Dependencies

- The stack is fixed (see `docs/ARCHITECTURE.md`). Ask before adding any package. Never add another animation library, UI kit or state library.

## User text and accessibility

- Render all user text as plain React text. Never use `dangerouslySetInnerHTML`. Keep line breaks with CSS (`white-space: pre-line`). Put `dir="auto"` on user text.
- Use real `<button>`s and labelled inputs, at least 44 px touch targets, visible focus, and `aria-*` only where HTML is not enough.

## Public repository and privacy

- The repository is public. Never put real names, photos, phone numbers, letters, keys or passwords in any tracked file: code, docs, tests, fixtures or screenshots that might be committed.
- The demo and every test fixture use made-up people. Demo pictures are free-licence stock photos (Unsplash, Pexels or Picsum) in `public/demo/`, with no recognisable faces, brands, celebrities or readable signs, longest side ≤ 1600 px and about 300 KB or less, each looked at before use and listed in `public/demo/CREDITS.md`. Any later dummy image follows the same rules. Real data lives only in MongoDB, Cloudinary and `.env.local`.

## Git (Claude commits, the user pushes with GitHub Desktop)

- **Allowed:** `git add` and `git commit`, on `main` only, **once at the end of each phase, after the user approves that phase**. Never commit mid-phase or before approval, and never `--amend`.
- **Blocked:** `git push`, `git reset`, `git checkout`, `git stash`, `git rebase`, creating branches (`git branch`, `git switch`, `git worktree`) and changing the remote.
- Reading is fine: `git status`, `git diff`, `git log`.
- At the end of every phase: run `npm run check` and `git status --short`, point out anything that should not be pushed, and propose a commit message: a **Summary** of at most 60 characters and a short **Description**. After the user approves the phase, commit with that message, then show `git log --stat -1` and `git status`.
- Never stage `.env*` files (except `.env.example`), `.claude/settings.local.json`, `node_modules/` or `screenshots/`. Check staged files for real keys, names, photos and phone numbers before committing.
