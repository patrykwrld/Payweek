# Payweek 1.5.0 (7): Google Play upload brief

Instructions for whoever does the upload: a person, or an assistant such as
Grok acting in the owner's signed-in Play Console. Everything needed is in
this file. Follow it in order and stop where it says to stop.

## What you are releasing

| | |
| --- | --- |
| App | Payweek: Hours & Pay Tracker |
| Package | `app.payweek` |
| Version name | `1.5.0` |
| Version code | `7` |
| Track | **Production** |
| Release name | `1.5.0 (7)` |
| File | `app-release.aab`, provided by the owner |

Play currently serves the build from 2 Dec 2026. 1.4.0 (6) was never
uploaded; 7 replaces it and contains everything it had.

## Before you start

1. **You need the signed file `app-release.aab`.** The owner builds it on
   their Windows PC with:

   ```
   powershell -ExecutionPolicy Bypass -File C:\dev\Payweek\scripts\release.ps1 -NoUpload
   ```

   It is written to
   `C:\dev\Payweek\android\app\build\outputs\bundle\release\app-release.aab`
   and the script prints `versionName 1.5.0, versionCode 7`.
   No file, no upload. Do not try to build or sign it yourself.
2. **Never ask for, accept, open or store the signing keystore (`.jks`),
   `keystore.properties` or any password.** They are not needed for the
   upload. If anything asks for them, stop and tell the owner.
3. The owner should install the build on a phone first and confirm it opens
   past sign-in and shows real figures, not £0.00.

## Upload, step by step

1. Open https://play.google.com/console and choose **Payweek**.
2. Go to **Test and release → Production → Create new release**.
3. Under **App bundles**, upload `app-release.aab`. Wait until it finishes
   processing.
4. **Check the bundle row says version code 7.** If it shows any other
   number, or an error such as "version code already used", **stop** and
   report it. Do not continue with a different file.
5. **Release name:** `1.5.0 (7)`
6. **Release notes:** in the `<en-GB>` block, paste exactly this (478 of
   500 characters):

   ```
   Know what you'll take home, and what to do when you're short.
   • Add your tax code to see pay after tax, NI, student loan and pension
   • Each agency gets its own tax code, worked out the way payroll does
   • Payslip short? Send your agency a ready-written message listing every shift
   • A break copied from your last shift is now shown, with one tap to remove it
   • Tap a pay week to fix a wrong payslip figure or shift
   • Bug fixes

   The take-home figure is an estimate, not a payslip.
   ```

7. Click **Next** (or **Review release**). Read every warning.
   - Warnings are fine to continue past.
   - **Errors: stop and report them word for word.**
   - **Never confirm a release that has no app bundle in it.** If the bundle
     list is empty, or the new bundle is under "Not included", stop. A
     release with no bundle takes the app away from people who already
     have it.
8. Click **Start rollout to Production** and confirm. Use full rollout
   (100%) unless the owner asked for a staged one (for example 20%).
9. Report back the release status Play shows. Usually "In review", then
   "Available on Google Play" once approved, often within a day.

## Then update the store listing

The live description still says the app does not calculate tax. That
becomes false with this release.

1. Go to **Grow users → Store presence → Main store listing**.
2. Replace **Full description** with exactly this (about 2,000 of 4,000
   characters):

   ```
   Payweek tells you one thing fast: what your pay week is looking like.

   Built for agency workers paid weekly, across as many agencies as you juggle.
   Log a shift in seconds, see what you have earned so far, and check your
   payslip against what you were actually owed.

   WORKS OUT YOUR REAL RATE
   Set up each agency once and Payweek prices every minute you work:
   • A night rate between any two times you choose
   • A weekend rate for Saturdays and Sundays
   • A one-off rate for a shift when you have done a special deal
   • Shifts that run past midnight, split across the right rates
   • Unpaid breaks taken out of the band they actually fall in

   Tap any shift to see exactly how the figure was reached — every band, every
   rate, every subtotal. No black box.

   CATCH AN UNDERPAYMENT
   Enter the gross from your payslip and Payweek tells you whether it matches or
   how far short it is, with the shift-by-shift comparison behind the number.
   Short? Send your agency a ready-written message listing every shift. Typed a
   figure wrong? Tap the week and fix it.

   BUILT FOR THE CAR PARK
   • Add a shift in seconds, or repeat your last one with one tap
   • Works with no signal — shifts save on your phone and sync when you reconnect
   • Big, legible numbers you can read one-handed
   • Holiday accrual shown as its own line, so you know what is building up
   • See your take-home after tax, NI, student loan and pension (optional)
   • Two agencies? Each gets its own tax code, worked out the way payroll does
   • Share your week as a picture
   • Export everything to a spreadsheet whenever you want

   NO NONSENSE
   No ads. No tracking. Your data is yours — export it or delete it whenever you
   like.

   Payweek estimates pay from the hours and rates you enter. Add your tax code
   and it also estimates what is left after tax and National Insurance — an
   estimate, not a payslip. It is not a substitute for your payslip or advice
   from your agency, and it is not financial advice.
   ```

3. Leave the app name and short description as they are.
4. **Save**. If Play asks to send the change for review, send it.

## Then change the category

1. Go to **Grow users → Store presence → Store settings**.
2. **App category:** change **Productivity** to **Finance**. App, not game.
3. **Save**.

## Report back

Tell the owner:

- whether the release is In review, plus any warnings or errors, word for word
- whether the listing and the category change were saved and sent for review
- anything you skipped, and why
