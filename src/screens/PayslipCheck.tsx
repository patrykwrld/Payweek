import { useMemo, useState } from 'react'
import {
  Card,
  EmptyState,
  ErrorText,
  Field,
  PrimaryButton,
  ScreenTitle,
  inputCls,
  selectCls,
} from '../components/ui'
import { LoadFailed, ScreenSkeleton } from '../components/states'
import { AskAgency } from '../components/AskAgency'
import { Odometer } from '../components/Odometer'
import { ReviewAsk } from '../components/ReviewAsk'
import { useIsOnline } from '../lib/offline'
import {
  clampPoundsInput,
  formatMinutes,
  formatPence,
  parsePoundsToPence,
} from '../lib/money'
import { buildAgencyWeeks, comparePayslip } from '../lib/payday'
import {
  useAgencies,
  useDeletePayslip,
  useInsertPayslip,
  usePayslips,
  useUpdatePayslip,
  useRateRules,
  useShifts,
} from '../lib/queries'
import { formatDay } from '../lib/weeks'

export function PayslipCheck() {
  const agencies = useAgencies()
  const shifts = useShifts()
  const rules = useRateRules()
  const payslips = usePayslips()
  const insert = useInsertPayslip()
  const remove = useDeletePayslip()
  const update = useUpdatePayslip()
  const online = useIsOnline()


  const [agencyId, setAgencyId] = useState('')
  const [weekStart, setWeekStart] = useState('')
  const [grossInput, setGrossInput] = useState('')
  const [saved, setSaved] = useState(false)

  const ready =
    !agencies.isPending && !shifts.isPending && !rules.isPending && !payslips.isPending
  const failed =
    agencies.isError || shifts.isError || rules.isError || payslips.isError

  const weeks = useMemo(
    () =>
      ready && !failed
        ? buildAgencyWeeks(shifts.data!, agencies.data!, rules.data!)
        : [],
    [ready, failed, shifts.data, agencies.data, rules.data],
  )

  if (!ready) return <ScreenSkeleton rows={3} />
  if (failed) return (
      <LoadFailed
        offline={!online}
        onRetry={() => {
          void agencies.refetch(); void shifts.refetch(); void rules.refetch(); void payslips.refetch()
        }}
      />
    )

  const agencyIds = [...new Set(weeks.map((w) => w.agency.id))]
  const effectiveAgencyId = agencyId || agencyIds[0] || ''
  const agencyWeeks = weeks.filter((w) => w.agency.id === effectiveAgencyId)
  const effectiveWeekStart =
    agencyWeeks.find((w) => w.weekStart === weekStart)?.weekStart ??
    agencyWeeks[0]?.weekStart ??
    ''
  const week = agencyWeeks.find((w) => w.weekStart === effectiveWeekStart)

  const paidPence = parsePoundsToPence(grossInput)
  const verdict =
    week && paidPence !== null ? comparePayslip(week.grossPence, paidPence) : null

  // A week that already has a payslip gets it corrected, not a second one
  // beside it. Saving twice used to leave the first, wrong figure in charge.
  const existing = week
    ? payslips.data?.find(
        (p) => p.agency_id === week.agency.id && p.period_start === week.weekStart,
      )
    : undefined

  function save() {
    if (!week || paidPence === null) return
    if (existing) {
      update.mutate({ id: existing.id, gross_pence: paidPence }, { onSuccess: () => setSaved(true) })
      return
    }
    insert.mutate(
      {
        agency_id: week.agency.id,
        period_start: week.weekStart,
        period_end: week.weekEnd,
        gross_pence: paidPence,
      },
      { onSuccess: () => setSaved(true) },
    )
  }

  if (weeks.length === 0) {
    return (
      <>
        <ScreenTitle>Payslip check</ScreenTitle>
        <EmptyState
          title="Nothing to check yet"
          hint="Log a few shifts first. Then you can put in what you were paid and see whether it adds up."
        />
      </>
    )
  }

  return (
    <>
      <ScreenTitle>Payslip check</ScreenTitle>
      <p className="mb-6 text-sm text-muted">
        Put in what you were actually paid and Payweek will tell you whether it
        matches the hours you logged.
      </p>

      <div className="space-y-4">
        <Field label="Who paid you">
          <select
            value={effectiveAgencyId}
            onChange={(e) => {
              setAgencyId(e.target.value)
              setWeekStart('')
              setSaved(false)
            }}
            className={selectCls}
          >
            {agencyIds.map((id) => (
              <option key={id} value={id}>
                {weeks.find((w) => w.agency.id === id)!.agency.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Which pay week">
          <select
            value={effectiveWeekStart}
            onChange={(e) => {
              setWeekStart(e.target.value)
              setSaved(false)
            }}
            className={selectCls}
          >
            {agencyWeeks.map((w) => (
              <option key={w.weekStart} value={w.weekStart}>
                Week ending {formatDay(w.weekEnd)} · {formatPence(w.grossPence)}{' '}
                expected
              </option>
            ))}
          </select>
        </Field>

        <div>
          <Field label="Gross pay on the payslip">
            <input
              value={grossInput}
              onChange={(e) => {
                setGrossInput(clampPoundsInput(e.target.value))
                setSaved(false)
              }}
              className={inputCls}
              inputMode="decimal"
              placeholder="512.30"
            />
          </Field>
          <p className="mt-1 text-xs text-muted">
            The figure before tax and National Insurance come off, in pounds.
          </p>
        </div>

        {week && verdict && (
          <Card>
            {/* What this is, small; what happened, large; why, in a
                sentence. The difference rolls from £0.00 the first time it
                appears and from its last value after that, so a corrected
                keystroke reads as the figure moving, not a new one. */}
            <div
              className={
                verdict.status === 'match'
                  ? 'text-positive'
                  : verdict.status === 'short'
                    ? 'text-negative'
                    : 'text-accent'
              }
            >
              <p className="text-[13px] font-semibold">
                {verdict.status === 'match'
                  ? 'Nothing missing'
                  : verdict.status === 'short'
                    ? 'You\u2019re short by'
                    : 'Paid over by'}
              </p>
              <p className="mt-0.5 text-[40px] leading-none font-semibold tracking-[-0.03em]">
                <Odometer value={formatPence(verdict.diffPence)} from={formatPence(0)} />
              </p>
            </div>
            <p className="mt-2 text-sm text-muted">
              {verdict.status === 'match' ? (
                <>
                  That matches — {formatPence(week.grossPence)}, just as
                  expected ✓
                </>
              ) : verdict.status === 'short' ? (
                <>
                  Your hours come to {formatPence(week.grossPence)}; the
                  payslip says {formatPence(paidPence!)}.
                </>
              ) : (
                <>
                  That&rsquo;s more than your hours come to (
                  {formatPence(week.grossPence)}).
                </>
              )}
            </p>

            <ul className="mt-3 space-y-2 border-t border-edge pt-3">
              {week.entries.map((entry) => (
                <li
                  key={entry.shift.id}
                  className="flex justify-between text-sm"
                >
                  <span>
                    {formatDay(entry.shift.date)}{' '}
                    <span className="text-muted">
                      <span className="font-mono">
                        {entry.shift.start_time.slice(0, 5)}–
                        {entry.shift.end_time.slice(0, 5)}
                      </span>{' '}
                      ·{' '}
                      <span className="font-mono">
                        {formatMinutes(entry.pricing.paidMinutes)}
                      </span>
                    </span>
                  </span>
                  <span className="font-mono">
                    {formatPence(entry.pricing.grossPence)}
                  </span>
                </li>
              ))}
            </ul>

            {verdict.status === 'short' && paidPence !== null && (
              <AskAgency week={week} paidPence={paidPence} />
            )}

            <div className="mt-4">
              <PrimaryButton
                type="button"
                onClick={save}
                disabled={insert.isPending || update.isPending || saved}
              >
                {saved ? 'Saved ✓' : existing ? 'Replace the saved payslip' : 'Save this payslip'}
              </PrimaryButton>
              <ErrorText error={insert.error ?? update.error} />
            </div>
            {saved && verdict.status === 'match' && <ReviewAsk />}
          </Card>
        )}
      </div>

      {payslips.data.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">
            Saved payslips
          </h2>
          <div className="overflow-hidden rounded-xl border border-edge bg-surface">
            {payslips.data.map((slip, i) => {
              const slipWeek = weeks.find(
                (w) =>
                  w.agency.id === slip.agency_id &&
                  w.weekStart === slip.period_start,
              )
              const slipVerdict = slipWeek
                ? comparePayslip(slipWeek.grossPence, slip.gross_pence)
                : null
              return (
                <div
                  key={slip.id}
                  className={`flex items-center justify-between px-4 py-3 ${
                    i > 0 ? 'border-t border-edge' : ''
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {slipWeek?.agency.name ?? 'Agency'} · week ending{' '}
                      {formatDay(slip.period_end)}
                    </p>
                    <p className="text-sm text-muted">
                      <span className="font-mono">
                        {formatPence(slip.gross_pence)}
                      </span>{' '}
                      {slipVerdict === null
                        ? ''
                        : slipVerdict.status === 'match'
                          ? '· matches ✓'
                          : slipVerdict.status === 'short'
                            ? `· ${formatPence(slipVerdict.diffPence)} short`
                            : `· ${formatPence(slipVerdict.diffPence)} over`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove.mutate(slip.id)}
                    className="-my-2.5 py-2.5 text-sm text-muted hover:text-negative"
                  >
                    Remove
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}
