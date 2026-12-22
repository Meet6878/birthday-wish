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
4. Call `updateTag('wish:' + slug)` in the Server Action after every save, publish, unpublish and delete.
5. No `cookies()`, `headers()`, `connection()` or `Date.now()` inside a `'use cache'` scope. Read them outside and pass values in.

## The unlock time is checked on the server

6. In the wish page: `await connection()`, then compare `Date.now()` with `unlockAt`. If it is too early, render only `<Locked>` with `unlockAt` and `serverNow`. Her name, photos, reasons and letter must not appear in the HTML or the RSC payload. When the countdown ends, the client calls `router.refresh()`.
7. Metadata and OG images for `/w/*` are generic and never read the wish.

## Database

8. One Mongoose connection cached on `globalThis`. Models are registered with `mongoose.models.Wish || mongoose.model('Wish', schema)`.

## Secrets and boundaries

9. Every file that touches a secret, the database or Cloudinary starts with `import "server-only"`. Only `NEXT_PUBLIC_*` values may reach the browser.
10. The browser only ever receives a `PublicWish` from `buildPublicWish()`, with no `publicId`, `_id`, status or timestamps.
11. Missing env vars never crash a page: `/create` shows `SetupMessage` naming them; `/w/demo` needs none.

## Session and actions

12. Every Server Action and the upload-signing route call `requireCreator()` first, then validate input with the shared zod schema (`safeParse`), then act.
13. The session cookie is HMAC-signed with `SESSION_SECRET`, `httpOnly`, `sameSite: 'lax'`, `secure` in production. Verify with `timingSafeEqual`.
14. Passcode attempts are limited: 5 failures per 15 minutes per hashed IP, stored in MongoDB with a TTL index (serverless-safe).

## Uploads

15. Sign only the parameters we choose: timestamp, our folder `birthday-wish/<wishId>`, and allowed formats. Never sign parameters sent by the client. Photos are at most 10 MB, and one MP3 of at most 8 MB.
16. Photos are shrunk in the browser before upload, and HEIC is handled. On save, the server checks the URL host and folder, and verifies new assets with the Cloudinary Admin API.
17. Deleting a wish destroys its photos, music and folder in Cloudinary. Photos removed from a wish are destroyed on save.

## Visibility

18. Wish pages are `noindex, nofollow` (metadata plus `robots.js`). Drafts render only for the creator; everyone else gets `notFound()`, the same as unpublished and deleted wishes.
