# Payweek — how this repo works

A UK agency-worker hours and pay tracker. React + Vite + TypeScript, wrapped
with Capacitor for Android, Supabase for data and auth, hosted on Vercel.

## Branches

| Branch | Role |
| --- | --- |
| `main` | **Production.** Vercel's production branch; a push here is what payweek.app serves. |
| `claude/payweek-app-zk4tcb` | **Working branch.** All development happens here. Pushes build as previews and publish nothing. |

Work on the working branch, always. Promote deliberately:

```sh
git checkout main
git merge --ff-only claude/payweek-app-zk4tcb
git push origin main          # this is the deploy
git checkout claude/payweek-app-zk4tcb
```

`--ff-only` on purpose: if it refuses, main has something the working branch
does not, and that is worth looking at rather than merging over.

> Pushing work and publishing it are now two separate actions. Until that
> push to `main`, payweek.app keeps serving whatever was last deployed.

Preview deployments sit behind Vercel authentication (Deployment Protection
is `all_except_custom_domains`), so a preview URL opens for the account owner
and asks anyone else to sign in. Fine for checking your own work; not a link
to send a tester.

The GitHub default branch is still the working branch. That is cosmetic — it
decides where new pull requests point and what a fresh clone checks out, and
nothing about what deploys.

## Before pushing anything

```sh
npm run typecheck && npm test && npm run lint
```

All three must pass. For a change that touches the site, also:

```sh
npm run build && node scripts/postbuild-web.mjs && npm run check:csp
```

`check:csp` serves `dist` with the exact headers `vercel.json` declares and
loads every shipped page in a real browser. A blocked script is a blank
screen, not an error anybody sees, so this is not optional after touching
`vercel.json` or adding a third-party script.

## Things that look like successful builds and are not

- **A missing `.env`.** Vite bakes `VITE_SUPABASE_*` in at build time. Without
  the file the build *succeeds* and produces an app that throws on launch. No
  warning, no failed step.
- **`npm run vercel-build` before `cap sync`.** It swaps the landing page over
  `index.html`, and Capacitor loads `index.html` from the bundle — that ships
  the marketing site as the Android app, all the way to a signed bundle, with
  every check passing. Always `npm run build` for Android, and run
  `npm run verify:android` after `cap sync`; the release script does.

## Generated assets — never edit the output

| Command | Produces |
| --- | --- |
| `node scripts/make-site-shots.mjs` | `public/shots/` — the app screenshots on payweek.app |
| `node scripts/make-play-screenshots.mjs` | `assets/play/screenshots/` — the Play listing |
| `node scripts/make-posts.mjs` | `assets/posts/` — the social graphics |
| `node scripts/make-banners.mjs` | `assets/banners/` — the profile banners, Instagram highlight covers and the avatar |
| `node scripts/make-stories.mjs` | `assets/social/` — the Instagram stories |
| `node scripts/make-overlay.mjs` | `assets/qr/` — the printed scan overlays |
| `node scripts/make-email.mjs` | `public/email/hero.png` + the email preview |
| `node scripts/make-takehome-shots.mjs <dir>` | review shots of the take-home estimate |

The service worker's precache list in `dist/sw.js` is written by
`scripts/postbuild-web.mjs`, because Vite hashes every asset filename. The
placeholder it fills is `const PRECACHE = []` in `public/sw.js` — rename that
and the build fails loudly rather than shipping an app that cannot open
offline.

All of them need `npx vite --port 5199` running first, and all of them take
their app imagery from `src/shots.tsx` against the real components — so a
screen change shows up in the next run instead of quietly going stale. Every
one fails loudly on a wrong size or a blank render.

`scripts/release.ps1` takes a Windows checkout to a signed Android bundle
and, with a Play service-account key set up (`docs/PLAY_API_SETUP.md`),
uploads it and starts the Production release through
`scripts/play-upload.mjs`. Each release needs a bumped `versionCode` and
its notes in `android/play/release-notes/<versionCode>.en-GB.txt`; `npm test`
fails if that file is missing or over 500 characters. `docs/UPLOAD_NOW.md`
is the whole sitting including the keystore.

## Never

- Commit `.env`, `android/keystore.properties`, or any `.jks`. All gitignored.
  **This repository is public.**
- Commit, paste or put in the repo the Play service-account key
  (`play-service-account.json`). It lives in `%USERPROFILE%\.payweek\`, and
  `play-upload.mjs` refuses one inside the checkout.
- Email, paste or commit the upload keystore. Losing it means `app.payweek`
  can never be updated again; leaking it means somebody else can update it.
- Claim Payweek *is* legal or financial advice, or that its take-home figure
  is a payslip. Since Oct 2026 it does estimate tax and NI from a tax code
  (`src/lib/tax/`), so the old "does not calculate tax" line is gone — but the
  distinction it protected still holds and every surface has to keep it:
  **NI is exact** (Class 1 is per-period and never reconciled), **income tax is
  an estimate** on the Week 1 basis, because the app cannot see other jobs or
  the year to date. Rates live in `src/lib/tax/rates.ts` with their sources and
  the date they were checked; they move every April, and that file is the only
  place they appear.
