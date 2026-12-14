import { createVerify, generateKeyPairSync } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { insideRepo, readNotes, readVersion, signedJwt } from './play-upload.mjs'

const root = resolve(import.meta.dirname, '..')

describe('readVersion', () => {
  it('reads what the bundle will say', () => {
    expect(readVersion('versionCode 7\n        versionName "1.5.0"')).toEqual({ code: '7', name: '1.5.0' })
  })
  it('matches android/app/build.gradle as it stands', () => {
    const { code } = readVersion(readFileSync(join(root, 'android/app/build.gradle'), 'utf8'))
    expect(Number(code)).toBeGreaterThan(0)
  })
})

describe('readNotes', () => {
  it('refuses notes over Play’s 500 characters', () => {
    expect(() => readNotes('x'.repeat(501))).toThrow(/501 characters/)
  })
  it('refuses empty notes', () => {
    expect(() => readNotes('  \n')).toThrow(/empty/)
  })
  it('normalises Windows line endings', () => {
    expect(readNotes('a\r\nb\r\n')).toBe('a\nb')
  })
  it('has notes for the version in build.gradle, inside the limit', () => {
    // No notes file for the current versionCode means release.ps1 stops at
    // the upload, after a ten-minute build. Cheaper to find out here.
    const { code } = readVersion(readFileSync(join(root, 'android/app/build.gradle'), 'utf8'))
    const text = readFileSync(join(root, `android/play/release-notes/${code}.en-GB.txt`), 'utf8')
    expect(() => readNotes(text)).not.toThrow()
  })
})

describe('insideRepo', () => {
  it('spots a key dropped into the checkout', () => {
    expect(insideRepo(join(root, 'android/key.json'))).toBe(true)
  })
  it('does not confuse a sibling folder with the checkout', () => {
    expect(insideRepo(`${root}-keys/key.json`)).toBe(false)
  })
})

describe('signedJwt', () => {
  it('is a JWT Google can verify, for the Play scope, valid for an hour', () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
    const jwt = signedJwt(
      {
        client_email: 'x@y.iam.gserviceaccount.com',
        private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
        token_uri: 'https://oauth2.googleapis.com/token',
      },
      1_000_000,
    )
    const [h, c, s] = jwt.split('.')
    const verify = createVerify('RSA-SHA256')
    verify.update(`${h}.${c}`)
    expect(verify.verify(publicKey, Buffer.from(s, 'base64url'))).toBe(true)
    expect(JSON.parse(Buffer.from(c, 'base64url').toString())).toEqual({
      iss: 'x@y.iam.gserviceaccount.com',
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud: 'https://oauth2.googleapis.com/token',
      iat: 1_000_000,
      exp: 1_003_600,
    })
  })
})
