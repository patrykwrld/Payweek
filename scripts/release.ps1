<#
.SYNOPSIS
  Everything between a fresh checkout and a release with Google for review.

.DESCRIPTION
  Written to be run unattended — from a phone, over a remote session, by
  somebody who cannot watch the output scroll past. So every step either
  passes loudly or stops the script; nothing continues after a failure, and
  the summary at the end says exactly what to do next.

  It then uploads the bundle to Play through the API and starts the release
  (scripts/play-upload.mjs), once a Play service-account key is set up -
  docs/PLAY_API_SETUP.md, once. Without the key it stops after building and
  prints the manual steps, exactly as before.

  The upload names the bundle it has just sent and checks Play read the same
  versionCode out of it, so the trap in docs/UPLOAD_NOW.md Part 4 (a release
  confirmed with no bundle, which takes the app off people's phones) cannot
  happen here. Before anything goes to Production it asks you to type
  UPLOAD, unless you pass -Yes.

.PARAMETER RepoPath
  Where the checkout lives. Default C:\dev\Payweek.

.PARAMETER Branch
  Branch to build. Default claude/payweek-app-zk4tcb.

.PARAMETER SkipBackup
  Skip the keystore backup. Don't.

.PARAMETER PlayKey
  The Play API service-account key. Default
  %USERPROFILE%\.payweek\play-service-account.json. Never inside the repo.

.PARAMETER Track
  production (default), beta, alpha or internal.

.PARAMETER Rollout
  Share of users for a staged rollout, e.g. 0.2. Default 1, everyone.

.PARAMETER Yes
  Upload without asking. For unattended runs.

.PARAMETER NoUpload
  Build and sign only, like before. The manual steps are printed at the end.

.PARAMETER CheckPlay
  Only check the Play key can see Payweek, then stop. Builds nothing.

.PARAMETER ReplaceInReview
  If something is already in review in Play Console, cancel that review and
  send everything together. Without it the upload stops and says so.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File C:\dev\Payweek\scripts\release.ps1

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File C:\dev\Payweek\scripts\release.ps1 -CheckPlay
#>
param(
  [string]$RepoPath = 'C:\dev\Payweek',
  [string]$Branch   = 'claude/payweek-app-zk4tcb',
  [switch]$SkipBackup,
  [string]$PlayKey  = (Join-Path $env:USERPROFILE '.payweek\play-service-account.json'),
  [ValidateSet('production', 'beta', 'alpha', 'internal')]
  [string]$Track    = 'production',
  [ValidateRange(0.01, 1.0)]
  [double]$Rollout  = 1.0,
  [switch]$Yes,
  [switch]$NoUpload,
  [switch]$CheckPlay,
  [switch]$ReplaceInReview
)

$ErrorActionPreference = 'Stop'

# ASCII on purpose. Windows PowerShell 5.1 writes the console in the OEM
# code page, so box-drawing characters arrive as mojibake and the output
# looks broken before anything has gone wrong.
function Step([string]$Name) {
  Write-Host ''
  Write-Host "-- $Name " -ForegroundColor Cyan -NoNewline
  Write-Host ('-' * [Math]::Max(0, 60 - $Name.Length)) -ForegroundColor DarkGray
}

function Ok([string]$Msg)   { Write-Host "  OK    $Msg" -ForegroundColor Green }
function Info([string]$Msg) { Write-Host "  ..    $Msg" -ForegroundColor Gray }
function Warn([string]$Msg) { Write-Host "  WARN  $Msg" -ForegroundColor Yellow }

function Die([string]$Msg, [string]$Fix) {
  Write-Host ''
  Write-Host "  STOP  $Msg" -ForegroundColor Red
  if ($Fix) { Write-Host "        $Fix" -ForegroundColor Yellow }
  Write-Host ''
  exit 1
}

# Native commands set $LASTEXITCODE rather than throwing, so every external
# call has to be checked by hand or the script sails past a failed build.
#
# The parameter is NOT called $Args. $Args is a PowerShell automatic
# variable — every function already has one, holding its unbound arguments —
# and declaring a parameter over the top of it binds nothing. The symptom is
# brutal precisely because it looks like it worked: `git fetch origin main`
# runs as a bare `git`, prints its usage text, exits 1, and the script stops
# on a step that was never actually attempted.
function Run([string]$Exe, [string[]]$Arguments, [string]$Fix) {
  Info "$Exe $($Arguments -join ' ')"
  & $Exe @Arguments
  if ($LASTEXITCODE -ne 0) { Die "$Exe exited $LASTEXITCODE" $Fix }
}

Write-Host ''
Write-Host 'Payweek release build' -ForegroundColor White
Write-Host "  repo   $RepoPath"
Write-Host "  branch $Branch"

# ── 0 · the machine ────────────────────────────────────────────────────
Step 'Prerequisites'
if (-not (Test-Path $RepoPath)) {
  Die "No checkout at $RepoPath" "git clone https://github.com/patrykwrld/Payweek.git $RepoPath"
}
Set-Location $RepoPath

foreach ($t in 'node', 'npm', 'git') {
  if (-not (Get-Command $t -ErrorAction SilentlyContinue)) { Die "$t is not on PATH" '' }
}
Ok "node $(node --version)"

if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
  Die 'java is not on PATH' 'Install JDK 21, or open the Android Studio terminal which bundles one.'
}
$sdk = $env:ANDROID_HOME; if (-not $sdk) { $sdk = $env:ANDROID_SDK_ROOT }
if (-not $sdk) { $sdk = "$env:LOCALAPPDATA\Android\Sdk" }
if (-not (Test-Path $sdk)) {
  Die 'No Android SDK found' 'Install it via Android Studio, then set ANDROID_HOME.'
}
Ok "Android SDK at $sdk"

# ── 1 · the keystore ───────────────────────────────────────────────────
# First, because without it none of the rest is worth doing: an unsigned
# bundle cannot be uploaded, and a lost key cannot be replaced.
Step 'Signing key'
$propsPath = Join-Path $RepoPath 'android\keystore.properties'
if (-not (Test-Path $propsPath)) {
  Die 'android\keystore.properties is missing' 'See docs/UPLOAD_NOW.md Part 1.3.'
}
$props = @{}
Get-Content $propsPath | Where-Object { $_ -match '^\s*[^#].*=' } | ForEach-Object {
  $k, $v = $_ -split '=', 2
  $props[$k.Trim()] = $v.Trim()
}
$jks = Join-Path $RepoPath "android\$($props['storeFile'])"
if (-not (Test-Path $jks)) {
  Die "Keystore not found at $jks" 'docs/UPLOAD_NOW.md Part 0 finds it, or recovers it.'
}
Ok "keystore $($props['storeFile'])  alias $($props['keyAlias'])"

$keytool = "$env:JAVA_HOME\bin\keytool.exe"
if (-not (Test-Path $keytool)) {
  $keytool = (Get-Command keytool -ErrorAction SilentlyContinue).Source
}
if ($keytool -and (Test-Path $keytool)) {
  # Print the fingerprint so it can be eyeballed against Play Console's
  # upload certificate. A keystore that is not the one Play knows about is
  # indistinguishable from the right one until the upload is rejected.
  $out = & $keytool -list -v -keystore $jks -alias $props['keyAlias'] `
                    -storepass $props['storePassword'] 2>&1
  if ($LASTEXITCODE -ne 0) {
    Die 'Could not open the keystore' 'The password in keystore.properties does not match the key.'
  }
  # Select-String returns nothing when keytool's output format shifts, and
  # .ToString() on nothing throws — which would fail the run over a cosmetic
  # check. Take the first match if there is one and carry on if there isn't.
  $shaLine = $out | Select-String 'SHA256:' | Select-Object -First 1
  if ($shaLine) {
    Ok $shaLine.ToString().Trim()
    Write-Host '        Compare with Play Console - Setup - App signing - Upload key certificate' -ForegroundColor DarkGray
  } else {
    Warn 'Keystore opened, but no SHA256 line in the output to compare'
  }
} else {
  Warn 'keytool not found; skipping the fingerprint check'
}

if (-not $SkipBackup) {
  $backup = Join-Path $env:USERPROFILE 'Payweek-keystore-backup'
  New-Item -ItemType Directory -Force -Path $backup | Out-Null
  Copy-Item $jks, $propsPath $backup -Force
  Ok "backed up to $backup"
  Write-Host '        Still copy it somewhere off this machine.' -ForegroundColor DarkGray
}

# ── 2 · source and secrets ─────────────────────────────────────────────
Step 'Source'
Run 'git' @('fetch', 'origin', $Branch) ''
Run 'git' @('checkout', $Branch) ''
Run 'git' @('pull', 'origin', $Branch) ''
Ok "at $(git rev-parse --short HEAD)"

# The Play key is checked now, before ten minutes of building, so a key that
# is wrong or not yet allowed in shows up while it is cheap to stop.
$upload = -not $NoUpload
if ($upload -or $CheckPlay) {
  Step 'Play API key'
  if (-not (Test-Path $PlayKey)) {
    if ($CheckPlay) { Die "No Play key at $PlayKey" 'docs/PLAY_API_SETUP.md sets one up.' }
    Warn "No Play key at $PlayKey - building only. docs/PLAY_API_SETUP.md sets one up."
    $upload = $false
  } else {
    Run 'node' @('scripts/play-upload.mjs', '--key', $PlayKey, '--track', $Track, '--check') `
        'docs/PLAY_API_SETUP.md, step 3.'
  }
  if ($CheckPlay) {
    Write-Host ''
    Write-Host '  The key works. Run again without -CheckPlay to build and upload.' -ForegroundColor Green
    Write-Host ''
    exit 0
  }
}

# Vite bakes these in at build time. Without the file the build SUCCEEDS and
# produces an app that throws on launch — no warning, no failed step, and you
# find out when a tester opens it.
$envFile = Join-Path $RepoPath '.env'
if (-not (Test-Path $envFile)) {
  Die '.env is missing' 'Without it the build succeeds and ships a blank app. See docs/UPLOAD_NOW.md Part 1.2.'
}
foreach ($k in 'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY') {
  if (-not (Select-String -Path $envFile -Pattern "^$k=.+" -Quiet)) {
    Die ".env has no $k" 'See docs/UPLOAD_NOW.md Part 1.2.'
  }
}
Ok '.env has the keys the bundle needs'

# ── 3 · checks ─────────────────────────────────────────────────────────
Step 'Checks'
Run 'npm' @('ci') ''
Run 'npm' @('run', 'typecheck') 'Fix the type errors before shipping.'
Run 'npm' @('test') 'Fix the failing tests before shipping.'
Run 'npm' @('run', 'lint') ''
Ok 'typecheck, tests and lint all pass'

# ── 4 · build ──────────────────────────────────────────────────────────
Step 'Web bundle'
Run 'npm' @('run', 'build') ''
Run 'npx' @('cap', 'sync', 'android') ''

# `npm run vercel-build` swaps the landing page over index.html, and Capacitor
# loads index.html from the bundle — that mistake ships the marketing site as
# the app, and it looks like a successful build all the way to a signed
# bundle. This happened during an audit, which is why it is a script now
# rather than a warning in a document.
Run 'npm' @('run', 'verify:android') 'You ran vercel-build. Re-run: npm run build; npx cap sync android'
Ok 'Android assets contain the app, not the landing page'

Step 'Signed bundle'
Set-Location (Join-Path $RepoPath 'android')
Run '.\gradlew.bat' @('clean') ''
Run '.\gradlew.bat' @('bundleRelease') ''
Run '.\gradlew.bat' @('assembleRelease') ''

$aab = Join-Path $RepoPath 'android\app\build\outputs\bundle\release\app-release.aab'
$apk = Join-Path $RepoPath 'android\app\build\outputs\apk\release\app-release.apk'
$unsigned = Join-Path $RepoPath 'android\app\build\outputs\apk\release\app-release-unsigned.apk'
if (Test-Path $unsigned) {
  Die 'The APK came out unsigned' 'keystore.properties must sit in android\, beside gradlew.bat.'
}
foreach ($f in $aab, $apk) {
  if (-not (Test-Path $f)) { Die "Missing $f" 'The build reported success but produced nothing.' }
}
Ok "aab  $([Math]::Round((Get-Item $aab).Length / 1MB, 1)) MB"
Ok "apk  $([Math]::Round((Get-Item $apk).Length / 1MB, 1)) MB"

# ── 5 · what is in it ──────────────────────────────────────────────────
Step 'Version'
$gradle = Get-Content (Join-Path $RepoPath 'android\app\build.gradle') -Raw
$code = [regex]::Match($gradle, 'versionCode\s+(\d+)').Groups[1].Value
$name = [regex]::Match($gradle, 'versionName\s+"([^"]+)"').Groups[1].Value
Ok "versionName $name, versionCode $code"

Set-Location $RepoPath
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$adbCmd = if (Test-Path $adb) { "& `"$adb`"" } else { 'adb' }

# -- 6 . on a phone, then Play -------------------------------------------
# A phone plugged in with USB debugging gets the build installed now, so the
# look before uploading is one unlock rather than a command to copy.
if (Test-Path $adb) {
  $phones = & $adb devices | Select-String "`tdevice$"
  if ($phones) {
    Step 'Install on your phone'
    Run $adb @('install', '-r', $apk) 'Unlock the phone and allow USB debugging, or pass -Yes to skip the look.'
    Ok 'installed. Open Payweek on the phone and check it before going on.'
  }
}

if ($upload) {
  $releaseName = "$name ($code)"
  $who = if ($Rollout -lt 1) { "$([Math]::Round($Rollout * 100))% of users" } else { 'everyone' }
  if (-not $Yes) {
    Write-Host ''
    Write-Host "  About to send $releaseName to $Track, for $who." -ForegroundColor White
    Write-Host '  Check it on a phone first:  ' -NoNewline
    Write-Host "$adbCmd install -r `"$apk`"" -ForegroundColor Gray
    Write-Host '  It should get past sign-in and show your real week (not 0.00).'
    $answer = Read-Host '  Type UPLOAD to send it, anything else to stop'
    if ($answer -cne 'UPLOAD') {
      Write-Host ''
      Write-Host '  Stopped. Nothing was uploaded. The bundle is still here:' -ForegroundColor Yellow
      Write-Host "  $aab"
      Write-Host ''
      exit 0
    }
  }

  Step "Upload to Play ($Track)"
  $playArgs = @('scripts/play-upload.mjs', '--key', $PlayKey, '--aab', $aab, '--track', $Track)
  if ($Rollout -lt 1) { $playArgs += @('--rollout', [string]$Rollout) }
  if ($ReplaceInReview) { $playArgs += '--replace-in-review' }
  Run 'node' $playArgs 'Nothing went out. The bundle is built; run again once the reason above is fixed.'

  Write-Host ''
  Write-Host ('=' * 64) -ForegroundColor DarkGray
  Write-Host " $releaseName is uploaded and with Google for review." -ForegroundColor White
  Write-Host ''
  Write-Host '  It reaches phones on its own once approved, often within a day.'
  Write-Host '  Play Console - Publishing overview shows where it is.'
  Write-Host ''
  Write-Host '  If the store text needs changing (docs/STORE_LISTING.md), that is'
  Write-Host '  still by hand: Grow - Store presence - Main store listing.'
  Write-Host ('=' * 64) -ForegroundColor DarkGray
  Write-Host ''
  exit 0
}

Write-Host ''
Write-Host ('=' * 64) -ForegroundColor DarkGray
Write-Host ' Built and signed, not uploaded. To finish by hand:' -ForegroundColor White
Write-Host ''
Write-Host "  1. Install it first:  $adbCmd install -r `"$apk`""
Write-Host '     Check it gets past the sign-in screen. A blank app means .env.'
Write-Host ''
Write-Host '  2. Play Console - Test and release - Production - Create new release'
Write-Host "     Upload: $aab"
Write-Host "     Name:   $name ($code)"
Write-Host "     Notes:  android\play\release-notes\$code.en-GB.txt"
Write-Host ''
Write-Host '  3. Review release - Start rollout to Production'
Write-Host ''
Write-Host '     Never confirm a release with no bundle attached - it takes the' -ForegroundColor Yellow
Write-Host '     app away from the people who already have it.' -ForegroundColor Yellow
Write-Host ''
Write-Host '  To have this script upload next time: docs/PLAY_API_SETUP.md'
Write-Host ('=' * 64) -ForegroundColor DarkGray
Write-Host ''
