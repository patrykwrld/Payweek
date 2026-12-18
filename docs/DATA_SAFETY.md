# Play Console — Data safety answers

The exact answers for **App content → Data safety**, derived from what the code
actually does. Re-check this file whenever data handling changes; a Data safety
form that disagrees with the app's behaviour is a policy violation.

## Where these answers come from

| Claim | Evidence in the repo |
| --- | --- |
| Email is collected | `src/auth/SignIn.tsx` — registration and password reset |
| A username is collected | `src/auth/SignIn.tsx` registration; stored in `profiles.username` (`supabase/migrations/20260803000004_username_signin.sql`) |
| Shifts / agencies / rules / payslips are collected | `supabase/migrations/20260728000001_init.sql` |
| Data is sent off-device | `src/lib/supabase.ts`, `src/lib/queries.ts` |
| Data is encrypted in transit | Supabase client uses HTTPS only |
| Users can delete data | Delete actions in `AgencyDetail`, `ShiftDetail`, `PayslipCheck`, plus Settings → Delete my account (`supabase/functions/delete-account`) |
| Deletion can be requested off-device | `public/delete-account.html`, served at <https://payweek.app/delete-account.html> |
| Users can export data | `src/lib/csv.ts`, `src/lib/download.ts`, Settings → Export my shifts as a spreadsheet |
| No ads, analytics or tracking SDKs | No such dependency in `package.json` |
| Nothing is backed up to Google Drive | `android:allowBackup="false"` plus `res/xml/data_extraction_rules.xml` exclude every domain from cloud backup and device transfer |

## Overview answers

| Question | Answer |
| --- | --- |
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** |
| Do you provide a way for users to request that their data is deleted? | **Yes** |
| Account deletion URL | `https://payweek.app/delete-account.html` |

⚠️ **The account deletion URL is not optional.** Any app that lets people
create an account must give Play a **web page**, reachable by someone who has
already uninstalled the app, explaining how to delete the account. An in-app
button alone is not enough and is a common rejection. `public/delete-account.html`
is that page; it needs nothing from the app bundle so it still works after an
uninstall.

"Collected" here means the data leaves the device and reaches our server, which
it does — Payweek syncs to Supabase.

## Data types

Declare exactly these five. For every one: **Collected = Yes**,
**Shared = No**, **Processed ephemerally = No**, **Required (not optional)**,
purpose **App functionality** only.

### 1. Personal info → Email address
- Collected: Yes · Shared: No
- Purpose: **App functionality** (account creation and sign-in)
- Required: Yes

### 2. Personal info → User IDs
- The username chosen at registration. It identifies the account and is what
  people sign in with.
- Collected: Yes · Shared: No
- Purpose: **App functionality** (account creation and sign-in)
- Required: Yes

> Passwords are not a Data safety data type and are not declared. They are
> never stored by Payweek — Supabase Auth holds a bcrypt hash, and the app
> only ever passes a password straight to it.
>
> **The Have I Been Pwned check is not data sharing and must not be declared
> as such.** When a password is chosen, `src/lib/pwnedPassword.ts` sends the
> first five characters of its SHA-1 hash to `api.pwnedpasswords.com` and
> compares the reply locally. No password, no full hash, no email, no username
> and no identifier of any kind leaves the device, so there is no user data to
> declare. It is described in the privacy policy anyway, because an outbound
> request is an outbound request and people are entitled to know about it.

### 3. Personal info → Name
- Only if you keep the optional display-name field in Settings. It is optional
  for the user, so mark **Optional**.
- Collected: Yes · Shared: No
- Purpose: **App functionality**
- Required: No (users can leave it blank)

### 4. App activity → Other user-generated content
- Covers shifts, agencies, rate rules and payslip figures the user types in.
- Collected: Yes · Shared: No
- Purpose: **App functionality**
- Required: Yes

### 5. Financial info → Other financial info  ⬅ ADD THIS (Nov 2026)
- Play defines this type as "any other financial information such as user
  salary or debts". Since the take-home estimate shipped, Payweek stores a
  **tax code**, a **student loan plan** and a **pension contribution %** when
  the user chooses to enter them (`profiles.tax_code`, `student_loan_plan`,
  `pension_percent` — migrations `…000006` and `…000007`). A student loan is a
  debt and a tax code is a statement about earnings, so this is no longer a
  judgement call the way typed-in pay rates were.
- Collected: Yes · Shared: No
- Purpose: **App functionality**
- Required: **No — optional** (the app works without any of it)
- Declaring a type you arguably did not need to costs nothing. A form that
  under-declares against what the app visibly asks for is a policy violation
  and a reason for the production application to be refused.

## Explicitly NOT collected

Answer **No** to all of these — nothing in the app touches them:

- Location (approximate or precise)
- Financial info — *payment info, purchase history, credit score*. Answer No
  to those three. Payweek never sees a card, bank account or transaction.
  ("Other financial info" is now declared — see type 5 above.)
- Health and fitness · Messages · Photos and videos · Audio files · Files and
  docs · Calendar · Contacts
- App info and performance — no crash logs, no diagnostics, no analytics SDK
- Device or other IDs · Advertising ID

## Security practices section

| Question | Answer |
| --- | --- |
| Data is encrypted in transit | **Yes** — HTTPS between app and Supabase |
| Users can request data deletion | **Yes** |
| Committed to Play Families Policy | Not applicable (not a children's app) |
| Independent security review | **No** |

## Account deletion (required URL)

Play requires **both** an in-app route to deletion and a web URL, for any app
that lets users create an account.

- **In-app:** Settings → **Delete my account**. Two taps, no support ticket.
  It calls the `delete-account` Edge Function, which removes the `auth.users`
  row; every table cascades from it.
- **Deletion URL:** `https://payweek.app/delete-account.html` — live. This is
  the address that goes in the Play form. The privacy policy also covers
  deletion under *Your rights*, but the policy URL is a **different field** and
  putting it here is a rejection.
- What is deleted: the account and all agencies, rate rules, shifts and
  payslips belonging to it
- What is retained: nothing

Test the in-app button with a throwaway account before each release — it is
irreversible, and a broken deletion path is a policy violation.

## Keeping it honest

Two changes would make these answers wrong — if either happens, update this
file and the Play form before shipping:

1. **Adding any analytics or crash reporting** (Firebase, Sentry, …) → you must
   then declare *App info and performance* and probably *Device or other IDs*.
2. **Reading real payslip documents or bank data** (an upload, an open-banking
   link) → declare the matching *Financial info* types, and revisit the
   financial-features declaration. Typed-in tax details are already covered by
   type 5.
