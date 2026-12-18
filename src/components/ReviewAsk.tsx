import { useState } from 'react'
import { PLAY_LISTING_URL, answerReviewAsk, shouldAskForReview } from '../lib/reviewAsk'

/**
 * A one-time "leave a review" card, shown under a payslip that has just been
 * saved and matched. See lib/reviewAsk for when and why. The link is a plain
 * Play URL: inside the Android app, Capacitor hands any address outside the
 * app to the system, which opens it in the Play Store app.
 */
export function ReviewAsk() {
  // Decided once per mount, so answering hides it without a flicker back.
  const [show, setShow] = useState(() => shouldAskForReview())
  if (!show) return null

  function answer(how: 'reviewed' | 'dismissed') {
    answerReviewAsk(how)
    setShow(false)
  }

  return (
    <div className="rise mt-4 rounded-xl border border-edge bg-surface px-4 py-3.5">
      <p className="text-[14.5px] font-semibold">Payweek just checked your pay.</p>
      <p className="mt-1 text-sm text-muted">
        If it helped, a quick review on Google Play helps other agency workers
        find it.
      </p>
      <div className="mt-3 flex gap-2">
        <a
          href={PLAY_LISTING_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => answer('reviewed')}
          className="press flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-accent px-4 text-[14px] font-semibold text-void"
        >
          Leave a review
        </a>
        <button
          type="button"
          onClick={() => answer('dismissed')}
          className="press min-h-[44px] rounded-xl px-4 text-[14px] font-medium text-muted"
        >
          No thanks
        </button>
      </div>
    </div>
  )
}
