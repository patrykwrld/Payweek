import { describe, expect, it } from 'vitest'
import { arrivalMessage, readLinkArrival } from './linkArrival'

describe('readLinkArrival', () => {
  it('is null on an ordinary visit', () => {
    expect(readLinkArrival('', '')).toBeNull()
    expect(readLinkArrival('?utm_source=x', '')).toBeNull()
  })

  it('notices the code an email link brings back', () => {
    expect(readLinkArrival('?code=abc', '')).toEqual({ kind: 'code' })
  })

  it('reads an expired link from the fragment, where Supabase puts it', () => {
    expect(
      readLinkArrival('', '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'),
    ).toEqual({ kind: 'error', code: 'otp_expired', description: 'Email link is invalid or has expired' })
  })
})

describe('arrivalMessage', () => {
  it('tells somebody whose automatic sign-in failed that the email is confirmed', () => {
    expect(arrivalMessage({ kind: 'code' })).toMatch(/confirming your email, that’s done/)
  })
  it('says an expired link has expired', () => {
    expect(arrivalMessage({ kind: 'error', code: 'otp_expired', description: null })).toMatch(/expired/)
  })
})
