/**
 * Whether this page load came from an email link, read before supabase-js
 * gets to the URL and tidies it away.
 *
 * Needed because the link does two separate things. Opening it confirms the
 * email on the server, always. Signing in automatically afterwards only works
 * on the device that registered, and only for a few minutes: the PKCE flow
 * state expires (Supabase answers `flow_state_expired`). Open the email at
 * lunch, or on a laptop, and the second half fails. Without this the person
 * lands on a bare sign-in screen with no word that the first half worked. That
 * reads as "the link is broken", and they leave.
 */
export type LinkArrival =
  | { kind: 'code' }
  | { kind: 'error'; code: string | null; description: string | null }

export function readLinkArrival(search: string, hash: string): LinkArrival | null {
  const q = new URLSearchParams(search)
  const h = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)
  const code = q.get('error_code') ?? h.get('error_code')
  const description = q.get('error_description') ?? h.get('error_description')
  if (q.has('error') || h.has('error') || code) {
    return { kind: 'error', code, description }
  }
  if (q.has('code')) return { kind: 'code' }
  return null
}

/** The message for somebody who arrived from a link and is not signed in. */
export function arrivalMessage(arrival: LinkArrival): string {
  if (arrival.kind === 'error' && arrival.code === 'otp_expired') {
    return 'That link has expired. Sign in below — if your email still needs confirming, you can ask for a fresh link.'
  }
  if (arrival.kind === 'error') {
    return 'That link didn’t work — it may have been used already. Sign in below.'
  }
  return 'Link opened ✓ If you were confirming your email, that’s done. Sign in below to carry on — the link only signs you in by itself on the phone or browser you registered on, within a few minutes.'
}

let captured: LinkArrival | null = null

/** Called once, before the Supabase client is created. */
export function captureLinkArrival(): void {
  if (typeof window === 'undefined') return
  captured = readLinkArrival(window.location.search, window.location.hash)
}

export function linkArrival(): LinkArrival | null {
  return captured
}

const USERNAME_KEY = 'payweek-signed-up-username'

/** Kept at sign-up so the sign-in form can be filled in for them. */
export function rememberSignedUpUsername(username: string): void {
  try {
    localStorage.setItem(USERNAME_KEY, username)
  } catch {
    // Storage disabled: they type it.
  }
}

export function signedUpUsername(): string {
  try {
    return localStorage.getItem(USERNAME_KEY) ?? ''
  } catch {
    return ''
  }
}
