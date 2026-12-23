# Midnight to Sunrise

A birthday surprise website. You fill in one form and get a private link. She opens it on her phone and scrolls through one night: the clock starts at 11:59 PM, and her scrolling moves time until sunrise. Her name appears in the stars, photos hang on a string of lights, lanterns carry short notes, a letter writes itself, she blows out a candle, and the sun comes up over a garden.

Try the demo (made-up people, no setup needed): run it locally and open `/w/demo`.

---

## Contents

1. [What you need](#1-what-you-need)
2. [Run it on your computer](#2-run-it-on-your-computer)
3. [The settings](#3-the-settings)
4. [Set up MongoDB Atlas (the database)](#4-set-up-mongodb-atlas-the-database)
5. [Set up Cloudinary (photo storage)](#5-set-up-cloudinary-photo-storage)
6. [Fill in .env.local and check it](#6-fill-in-envlocal-and-check-it)
7. [Create the admin](#7-create-the-admin)
8. [Make a wish](#8-make-a-wish)
9. [Go live on Vercel](#9-go-live-on-vercel)
10. [After it is live: check on a real phone](#10-after-it-is-live-check-on-a-real-phone)
11. [Common problems and fixes](#11-common-problems-and-fixes)
12. [Commands](#12-commands)
13. [Privacy](#13-privacy)

---

## 1. What you need

- **Node.js 22 or newer** and **npm** (check with `node -v`).
- **Git** and a **GitHub** account (the code lives there).
- Free accounts at **MongoDB Atlas** (stores the wishes), **Cloudinary** (stores the photos) and **Vercel** (runs the website).

You only need the accounts for real wishes. The demo works without any of them.

## 2. Run it on your computer

```bash
git clone https://github.com/<your-account>/birthday-wish.git
cd birthday-wish
npm install
npm run dev
```

Open <http://localhost:3000/w/demo> and tap the clock. Scroll slowly.

For a faster, real-world feel, use a production build instead:

```bash
npm run build
npm start
```

To open it on your phone on the same Wi-Fi, run `npm run build` and then `npm run start:lan`, and open `http://<your-computer's-IP>:3000/w/demo` on the phone. (The "blow with mic" button only appears on `https://` or `localhost`. Tapping the flame always works.)

## 3. The settings

The website reads these settings (environment variables). Locally they go in a file called `.env.local`. On Vercel they go in the project settings. **This README only lists the names. Never put the values in any file that git tracks.**

| Name | What it is | Where you get it |
| :- | :- | :- |
| `MONGODB_URI` | The database connection string | MongoDB Atlas, step 4 |
| `SESSION_SECRET` | A long random string (at least 32 characters) that signs the admin's sign-in cookie | You make it, step 6 |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name | Cloudinary, step 5 |
| `CLOUDINARY_API_KEY` | Your Cloudinary API key | Cloudinary, step 5 |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API secret | Cloudinary, step 5 |
| `NEXT_PUBLIC_SITE_URL` | Optional. The site's public address, for example your own domain | You choose it, step 9 |

If `NEXT_PUBLIC_SITE_URL` is missing, or still a `localhost` address on Vercel, the site uses Vercel's production address on its own (Vercel provides it as `VERCEL_PROJECT_PRODUCTION_URL`).

## 4. Set up MongoDB Atlas (the database)

1. Sign in at <https://cloud.mongodb.com> and create a **free cluster** (M0). Pick a region close to you.
2. **Database Access** → **Add New Database User**. Choose "Password", pick a user name, and use **Autogenerate Secure Password**. Copy the password somewhere safe. Give it **Read and write to any database**.
3. **Network Access** → **Add IP Address**:
   - Add **your current IP** (so your computer can connect).
   - For Vercel, add **`0.0.0.0/0`** ("allow access from anywhere"). Vercel's servers do not have fixed addresses, so this is the usual setting. Your database is still protected by the user name and the strong password.
4. **Database** → **Connect** → **Drivers**. Copy the connection string. It looks like `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`.
5. Put your password in place of `<password>`, and add a database name before the `?`, for example `...mongodb.net/birthday-wish?retryWrites=...`. This full string is your `MONGODB_URI`.

If your password has special characters such as `@`, `/` or `:`, either let Atlas autogenerate one without them, or URL-encode them.

## 5. Set up Cloudinary (photo storage)

1. Sign up at <https://cloudinary.com> (the free plan is enough).
2. Open **Settings** (the gear) → **API Keys**.
3. Copy the **Cloud name**, the **API Key** and the **API Secret**. These are `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`.

You do not need an upload preset: the site signs every upload itself, only for signed-in admins. Each wish's photos go into their own folder, `birthday-wish/<wish id>`. Deleting a wish deletes its photos too.

## 6. Fill in .env.local and check it

1. Copy the example file:

   ```bash
   cp .env.example .env.local
   ```

2. Open `.env.local` in your editor and fill in each value.
3. For `SESSION_SECRET`, make a random string with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

4. Check everything (it prints only "set" or "missing" for each name, then "ok" for MongoDB and Cloudinary, never a value):

   ```bash
   npm run check:env
   ```

`.env.local` is ignored by git, so it never leaves your computer.

## 7. Create the admin

There is one admin (you). There is no sign-up page and no default password.

```bash
npm run create-admin
```

It asks for an email and a password in the terminal (the password is hidden and must be at least 10 characters). Run the same command again later to reset the password; that also signs out every other device.

The admin is stored in your MongoDB database. If your `.env.local` points to the same database as Vercel, the admin you create on your computer also works on the live site.

## 8. Make a wish

1. Run the site (`npm run dev`, or the live site) and open `/admin`. Sign in.
2. Click **New wish** (or **Start from sample** to see every field filled in).
3. Fill in her name, the photos (up to 15; they are shrunk on your device before upload), the short reasons, the letter, the candle and the ending. Everything saves by itself.
4. Watch the **live preview** next to the form (on a phone, use the Preview tab).
5. Optional: set an **unlock time**. Before it, the link shows only a countdown, with nothing about her in the page.
6. Click **Publish**, then **Copy link**, and send it to her.
7. Later edits stay private until you click **Update live wish**. **Unpublish** hides it again; **Delete** removes it and its photos for good.

## 9. Go live on Vercel

Do steps 4 to 7 first, so the database, Cloudinary and the admin are ready.

1. Push the code to your GitHub repository (with GitHub Desktop or `git push`).
2. Sign in at <https://vercel.com> with GitHub. Click **Add New…** → **Project**, and **Import** the `birthday-wish` repository.
3. Vercel detects **Next.js**. Leave the build settings as they are.
4. Open **Environment Variables** and add, one by one, for **Production** (and Preview if you want previews to work):
   - `MONGODB_URI`
   - `SESSION_SECRET`
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `NEXT_PUBLIC_SITE_URL`: only if you use your own domain (for example `https://wish.example.com`). Otherwise leave it out; the site uses your `*.vercel.app` address. **Do not copy the `localhost` value from `.env.example`.**
5. Click **Deploy** and wait for it to finish.
6. Open `https://<your-project>.vercel.app/w/demo` to check the demo, then `/admin` to sign in.
7. Make a test wish, publish it, and open the link on your phone.
8. Optional: **Settings** → **Domains** to add your own domain. Then set `NEXT_PUBLIC_SITE_URL` to it and **redeploy** (Deployments → the latest one → **Redeploy**).

**Whenever you change an environment variable on Vercel, redeploy.** Settings are read when the site is built.

## 10. After it is live: check on a real phone

Automated tests cannot copy everything a real phone does. Before you send the real link, open a test wish:

- On an **iPhone in Safari**, and with the **ringer switch on silent**: the music should still play after the first tap.
- On a **mid-range Android phone in Chrome**.
- **Inside WhatsApp and Instagram** (send the link to yourself and tap it there).
- Check that the clock and the mute button are not under the notch, that nothing jumps when the address bar hides or shows, that the candle works by tapping (and by blowing, where the mic is allowed), and that the sunrise reaches the garden.
- Turn on **Reduce Motion** (iPhone: Settings → Accessibility → Motion) and scroll the whole story.
- Send the link in **WhatsApp** and check the preview: a night sky and "Something is waiting for you", never her name or photos.

## 11. Common problems and fixes

| What you see | Why | Fix |
| :- | :- | :- |
| `/admin` says **Almost ready** and lists names | Those settings are missing | Add them to `.env.local` (or Vercel) and restart (or redeploy). Run `npm run check:env`. |
| `check:env` says MongoDB **could not reach the cluster** | Your IP is not allowed | Atlas → Network Access → add your current IP. |
| `check:env` says **user name or password … is wrong** | Wrong password in `MONGODB_URI`, or special characters | Reset the database user's password in Atlas (autogenerate) and update `MONGODB_URI`. |
| The live site says **This couldn't load just now** | Vercel cannot reach the database | Atlas → Network Access must include `0.0.0.0/0`; check the cluster is running; check `MONGODB_URI` on Vercel; redeploy. |
| Sign-in works locally but not on Vercel | `SESSION_SECRET` missing or shorter than 32 characters on Vercel | Add a long one on Vercel and redeploy. |
| **Too many tries. Wait … minutes** | Five wrong passwords in 15 minutes | Wait, then try again. Forgot it? Run `npm run create-admin` to reset. |
| Photo upload fails | Cloudinary settings wrong or missing | Check the three `CLOUDINARY_` settings; run `npm run check:env`. |
| Photos show as blank cards on the live site | `CLOUDINARY_CLOUD_NAME` was added after the last build | Redeploy on Vercel. |
| The copied link starts with `localhost` | `NEXT_PUBLIC_SITE_URL` is set to `localhost` outside Vercel, or was set after the build | Fix or remove it, then redeploy. |
| WhatsApp shows no preview, or an old one | WhatsApp caches previews per link | Make sure the link starts with `https://`. Send it again with `?v=2` at the end to get a fresh preview. |
| No "blow with mic" button | No mic access here (in-app browsers often block it, and the mic needs `https://`) | Tapping or holding the flame works the same. |
| No sound | Sound starts only after the first tap, and phones can be muted | Tap the clock, turn the volume up, and check the mute button at the top left. |
| `npm install` warns about a peer dependency for ESLint | A known, harmless mismatch | Ignore it; `npm run lint` works. |

## 12. Commands

```bash
npm run dev           # development server on http://localhost:3000
npm run build         # production build
npm start             # serve the production build
npm run start:lan     # serve it to phones on the same Wi-Fi
npm run lint          # ESLint
npm run check         # lint + JavaScript-only check + production build
npm run check:env     # are the settings ready? (names and "ok" only, never values)
npm run create-admin  # create the admin, or reset the password
npm test              # every automated test (Playwright; needs `npx playwright install` once)
npm run test:admin    # admin tests only
npm run test:perf     # speed tests with a 4x slower CPU
node scripts/make-og-image.mjs http://localhost:3000   # remake the link-preview picture (with `npm start` running)
```

The automated tests never touch your real database or Cloudinary: the admin tests use a throwaway in-memory database and a fake upload service, and the story tests run with every secret blanked out.

## 13. Privacy

- This repository is public. It holds no real names, photos, phone numbers, letters, keys or passwords. The demo uses made-up people and free-licence stock photos (credits in `public/demo/CREDITS.md`).
- Real wishes live only in your MongoDB database and your Cloudinary account. Settings live only in `.env.local` and in Vercel.
- Wish pages are never indexed by search engines, and the link preview never shows anything from the wish.
- The mic is used only after she taps "blow with mic". It is analysed on her phone and never recorded or sent anywhere.
