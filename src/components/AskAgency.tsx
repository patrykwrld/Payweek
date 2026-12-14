import { useState } from 'react'
import { shortPayMessage } from '../lib/agencyMessage'
import { shareText } from '../lib/download'
import type { AgencyWeek } from '../lib/payday'
import { formatDay } from '../lib/weeks'

/**
 * The next step after "you're £X short": a ready-written message to the
 * agency, through the phone's own share sheet so it can be read and edited
 * before it goes. See lib/agencyMessage for why it says what it says.
 */
export function AskAgency({ week, paidPence }: { week: AgencyWeek; paidPence: number }) {
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    setStatus(null)
    setError(null)
    try {
      const how = await shareText(
        `Pay query: week ending ${formatDay(week.weekEnd)}`,
        shortPayMessage(week, paidPence),
      )
      if (how === 'copied') {
        setStatus('Message copied. Paste it into an email or text to your agency.')
      }
    } catch {
      setError('Could not open sharing or copy the message on this device.')
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => void send()}
        className="press min-h-[46px] w-full rounded-xl border border-negative bg-negative/[0.08] px-4 text-[14.5px] font-semibold text-negative"
      >
        Send this to {week.agency.name}
      </button>
      <p className="mt-1.5 text-center text-xs text-muted">
        A polite message listing every shift and the difference. You can edit
        it before it goes.
      </p>
      {status && (
        <p key={status} role="status" className="rise mt-2 text-center text-sm text-positive">
          {status}
        </p>
      )}
      {error && <p className="mt-2 text-center text-sm text-negative">{error}</p>}
    </div>
  )
}
