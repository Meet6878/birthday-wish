---
paths:
  - "src/app/**"
  - "src/lib/**"
  - "src/models/**"
  - "src/actions/**"
---

# Data and security rules

Flows (unlock, upload, session, caching) are described in `docs/ARCHITECTURE.md` §5 to §8. The plain-text rule for user text is in `.claude/rules/general.md`.

## Cache Components (keep it on)

1. `cacheComponents: true` and `partialPrefetching: true` stay in `next.config.mjs`.
2. `await params`, `cookies()`, `connection()` and database reads happen inside a component wrapped in `<Suspense>`, never at the top of a page or layout, or the build fails.
3. Read a wish with a `'use cache'` function plus `cacheLife(...)` and `cacheTag('wish:' + slug)`. Return plain objects: `.lean()`, then serialise (`_id` → string, Dates → ISO strings). Never return Mongoose documents. Return `null` for "not found" instead of throwing.
4. Call `updateTag('wish:' + slug)` in the Server Action after every publish, update live, unpublish and delete. Autosaves change only the working copy, which is never cached, so they skip it (it would re-render the editor on every save).
5. No `cookies()`, `headers()`, `connection()` or `Date.now()` inside a `'use cache'` scope. Read them outside and pass values in.

## The unlock time is checked on the server

6. In the wish page: `await connection()`, then compare `Date.now()` with `unlockAt`. If it is too early, render only `<Locked>` with `unlockAt` and `serverNow`. Her name, photos, reasons and letter must not appear in the HTML or the RSC payload. When the countdown ends, the client calls `router.refresh()`.
7. Metadata and OG images for `/w/*` are generic and never read the wish.

## Database

8. One Mongoose connection cached on `globalThis`. Models are registered with `mongoose.models.Wish || mongoose.model('Wish', schema)`.

## Secrets and boundaries

9. Every file that touches a secret, the database or Cloudinary starts with `import "server-only"`. Only `NEXT_PUBLIC_*` values may reach the browser.
10. The browser only ever receives a `PublicWish` from `buildPublicWish()`, with no `publicId`, `_id`, status or timestamps.
11. Missing env vars never crash a page: `/admin` shows `SetupMessage` naming them; `/w/demo` needs none.

## Session and actions

12. Every admin page calls `requireAdmin()` (redirects to `/admin/login`); every Server Action and route handler calls `getAdmin()` first and refuses without a session (`{ ok: false, error: 'signed-out' }` or 401), then validates input with the shared zod schema (`safeParse`), then acts. `proxy.js` is only an early redirect, never the protection.
13. The session cookie is HMAC-signed with `SESSION_SECRET`, `httpOnly`, `sameSite: 'lax'`, `secure` in production. Verify with `timingSafeEqual`.
14. Login attempts are limited: 5 failures per 15 minutes per IP + email and 30 per IP, stored in MongoDB with a TTL index (serverless-safe). A wrong email and a wrong password get the same message and take the same time.
15. Passwords are hashed with `scrypt` (`node:crypto`, random salt). No auth library, no sign-up page, and no default email or password anywhere. The admin is created only by `npm run create-admin`. Changing the password bumps `sessionVersion`, which signs out other devices.

## Uploads

16. Sign only the parameters we choose: timestamp, our folder `birthday-wish/<wishId>`, and allowed formats. Never sign parameters sent by the client. Photos are at most 10 MB, and one MP3 of at most 8 MB.
17. Photos are shrunk in the browser before upload, and HEIC is handled. On save, the server checks the URL host and folder, and verifies new assets with the Cloudinary Admin API.
18. Deleting a wish destroys its photos, music and folder in Cloudinary. Photos removed from a wish are destroyed on save, unless the live copy still uses them.
19. Automated tests never use the real database or Cloudinary: they run against `scripts/test-server.mjs` (in-memory MongoDB, `MEDIA_FAKE_DIR`).

## Visibility

20. Wish pages and `/admin` are `noindex, nofollow` (metadata plus `robots.js`). Visitors see only the `live` copy. Drafts render only for the signed-in admin; everyone else gets `notFound()`, the same as unpublished and deleted wishes.
