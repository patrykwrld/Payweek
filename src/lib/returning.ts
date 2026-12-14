/**
 * Has this device been used to sign in to Payweek before?
 *
 * Two screens behave differently for somebody new than for somebody coming
 * back. The sign-in screen leads with "Create a free account" for a stranger
 * — asking someone with no account for a password is the quickest way to
 * lose them — and with the sign-in form for anyone who has been here before.
 * And the four intro cards are for people who don't know what Payweek is
 * yet, not for somebody who has months of shifts in it and just got a new
 * phone (see App, which also checks the account itself for that case).
 */
import { hasSeenIntro } from './intro'
import { signedUpUsername } from './linkArrival'

const KEY = 'payweek-signed-in-here'

export function markSignedInHere(): void {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // Storage full or blocked: the only cost is seeing the newcomer screen.
  }
}

/**
 * True for a device that has signed in, registered, or been through the
 * intro. The last two catch everyone who used Payweek before this flag
 * existed, so an update doesn't suddenly greet them as a stranger.
 */
export function isReturningDevice(): boolean {
  try {
    return (
      localStorage.getItem(KEY) === '1' || hasSeenIntro() || signedUpUsername() !== ''
    )
  } catch {
    return false
  }
}
