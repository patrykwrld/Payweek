# 1.5.0 (7): take-home, and the first ten minutes

This replaces 1.4.0 (6) as the next production upload. Play was still on the
2 Dec build on 14 Dec 2026, so 6 was never uploaded. If 6 was never
uploaded, skip it: version codes only have to rise, and 7 contains
everything 6 did. If 6 is already live or in review, 7 goes on top as normal.

## What's in it

Everything in `docs/RELEASE_1.4.0.md` (take-home after tax, NI, student
loan and pension; a tax code per agency), plus:

- **New visitors start on sign-up.** A phone that has never used Payweek
  opens on "Create my free account". Anyone who has signed in on that phone
  before still gets the sign-in form.
- **"Save and log a shift" opens the shift form** straight after setup.
- **Short payslip → "Send this to <agency>".** Opens the share sheet with a
  polite, editable message: both figures, the difference, every shift.
- **The break copied from the last shift is shown**, with a "No break"
  button. It used to be reused silently.
- **Returning users skip the intro** on a new phone.
- **Pay weeks can be corrected.** Tap a week on Payday to change or remove
  the payslip figure, or open any of its shifts to fix it. Re-checking a
  week now replaces its payslip instead of saving a second one beside it.
  The database holds one payslip per agency week (`one_payslip_per_week`,
  applied 16 Dec 2026).
- **Clock in and Repeat never log to an archived agency.** They use its
  active replacement. The live database already un-archives an agency that
  gets a current shift, so older builds are covered too.
- **Late email links say what happened.** Opening the confirmation link
  later, or on another device, shows "email confirmed, sign in below" with
  the username filled in. It used to show a blank sign-in screen.

All of it has been live on payweek.app/app since 14 Dec 2026.

## Build (on the Windows machine with the keystore)

`docs/UPLOAD_NOW.md` Parts 0–3, unchanged: `.\scripts\release.ps1`. It
should print `versionName 1.5.0, versionCode 7`. Install the bundle on your
phone and check, before uploading:

1. Week screen shows your real total (not £0.00) and the daily bars match it.
2. Add a shift: if your last shift had a break, the "Same break as last
   shift" line is under the times.
3. Setup → Tax code → `1257L` → Save. The Week card shows a take-home line.

## Upload

**Automatically:** with the Play key set up (`docs/PLAY_API_SETUP.md`, once),
`release.ps1` does all of this. It asks you to type `UPLOAD`, then sends
`1.5.0 (7)` to Production with the notes in
`android/play/release-notes/7.en-GB.txt`. Nothing below is needed.

**By hand**, without the key: Play Console → **Test and release →
Production → Create new release**.

1. Upload `android\app\build\outputs\bundle\release\app-release.aab`.
2. **Release name:** `1.5.0 (7)`
3. **Release notes**, `en-GB` (478 of Play's 500 characters):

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

4. **Review release → Start rollout to Production.** A staged rollout is
   fine. Users get it after review, often within a day.

## Then the listing, if not done with 1.4.0

**Grow → Store presence → Main store listing → Full description:** paste
the block from `docs/STORE_LISTING.md`. If the live one still says the app
doesn't calculate tax, that becomes false once this is out.
