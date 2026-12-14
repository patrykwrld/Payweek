#!/usr/bin/env node
/**
 * Upload a signed bundle to Google Play and start the release.
 *
 *   node scripts/play-upload.mjs --key <service-account.json> --aab <app-release.aab>
 *        [--track production|beta|alpha|internal] [--rollout 0.2] [--check]
 *        [--replace-in-review]
 *
 * Called by scripts/release.ps1. Talks to the Android Publisher API directly,
 * with no dependencies: a service-account JWT signed with node:crypto, then
 * the five calls an upload is made of (token, edit, bundle, track, commit).
 * A Gradle plugin would do the same, but would also tie every future Android
 * Gradle Plugin upgrade to a third party's release schedule.
 *
 * Why this is safe where the web form was not: Play's create-release screen
 * lets you confirm a release with no bundle in it, which takes the app away
 * from everyone already on that track (docs/UPLOAD_NOW.md Part 4). Here a
 * release can only name the bundle that was just uploaded, and the script
 * checks Play read the same versionCode out of it that build.gradle says.
 *
 * Play's default, on commit, is to cancel anything already in review — a
 * store-listing change waiting on approval, say — and resubmit everything.
 * Doing that silently is not this script's call, so it asks Play to refuse
 * instead, and stops. --replace-in-review accepts the default.
 *
 * --check proves the key and its permissions work without uploading
 * anything: it opens an edit, reads the track, prints what is live, and
 * throws the edit away.
 *
 * Release notes come from android/play/release-notes/<versionCode>.en-GB.txt.
 * One file per versionCode, so last release's notes can never go out again
 * by accident: no file for this version, no upload.
 *
 * The service-account key is a password for the Play account. It stays on
 * the machine that builds, outside this repository, which is public.
 */
import { createSign } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PACKAGE = 'app.payweek'
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
// Overridable only so the script can be exercised against a local stand-in.
const API = process.env.PLAY_API_BASE ?? 'https://androidpublisher.googleapis.com'
const NOTES_LIMIT = 500

// ── arguments ───────────────────────────────────────────────────────────
function parseArgs(argv) {
  const out = { track: 'production', rollout: null, check: false, replaceInReview: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => {
      const v = argv[++i]
      if (v === undefined) fail(`${a} needs a value`)
      return v
    }
    if (a === '--key') out.key = next()
    else if (a === '--aab') out.aab = next()
    else if (a === '--track') out.track = next()
    else if (a === '--rollout') out.rollout = Number(next())
    else if (a === '--check') out.check = true
    else if (a === '--replace-in-review') out.replaceInReview = true
    else fail(`Unknown argument ${a}`)
  }
  if (!out.key) fail('--key is required')
  if (!out.check && !out.aab) fail('--aab is required')
  if (!['production', 'beta', 'alpha', 'internal'].includes(out.track)) {
    fail(`--track must be production, beta, alpha or internal, not ${out.track}`)
  }
  if (out.rollout !== null && !(out.rollout > 0 && out.rollout < 1)) {
    fail('--rollout is a fraction between 0 and 1, e.g. 0.2 for 20%. Leave it out for everyone.')
  }
  return out
}

// ── output, in the same shape release.ps1 prints ───────────────────────
const ok = (m) => console.log(`  OK    ${m}`)
const info = (m) => console.log(`  ..    ${m}`)
function fail(msg, fix) {
  console.error(`\n  STOP  ${msg}`)
  if (fix) console.error(`        ${fix}`)
  console.error('')
  process.exit(1)
}

// ── what is being released ──────────────────────────────────────────────
export function readVersion(gradle) {
  const code = gradle.match(/versionCode\s+(\d+)/)?.[1]
  const name = gradle.match(/versionName\s+"([^"]+)"/)?.[1]
  if (!code || !name) throw new Error('No versionCode/versionName in android/app/build.gradle')
  return { code, name }
}

export function readNotes(text) {
  const notes = text.replace(/\r\n/g, '\n').trim()
  if (notes === '') throw new Error('The release notes file is empty.')
  // Play counts characters, and so does String length for everything these
  // notes use (bullets and £ are single UTF-16 units).
  if ([...notes].length > NOTES_LIMIT) {
    throw new Error(`Release notes are ${[...notes].length} characters; Play allows ${NOTES_LIMIT}.`)
  }
  return notes
}

/** True for a path inside this checkout. Case-folded, because Windows. */
export function insideRepo(path, root = ROOT) {
  const p = resolve(path).toLowerCase()
  const r = resolve(root).toLowerCase()
  return p === r || p.startsWith(r + sep)
}

// ── auth ────────────────────────────────────────────────────────────────
const b64url = (s) => Buffer.from(s).toString('base64url')

export function signedJwt(account, nowSeconds = Math.floor(Date.now() / 1000)) {
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claims = b64url(
    JSON.stringify({
      iss: account.client_email,
      scope: SCOPE,
      aud: account.token_uri,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    }),
  )
  const signer = createSign('RSA-SHA256')
  signer.update(`${header}.${claims}`)
  return `${header}.${claims}.${signer.sign(account.private_key).toString('base64url')}`
}

async function accessToken(account) {
  const res = await fetch(account.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: signedJwt(account),
    }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok || !body.access_token) {
    fail(
      `Google refused the key: ${body.error_description ?? body.error ?? res.status}`,
      /invalid_grant/.test(body.error ?? '')
        ? "The key was deleted or the PC clock is wrong. Check the time, or make a new key (docs/PLAY_API_SETUP.md step 2)."
        : 'docs/PLAY_API_SETUP.md',
    )
  }
  return body.access_token
}

// ── the API ─────────────────────────────────────────────────────────────
function explain(status, message) {
  if (status === 403 && /permission/i.test(message)) {
    return 'The service account has not been invited in Play Console, or lacks release permission for Payweek. New ones can take up to 36 hours to start working. docs/PLAY_API_SETUP.md step 3.'
  }
  if (/version code .* already been used|versionCode.*already/i.test(message)) {
    return 'Bump versionCode in android/app/build.gradle and build again. Play keeps every code it has seen.'
  }
  if (/already have changes in review|CHANGES_ALREADY_IN_REVIEW/i.test(message)) {
    return 'Something is already waiting for review in Play Console (a listing change, or an earlier release). Nothing was published. Wait for it to clear, or run again with -ReplaceInReview to cancel that review and send everything together.'
  }
  if (status === 404) return `Play has no app ${PACKAGE} on this account.`
  return ''
}

function client(token) {
  return async function call(method, path, { body, raw, base = API } = {}) {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(raw
          ? { 'Content-Type': 'application/octet-stream' }
          : body !== undefined
            ? { 'Content-Type': 'application/json' }
            : {}),
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    })
    const text = await res.text()
    let json = {}
    try {
      json = text ? JSON.parse(text) : {}
    } catch {
      json = { error: { message: text.slice(0, 300) } }
    }
    if (!res.ok) {
      const message = json.error?.message ?? `HTTP ${res.status}`
      const err = new Error(message)
      err.status = res.status
      throw err
    }
    return json
  }
}

function describe(track) {
  const releases = track.releases ?? []
  if (releases.length === 0) return 'nothing'
  return releases
    .map((r) => {
      const share = r.userFraction ? ` to ${Math.round(r.userFraction * 100)}%` : ''
      return `${r.name ?? '(unnamed)'} [${(r.versionCodes ?? []).join(', ')}] ${r.status}${share}`
    })
    .join('; ')
}

// ── main ────────────────────────────────────────────────────────────────
async function main() {
  const args = parseArgs(process.argv.slice(2))

  if (!existsSync(args.key)) {
    fail(`No service-account key at ${args.key}`, 'docs/PLAY_API_SETUP.md sets one up.')
  }
  // The key must never be inside this checkout: the repository is public and
  // one `git add .` away from publishing it.
  if (insideRepo(args.key)) {
    fail('The Play key is inside the repository folder.', `Move it out, e.g. to ${join(process.env.USERPROFILE ?? '~', '.payweek')}. This repository is public.`)
  }
  let account
  try {
    account = JSON.parse(readFileSync(args.key, 'utf8'))
  } catch {
    fail(`${args.key} is not valid JSON`, 'Download the JSON key again (docs/PLAY_API_SETUP.md step 2).')
  }
  if (account.type !== 'service_account' || !account.private_key || !account.client_email) {
    fail(`${args.key} is not a service-account key`, 'It should be the JSON file from Google Cloud → Service accounts → Keys.')
  }
  account.token_uri ??= 'https://oauth2.googleapis.com/token'
  ok(`key for ${account.client_email}`)

  const { code, name } = readVersion(readFileSync(join(ROOT, 'android/app/build.gradle'), 'utf8'))
  const releaseName = `${name} (${code})`

  let notes = null
  if (!args.check) {
    const notesPath = join(ROOT, 'android/play/release-notes', `${code}.en-GB.txt`)
    if (!existsSync(notesPath)) {
      fail(
        `No release notes for versionCode ${code}`,
        `Write them to android/play/release-notes/${code}.en-GB.txt (500 characters at most). One file per version, so old notes never go out again.`,
      )
    }
    try {
      notes = readNotes(readFileSync(notesPath, 'utf8'))
    } catch (e) {
      fail(e.message, notesPath)
    }
    ok(`release notes, ${[...notes].length} of ${NOTES_LIMIT} characters`)
    if (!existsSync(args.aab)) fail(`No bundle at ${args.aab}`)
  }

  const call = client(await accessToken(account))
  ok('signed in to the Play API')

  const app = `/androidpublisher/v3/applications/${PACKAGE}`
  let editId = null
  const discard = async () => {
    if (editId === null) return
    await call('DELETE', `${app}/edits/${editId}`).catch(() => {})
    editId = null
  }

  try {
    editId = (await call('POST', `${app}/edits`, { body: {} })).id
    const before = await call('GET', `${app}/edits/${editId}/tracks/${args.track}`).catch((e) => {
      if (e.status === 404) return { releases: [] }
      throw e
    })
    info(`${args.track} now: ${describe(before)}`)

    if (args.check) {
      await discard()
      ok('the key works and can see Payweek. Nothing was uploaded.')
      return
    }

    const mb = (statSync(args.aab).size / 1048576).toFixed(1)
    info(`uploading ${mb} MB, ${releaseName}`)
    const bundle = await call('POST', `${app}/edits/${editId}/bundles?uploadType=media`, {
      base: `${API}/upload`,
      raw: readFileSync(args.aab),
    })
    if (String(bundle.versionCode) !== code) {
      throw Object.assign(
        new Error(`Play read versionCode ${bundle.versionCode} from the bundle; build.gradle says ${code}.`),
        { fix: 'The .aab is not the one just built. Run release.ps1 again from the top.' },
      )
    }
    ok(`bundle accepted, versionCode ${bundle.versionCode}`)

    const release = {
      name: releaseName,
      versionCodes: [code],
      status: args.rollout === null ? 'completed' : 'inProgress',
      ...(args.rollout === null ? {} : { userFraction: args.rollout }),
      releaseNotes: [{ language: 'en-GB', text: notes }],
    }
    await call('PUT', `${app}/edits/${editId}/tracks/${args.track}`, {
      body: { track: args.track, releases: [release] },
    })
    ok(`${args.track} release set: ${releaseName}${args.rollout === null ? ', everyone' : `, ${Math.round(args.rollout * 100)}% of users`}`)

    const inReview = args.replaceInReview
      ? 'CANCEL_IN_REVIEW_AND_SUBMIT'
      : 'ERROR_IF_IN_REVIEW'
    let manualReview = false
    try {
      await call('POST', `${app}/edits/${editId}:commit?changesInReviewBehavior=${inReview}`)
    } catch (e) {
      // Apps with managed publishing, or whose changes Play wants a person to
      // send, refuse a commit that sends for review. The release is still
      // worth saving; somebody presses the button.
      if (!/changesNotSentForReview/i.test(e.message)) throw e
      await call(
        'POST',
        `${app}/edits/${editId}:commit?changesNotSentForReview=true&changesInReviewBehavior=${inReview}`,
      )
      manualReview = true
    }
    editId = null
    ok(
      manualReview
        ? 'saved. Play wants this one sent by hand: Play Console → Publishing overview → Send for review.'
        : `committed. ${releaseName} is with Google for review; it goes out on its own once approved.`,
    )
  } catch (e) {
    await discard()
    fail(`Play said: ${e.message}`, e.fix ?? explain(e.status, e.message))
  }
}

// Only run when executed, so the helpers can be imported by a test.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => fail(e.message))
}
