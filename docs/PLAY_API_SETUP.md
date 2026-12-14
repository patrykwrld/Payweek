# Let release.ps1 upload to Play: one-time setup

After this, `.\scripts\release.ps1` builds, signs **and** uploads, and starts
the Production release on its own. You type `UPLOAD` once to confirm. It
takes about 15 minutes, once, all in a browser on the Windows machine.

What you're making is a **service account**: a robot user on your Play
account that can release Payweek and nothing else. Its key is a JSON file.
**Treat that file like the upload keystore.** Anyone holding it can push a
release of Payweek. It never goes in the repository (which is public), in
an email, or in a chat.

## 1 · A Google Cloud project with the Play API switched on

1. Open <https://console.cloud.google.com/projectcreate>, signed in as the
   Play Console owner. Name it `payweek-release` → **Create**.
2. Open
   <https://console.cloud.google.com/apis/api/androidpublisher.googleapis.com/>
   with that project selected (top bar) → **Enable**.

No billing account is needed for this API.

## 2 · The service account and its key

1. <https://console.cloud.google.com/iam-admin/serviceaccounts> → same
   project → **Create service account**.
2. Name: `play-uploader`. **Create and continue**. Skip the two optional
   steps (no roles here; Play grants its own) → **Done**.
3. Click the new account → **Keys** → **Add key → Create new key → JSON →
   Create**. A `.json` file downloads.
4. In PowerShell, move it out of Downloads to where release.ps1 looks:

   ```powershell
   New-Item -ItemType Directory -Force "$env:USERPROFILE\.payweek" | Out-Null
   Move-Item "$env:USERPROFILE\Downloads\payweek-release-*.json" "$env:USERPROFILE\.payweek\play-service-account.json"
   ```

5. Copy the account's email address (`play-uploader@payweek-release.iam.gserviceaccount.com`
   or similar). Step 3 needs it.

> "Key creation is disabled" means an organisation policy blocks keys
> (`iam.disableServiceAccountKeyCreation`). It only applies to projects under
> a Google Workspace organisation. Create the project under **No
> organisation** instead.

## 3 · Let it release Payweek

1. <https://play.google.com/console/users-and-permissions> → **Invite new
   users**.
2. Email: the service account's address from step 2.5.
3. **App permissions → Add app → Payweek**, and tick:
   - Release to production, exclude devices, and use Play App Signing
   - Release apps to testing tracks
   - Manage testing tracks and edit tester lists

   Leave **Account permissions** empty. It needs nothing else.
4. **Invite user** → confirm. There is no email to accept; it's active.

## 4 · Check it

```powershell
powershell -ExecutionPolicy Bypass -File C:\dev\Payweek\scripts\release.ps1 -CheckPlay
```

It ends with **The key works**, and prints what Production is serving now.
Nothing is built or uploaded.

**"The caller does not have permission"** right after setting up is normal.
A new service account can take up to **36 hours** before Play honours it.
Try again tomorrow, then check step 3 was saved against Payweek.

## Releasing from now on

1. Bump `versionCode` and `versionName` in `android/app/build.gradle`.
2. Write the notes to `android/play/release-notes/<versionCode>.en-GB.txt`
   (500 characters at most; `npm test` checks the file exists and fits).
3. Run `release.ps1`. If a phone is plugged in with USB debugging, it
   installs the build there first. Look at it, then type `UPLOAD`.

Useful switches:

| Switch | Does |
| --- | --- |
| `-Rollout 0.2` | Staged rollout to 20% of users; raise it in Play Console later |
| `-Track internal` | Internal testing instead of Production |
| `-Yes` | No `UPLOAD` prompt, for unattended runs |
| `-NoUpload` | Build and sign only, the old way |
| `-ReplaceInReview` | If something is already in review, cancel it and send everything together. Without it the script stops and says so. |

What still needs a person in Play Console: the store listing text and
screenshots, and anything Play flags in review.

## If the key ever leaks

Cloud Console → Service accounts → `play-uploader` → **Keys** → delete the
key. It stops working at once. Then make a new one (step 2.3). Play Console
users and permissions don't change.
