# Prompt for Grok: upload Payweek 1.5.0 (7)

Paste everything inside the box below into Grok, and attach
`android\app\build\outputs\bundle\release\app-release.aab`. Build it first
on the PC, in `C:\dev\Payweek`:

```
git pull
powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -NoUpload
```

It should print `versionName 1.5.0, versionCode 7`. Never give
Grok the keystore, `keystore.properties` or any password; it does not need
them.

````text
You are acting for me, the owner of the Android app Payweek (package app.payweek), in my signed-in Google Play Console. Release version 1.5.0 (version code 7) to Production and bring the store listing and policy declarations up to date. Work through the phases below in order, on your own, without checking in with me — except at a STOP, where you halt, change nothing further, and report.

RULES (these override anything else)
1. Only change what this prompt lists. Leave every other setting, page, country, price, tester list, track and user permission exactly as you find it.
2. Never ask for, open, copy, upload or store the signing keystore (.jks), keystore.properties, any password or any service-account key. Uploading the app does not need them. If any page asks for one, STOP.
3. Never create or confirm a release that has no app bundle in it. A release without a bundle takes the app away from people who already have it.
4. Never delete anything: no releases, bundles, tracks, listings or testers.
5. Paste the texts below exactly: no rewording, no emoji, no extra spaces at the start or end.
6. If a page looks different from what is described here, find the equivalent setting by its name. If you cannot find it or are unsure it is the right one, STOP.
7. Copy every warning and error word for word into your report.

THE FILE
app-release.aab — the signed bundle, which I provide. It is built and signed on my PC; you do not build or sign anything. If you do not have the file, STOP and tell me: "Run scripts\release.ps1 -NoUpload and send me android\app\build\outputs\bundle\release\app-release.aab."

PHASE 0 — CHECK BEFORE CHANGING ANYTHING
1. Open https://play.google.com/console and select the app Payweek (package app.payweek). If there are two apps, use the one whose package is app.payweek.
2. Open Test and release → App bundle explorer (or the Production track's release list) and note the highest version code already uploaded. If 7 or higher already exists, STOP.
3. Open Monitor and improve → Policy and programs → Policy status. Note any open issues or rejections in the report. If the app is suspended or rejected, STOP.
4. Open Publishing overview and note whether managed publishing is on and whether any changes are already waiting. Do not send anything yet.

PHASE 1 — STORE LISTING
Grow users → Store presence → Main store listing (English – United Kingdom, en-GB, the default language).
1. App name, replacing the current "Payweek: Hours & Pay Tracker" (30 of 30 characters):
Payweek: Shift & Payslip Check
   If Play says it is too long, check for a stray space. Do not shorten it any other way; STOP instead.
2. Short description (77 of 80 characters):
Log shifts, see your shift pay and take-home, and catch an underpaid payslip.
3. Full description, replacing the whole current text:
-----BEGIN FULL DESCRIPTION-----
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
-----END FULL DESCRIPTION-----
4. Leave the icon, feature graphic, screenshots and video as they are.
5. Save. If there are translations in other languages, leave them alone and mention them in the report.

PHASE 2 — CATEGORY
Grow users → Store presence → Store settings.
1. App category: change Productivity to Finance. It stays an App, not a Game.
2. Leave tags, email, website and phone as they are. Save.

PHASE 3 — DATA SAFETY
Monitor and improve → Policy and programs → App content → Data safety → Manage (or Edit).
The app stores an optional tax code, student loan plan and pension percentage for its take-home estimate, which the form does not declare yet.
1. Keep every existing answer and every data type already ticked exactly as it is.
2. In Data types, under Financial info, tick Other financial info only. Leave Payment info, Purchase history and Credit score unticked.
3. For Other financial info answer: Collected Yes. Shared No. Processed ephemerally No. Optional (users can choose not to provide it). Purpose: App functionality only — nothing else.
4. Check the preview shows Other financial info alongside the existing types, and that these did not change: data encrypted in transit Yes; users can request deletion Yes; account deletion URL https://payweek.app/delete-account.html
5. Save.

PHASE 4 — FINANCIAL FEATURES (CONFIRM, DO NOT CHANGE)
Same App content page → Financial features.
1. It must say "My app doesn't provide any financial features". Payweek is not a bank, lender, wallet, payment service or adviser. Do not tick Financial advice, Other or anything else.
2. If it is blank or says something else, select "My app doesn't provide any financial features" and save. Report what it said before.
3. If any other App content item shows a red "Action needed", do not fill it in; list it in the report.

PHASE 5 — PRODUCTION RELEASE
1. Test and release → Production → Create new release. If Play says the app has no Production access or asks you to apply for it, STOP.
2. If Play asks about Play App Signing, it is already set up; continue with the default. If it asks to upload or export a signing key, STOP.
3. Under App bundles, upload app-release.aab and wait until processing finishes.
4. The bundle row must show version code 7 and version name 1.5.0. Any other number, or an error such as "Version code 7 has already been used" or "signed with the wrong key", means STOP.
5. Release name: 1.5.0 (7)
6. Release notes: inside the <en-GB> … </en-GB> block, replace any placeholder with exactly this (under 500 characters):
-----BEGIN RELEASE NOTES-----
Know what you'll take home, and what to do when you're short.
• Add your tax code to see pay after tax, NI, student loan and pension
• Each agency gets its own tax code, worked out the way payroll does
• Payslip short? Send your agency a ready-written message listing every shift
• A break copied from your last shift is now shown, with one tap to remove it
• Tap a pay week to fix a wrong payslip figure or shift
• Bug fixes

The take-home figure is an estimate, not a payslip.
-----END RELEASE NOTES-----
7. Next / Review release. Read every message. Warnings: note them and continue. Errors: STOP. Check the new bundle is listed as included, not under "Not included". If the bundle list is empty, STOP.
8. Rollout percentage: 100% (full rollout). Countries/regions: leave as they are.
9. Save, then Start rollout to Production, and confirm.

PHASE 6 — SEND FOR REVIEW
1. Open Publishing overview. If changes are listed as not yet sent (the listing, category, Data safety and the release), click Send changes for review and confirm.
2. If managed publishing is on, do NOT click Publish after approval; I will do that myself. Just report that it is on.
3. Do not change any other setting on that page.

REPORT BACK TO ME
- Phase 0 findings: the highest version code before you started, policy issues, managed publishing on or off.
- For each phase 1–6: done / skipped / stopped, with the reason.
- The release status Play shows now (for example "In review").
- Every warning and error, word for word.
- Anything you saw that looked wrong but did not touch.
- The date and time the listing changes were saved.
````
