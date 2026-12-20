# Prompt for Grok: fix the Play store page

Paste everything in the box into Grok. It touches only the store page,
never the app release.

````text
You are acting for me, the owner of the Android app Payweek (package app.payweek), in my signed-in Google Play Console. Version 1.5.0 (7) is already live. Your job is only the store page: the public listing still shows the old name, the old description, the Productivity category and the old Data safety answers. Make all four match the list below. Work on your own, without checking in with me, except at a STOP, where you halt, change nothing further, and report.

RULES
1. Do not touch releases, app bundles, tracks, testers, countries, prices or user permissions.
2. Never ask for or handle any keystore, password or key. Nothing here needs one.
3. Never delete anything.
4. Paste texts exactly as written: no rewording, no emoji, no dashes added, no spaces at the start or end of a line.
5. If a page looks different from what is described, find the setting by its name. If you are unsure it is the right one, STOP.
6. Copy every warning and error word for word into your report.

STEP 0: CHECK WHAT IS PENDING
1. Open https://play.google.com/console and select Payweek (package app.payweek).
2. Open Publishing overview. If any store listing, store settings or Data safety change is shown as "In review", STOP and report exactly what is in review and since when. Editing during a review can restart it.
3. If changes are listed as "Not sent for review", note them. Continue.

STEP 1: MAIN STORE LISTING
Grow users > Store presence > Main store listing, English (United Kingdom).
1. App name (30 characters):
Payweek: Shift & Payslip Check
2. Short description (77 characters):
Log shifts, see your shift pay and take-home, and catch an underpaid payslip.
3. Full description. Delete all of the current text first, then paste this. Each paragraph is one line on purpose; do not add line breaks inside paragraphs.
-----BEGIN FULL DESCRIPTION-----
Payweek tells you one thing fast: what your pay week is looking like.

Built for agency workers paid weekly, across as many agencies as you juggle. Log a shift in seconds, see what you have earned so far, and check your payslip against what you were actually owed.

WORKS OUT YOUR REAL RATE
Set up each agency once and Payweek prices every minute you work:
• A night rate between any two times you choose
• A weekend rate for Saturdays and Sundays
• A one-off rate for a shift when you have done a special deal
• Shifts that run past midnight, split across the right rates
• Unpaid breaks taken out of the band they actually fall in

Tap any shift to see exactly how the figure was reached: every band, every rate, every subtotal. No black box.

CATCH AN UNDERPAYMENT
Enter the gross from your payslip and Payweek tells you whether it matches or how far short it is, with the shift-by-shift comparison behind the number. Short? Send your agency a ready-written message listing every shift. Typed a figure wrong? Tap the week and fix it.

BUILT FOR THE CAR PARK
• Add a shift in seconds, or repeat your last one with one tap
• Works with no signal. Shifts save on your phone and sync when you reconnect
• Big, legible numbers you can read one-handed
• Holiday accrual shown as its own line, so you know what is building up
• See your take-home after tax, NI, student loan and pension (optional)
• Two agencies? Each gets its own tax code, worked out the way payroll does
• Share your week as a picture
• Export everything to a spreadsheet whenever you want

NO NONSENSE
No ads. No tracking. Your data is yours: export it or delete it whenever you like.

Payweek estimates pay from the hours and rates you enter. Add your tax code and it also estimates what is left after tax and National Insurance. That figure is an estimate, not a payslip. It is not a substitute for your payslip or advice from your agency, and it is not financial advice.
-----END FULL DESCRIPTION-----
4. Leave the icon, feature graphic, screenshots and video alone.
5. Save.

STEP 2: CATEGORY
Grow users > Store presence > Store settings.
1. App category: Finance (App, not Game).
2. Leave tags and contact details alone. Save.

STEP 3: DATA SAFETY
Policy and programs > App content > Data safety > Manage.
1. Keep every existing answer and data type exactly as it is.
2. Under Financial info, tick Other financial info only. Leave Payment info, Purchase history and Credit score unticked.
3. Other financial info: Collected Yes. Shared No. Processed ephemerally No. Optional. Purpose: App functionality only.
4. In the preview, check Other financial info is listed and that these are unchanged: encrypted in transit Yes; users can request deletion Yes; deletion URL https://payweek.app/delete-account.html
5. Save.

STEP 4: FINANCIAL FEATURES (CONFIRM ONLY)
Same App content page > Financial features. It must say "My app doesn't provide any financial features". If it says something else or is blank, select that option and save, and report what it said before. Do not tick Financial advice or Other.

STEP 5: SEND FOR REVIEW
Publishing overview > Send changes for review > confirm. If managed publishing is on, do not press Publish after approval; tell me instead.

REPORT BACK
- What Step 0 showed.
- For steps 1 to 5: done, skipped or stopped, and why.
- Every warning and error, word for word.
- The date and time you sent the changes for review.
````
