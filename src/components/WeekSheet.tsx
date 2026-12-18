import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AskAgency } from './AskAgency'
import { ErrorText, Sheet, SheetHeader } from './ui'
import {
  clampPoundsInput,
  formatMinutes,
  formatPence,
  parsePoundsToPence,
  penceToPoundsInput,
} from '../lib/money'
import { comparePayslip, type AgencyWeek } from '../lib/payday'
import { useDeletePayslip, useInsertPayslip, useUpdatePayslip } from '../lib/queries'
import type { Tables } from '../lib/database.types'
import { formatDay } from '../lib/weeks'

/**
 * One pay week, opened from Payday, with everything about it that can be
 * wrong put right in one place.
 *
 * Two kinds of mistake end up on a Payday card. The payslip figure was typed
 * wrong (a 7 for a 1, the net instead of the gross) and the week now says
 * "£70.25 short" about money that did arrive. Or a shift was logged wrong,
 * so the expected figure is off. Both used to be dead ends from here: the
 * card did nothing when tapped, the figure could only be removed from the
 * bottom of another screen, and re-checking the week saved a second payslip
 * beside the wrong one instead of replacing it.
 */
export function WeekSheet({
  week,
  payslip,
  onClose,
}: {
  week: AgencyWeek
  payslip: Tables<'payslips'> | undefined
  onClose: () => void
}) {
  const insert = useInsertPayslip()
  const update = useUpdatePayslip()
  const remove = useDeletePayslip()
  const [input, setInput] = useState(payslip ? penceToPoundsInput(payslip.gross_pence) : '')
  const [done, setDone] = useState<string | null>(null)

  const typed = parsePoundsToPence(input)
  const changed = typed !== null && typed !== payslip?.gross_pence
  const busy = insert.isPending || update.isPending || remove.isPending
  // What the week says right now: the saved figure, or the one being typed.
  const shown = typed ?? payslip?.gross_pence ?? null
  const verdict = shown === null ? null : comparePayslip(week.grossPence, shown)

  function save() {
    if (typed === null) return
    setDone(null)
    const after = { onSuccess: () => setDone(payslip ? 'Payslip updated.' : 'Payslip saved.') }
    if (payslip) update.mutate({ id: payslip.id, gross_pence: typed }, after)
    else
      insert.mutate(
        {
          agency_id: week.agency.id,
          period_start: week.weekStart,
          period_end: week.weekEnd,
          gross_pence: typed,
          net_pence: null,
        },
        after,
      )
  }

  function forget() {
    if (!payslip) return
    remove.mutate(payslip.id, {
      onSuccess: () => {
        setInput('')
        setDone('Payslip removed. The week is back to unchecked.')
      },
    })
  }

  const title = `Week ending ${formatDay(week.weekEnd)}`
  const entries = [...week.entries].sort((a, b) =>
    `${a.shift.date} ${a.shift.start_time}`.localeCompare(`${b.shift.date} ${b.shift.start_time}`),
  )

  return (
    <Sheet open onClose={onClose} title={title}>
      <SheetHeader title={title} onClose={onClose} />

      <p className="text-[13px] text-muted">
        {week.agency.name} · pays {formatDay(week.paydayDate)}
      </p>
      <p className="mt-1 font-mono text-[28px] font-bold tracking-[-0.03em]">
        {formatPence(week.grossPence)}
      </p>
      <p className="text-[13px] text-muted">is what your hours come to</p>

      {/* ------------------------------------------------------ payslip */}
      <div className="mt-5 rounded-2xl border border-edge bg-void p-3.5">
        <label className="block text-[13px] font-semibold">
          {payslip ? 'Gross on the payslip' : 'What did the payslip say?'}
          <div className="mt-2 flex gap-2.5">
            <input
              value={input}
              onChange={(e) => {
                setInput(clampPoundsInput(e.target.value))
                setDone(null)
              }}
              inputMode="decimal"
              placeholder="0.00"
              aria-label="Gross pay on the payslip"
              className="min-h-[46px] w-full flex-1 rounded-xl border border-edge bg-surface px-3.5 font-mono text-[17px] font-semibold outline-none placeholder:text-faint focus:border-accent"
            />
            <button
              type="button"
              disabled={!changed || busy}
              onClick={save}
              className="press min-h-[46px] shrink-0 rounded-xl bg-accent px-5 text-[14px] font-semibold text-void disabled:opacity-40"
            >
              {update.isPending || insert.isPending ? 'Saving…' : payslip ? 'Update' : 'Save'}
            </button>
          </div>
        </label>
        <p className="mt-1.5 text-xs text-muted">Before tax and NI come off, in pounds.</p>

        {verdict && (
          <p
            className={`mt-3 text-[14px] font-semibold ${
              verdict.status === 'match'
                ? 'text-positive'
                : verdict.status === 'short'
                  ? 'text-negative'
                  : 'text-warn'
            }`}
          >
            {verdict.status === 'match'
              ? 'Matches to the penny ✓'
              : verdict.status === 'short'
                ? `${formatPence(verdict.diffPence)} short`
                : `${formatPence(verdict.diffPence)} over`}
            {changed && payslip && <span className="font-normal text-muted"> · not saved yet</span>}
          </p>
        )}

        {verdict?.status === 'short' && !changed && shown !== null && (
          <AskAgency week={week} paidPence={shown} />
        )}

        {payslip && (
          <button
            type="button"
            disabled={busy}
            onClick={forget}
            className="-mb-1 mt-3 py-1 text-[13px] text-muted underline underline-offset-4 hover:text-negative disabled:opacity-40"
          >
            Remove this payslip
          </button>
        )}

        {done && (
          <p role="status" className="mt-2 text-[13px] text-positive">
            {done}
          </p>
        )}
        <ErrorText error={insert.error ?? update.error ?? remove.error} />
      </div>

      {/* ------------------------------------------------------- shifts */}
      <h3 className="mb-2 mt-6 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
        Shifts this week · tap one to fix it
      </h3>
      <ul className="overflow-hidden rounded-2xl border border-edge">
        {entries.map((entry, i) => (
          <li key={entry.shift.id} className={i > 0 ? 'border-t border-edge' : ''}>
            <Link
              to={`/shifts/${entry.shift.id}`}
              className="press flex items-center justify-between gap-3 px-3.5 py-3"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{formatDay(entry.shift.date)}</span>
                <span className="block font-mono text-xs text-muted">
                  {entry.shift.start_time.slice(0, 5)}–{entry.shift.end_time.slice(0, 5)} ·{' '}
                  {formatMinutes(entry.pricing.paidMinutes)} paid
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="font-mono text-sm">{formatPence(entry.pricing.grossPence)}</span>
                <span aria-hidden className="text-faint">
                  ›
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
