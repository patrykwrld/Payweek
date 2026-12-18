/**
 * When to ask for a Google Play review, and when never to again.
 *
 * Ratings are most of what decides where a small app shows up in Play
 * search, and the people who would leave a good one rarely think to. So
 * Payweek asks once, at the moment it has just done its job: a payslip was
 * saved and it matched to the penny. Never mid-task, never twice, never on
 * the web (a review needs the installed app), and never as a condition of
 * anything. Play's policy forbids incentivising or filtering reviews; this
 * does neither — the same button goes to the same page whatever anyone
 * thinks of the app.
 */
import { Capacitor } from '@capacitor/core'

const KEY = 'payweek-review-ask'

export const PLAY_LISTING_URL =
  'https://play.google.com/store/apps/details?id=app.payweek'

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

/** Has this device already answered, either way? */
export function reviewAskAnswered(store: Storage | undefined = safeStorage()): boolean {
  try {
    // No storage means no way to remember an answer, so don't start asking.
    return store ? store.getItem(KEY) !== null : true
  } catch {
    // Storage blocked: treat as answered rather than ask on every match.
    return true
  }
}

export function answerReviewAsk(
  answer: 'reviewed' | 'dismissed',
  store: Storage | undefined = safeStorage(),
): void {
  try {
    store?.setItem(KEY, answer)
  } catch {
    // Nothing to do: the worst case is being asked once more.
  }
}

/** Only the Android app, only once. */
export function shouldAskForReview(
  platform: string = Capacitor.getPlatform(),
  store: Storage | undefined = safeStorage(),
): boolean {
  return platform === 'android' && !reviewAskAnswered(store)
}

function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}
