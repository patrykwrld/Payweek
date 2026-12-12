# 1.4.0 (6): the build that puts take-home on the phone

## Why this release exists

The take-home estimate (tax, NI, student loan, pension) has been in the code
since 27 Oct and on payweek.app/app since then. As far as
can be told from outside the Play Console, it has never reached a phone
through Play. The build on Play almost certainly comes from before the
feature existed. The evidence on 12 Dec 2026:

- The public listing still says "It does not calculate tax or National
  Insurance". That text was replaced in `docs/STORE_LISTING.md` at the same
  time the feature landed, and was never pasted in.
- 0 of 30 accounts have ever saved a tax code. On the phone the field
  wasn't there. On the web, the prompt only appeared once the current week
  had pay logged.

Android apps run the code bundled into the `.aab`. Deploying the website
changes nothing on a phone. Only an upload does.

## What's in it, beyond 1.3.0

- **A tax code per agency.** Every agency is its own employer, with its own
  payroll, NI threshold, student-loan threshold and code. The Week screen
  used to pool the week's pay across agencies and work it out once. That
  charged NI against one threshold, about £8.88 too much on a typical
  two-agency week, and NI is the figure the app says is exact. It also gave
  the personal allowance to every agency.
  - Each agency is now worked out on its own pay and the results added up.
  - An agency can carry its own code (BR for a second job) under
    *Pay day and tax* on the agency screen.
  - Two agencies both on the allowance code get a warning and a link to
    the likely second job.
  - Needs the `agency_tax_code` migration, applied to the live project on
    12 Dec 2026. Older builds ignore the new column.
- **Findable.** "Add your tax code" shows on the Week screen before the first
  shift (it used to need pay logged this week first) and on Payday. It lands
  on the field, scrolled to and focused, instead of the top of Setup.

## Build

`docs/UPLOAD_NOW.md` Parts 0–3, unchanged: keystore, machine, then
`.\scripts\release.ps1`, then install the bundle on your phone and look. The
script reads the version from `android/app/build.gradle` and should print
`versionName 1.4.0, versionCode 6`.

On the phone before uploading:

1. Setup → Tax code → `1257L` → Save. The Week card shows a take-home line.
2. With two agencies that both have shifts this week, the amber "allowance is
   counted at 2 agencies" line appears. Tap it, put `BR` in, save. The line
   goes and the tax goes up.

## Upload, to production this time

Play Console → **Test and release → Production → Create new release**.

1. Upload `android\app\build\outputs\bundle\release\app-release.aab`.
2. **Release name:** `1.4.0 (6)`
3. **Release notes**, `en-GB`. Play's limit is 500 characters; this is about
   370:

```
See what you'll actually take home.
• Add your tax code in Setup and every week shows your pay after tax, NI, student loan and pension
• Work for two agencies? Each gets its own tax code, worked out the way payroll does
• Night shifts logged the morning after now land on the right day
• Share your week as a picture
• Fixes and speed-ups

The take-home figure is an estimate, not a payslip.
```

4. **Review release → Start rollout to Production.** A staged rollout (say
   20%) is fine. Users get it once it's been reviewed, often within a day.

The closed track can stay where it is; testers get production too.

## Then the listing

**Grow → Store presence → Main store listing**:

- **Full description:** paste the block from `docs/STORE_LISTING.md`. The
  live one still says the app doesn't do tax, which will be false the moment
  1.4.0 is out.
- **Phone screenshots:** `assets\play\screenshots\` (Part 5 of
  `UPLOAD_NOW.md` has the order).

## What people see after updating

Nothing changes until they add a tax code: gross figures, same as before,
plus one "add your tax code" line on Week and Payday. That's on purpose. A
take-home figure on the wrong code is worse than none.
