import { useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { formatMinutes, formatPence } from '../lib/money'
import { Spring } from '../lib/motion'
import { Odometer } from './Odometer'
import { Link } from 'react-router-dom'
import type { AgencyTakeHome, Extras } from '../lib/tax'
import { ShareWeek } from './ShareWeek'
import { TakeHome } from './TakeHome'
import type { WeekPulse } from '../lib/weekPulse'

/**
 * The number people open the app for.
 *
 * Everything here earns its place by answering one of three questions someone
 * actually has: how much have I made, how far through the week am I, and when
 * does it land. Anything else would compete with the figure — and a screen
 * with two focal points has none.
 *
 * The seven flat segments that used to sit at the bottom said only which day
 * it was, which the date already says. They are now seven bars of what each
 * day actually earned, which turns the same strip into the shape of the week:
 * where the money came from, and which night was worth doing.
 */
export function WeekHero({
  pulse,
  takeHome = null,
  offerTakeHome = false,
}: {
  pulse: WeekPulse
  /** This week's pay split by agency with each one's code, when there is a code. */
  takeHome?: (AgencyTakeHome & { extras: Extras }) | null
  /** No tax code yet — say the estimate exists rather than hiding it. */
  offerTakeHome?: boolean
}) {
  const { previousGrossPence: previous, perDay } = pulse
  const delta = previous === null ? null : pulse.grossPence - previous
  const days = Math.min(Math.max(pulse.dayOfWeek, 1), 7)

  // Tapping a bar answers "which day was that?" without leaving the screen.
  // Tapping it again clears, so it can't get stuck showing Tuesday.
  const [picked, setPicked] = useState<number | null>(null)
  // A tapped bar answers with a small pop — the same "that one" a finger
  // makes on paper. On the button, not the bar: the bar's own grow-in
  // animation owns its transform.
  const pops = useRef(new Map<number, Spring>())
  function pop(i: number, el: HTMLElement) {
    let s = pops.current.get(i)
    if (!s) {
      s = new Spring(1, 'pop', (v) => {
        el.style.transform = `scaleY(${v.toFixed(4)})`
      })
      pops.current.set(i, s)
    }
    s.jump(1)
    s.kick(2.4)
  }
  const chosen = picked === null ? null : perDay[picked]

  const most = Math.max(...perDay.map((d) => d.pence), 1)

  return (
    <section className="card-raised relative overflow-hidden rounded-[22px] border border-edge bg-surface px-[18px] pb-4 pt-[18px]">
      {/* The one ornament on the screen. It lifts the corner the figure sits
          in without putting anything there to read. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-[50px] -top-[70px] size-[190px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(94,155,255,0.13), rgba(94,155,255,0) 70%)',
        }}
      />

      <div className="relative flex items-center justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
          This pay week
        </p>
        {/* Share sits in the corner of the thing it copies. There is nothing
            to copy before the first shift, so it arrives with the data. */}
        <div className="flex items-center gap-2.5">
          {pulse.shiftCount > 0 && (
            <p className="font-mono text-[11px] text-faint">
              {pulse.shiftCount} {pulse.shiftCount === 1 ? 'shift' : 'shifts'}
            </p>
          )}
          {pulse.grossPence > 0 && <ShareWeek pulse={pulse} />}
        </div>
      </div>

      {/* Rolls column by column when a shift lands, like a counter in a
          ledger turning over — and never on first paint, where every screen
          would shimmer on arrival and the reward would become noise. */}
      <p className="figure-week relative mt-1.5">
        <Odometer value={formatPence(pulse.grossPence)} lineHeight={1} />
      </p>

      <div className="relative mt-2.5 flex flex-wrap items-center gap-2 text-sm text-muted">
        <span className="font-mono">
          {formatMinutes(pulse.paidMinutes)} logged
        </span>
        {delta !== null && delta !== 0 && (
          <span
            className={`rounded-[7px] px-2 py-[3px] font-mono text-[11.5px] font-semibold ${
              delta > 0 ? 'bg-positive/10 text-positive' : 'bg-edge text-muted'
            }`}
          >
            {delta > 0 ? '+' : '−'}
            {formatPence(Math.abs(delta))} on last week
          </span>
        )}
      </div>

      {/* Bars carried no numbers for a long time, on the reasoning that the
          shape is what you read at a glance and a tap would fetch the detail.
          The shape still is — but "which night was actually worth doing" is
          the question the whole app exists to answer, and leaving it behind a
          tap on a hint line nobody reads was answering it badly. Whole pounds
          only: the pennies are a tap away and would turn a glance into a
          reading exercise. */}
      <div className="relative mt-5 flex gap-1.5" aria-hidden>
        {perDay.map((day) => (
          <span
            key={day.date}
            className={`flex-1 text-center text-[9.5px] font-bold tabular-nums ${
              day.isToday ? 'text-accent' : 'text-faint'
            }`}
          >
            {day.pence === 0 ? '' : `£${Math.round(day.pence / 100)}`}
          </span>
        ))}
      </div>
      <div className="relative mt-1 flex h-[70px] items-end gap-1.5">
        {perDay.map((day, i) => {
          const height =
            day.pence === 0
              ? '3px'
              : `${Math.round(14 + 86 * (day.pence / most))}%`
          return (
            <button
              key={day.date}
              type="button"
              onClick={(e) => {
                setPicked(picked === i ? null : i)
                pop(i, e.currentTarget)
              }}
              aria-label={`${format(parseISO(day.date), 'EEEE d MMMM')}, ${
                day.pence === 0 ? 'nothing logged' : formatPence(day.pence)
              }`}
              aria-pressed={picked === i}
              className="flex h-full flex-1 origin-bottom flex-col justify-end p-0"
            >
              <span
                className={`grow-bar block w-full rounded-md ${
                  day.pence === 0
                    ? 'bg-edge'
                    : day.isToday
                    ? 'bg-accent shadow-[0_0_16px_rgba(94,155,255,0.45)]'
                    : 'bg-accent/55'
                } ${picked === i ? 'ring-2 ring-accent/60' : ''}`}
                style={{ height }}
              />
            </button>
          )
        })}
      </div>
      <div className="relative mt-[7px] flex gap-1.5" aria-hidden>
        {perDay.map((day) => (
          <span
            key={day.date}
            className={`flex-1 text-center text-[10px] font-semibold tracking-[0.04em] ${
              day.isToday ? 'text-accent' : 'text-faint'
            }`}
          >
            {format(parseISO(day.date), 'EEEEE')}
          </span>
        ))}
      </div>

      {/* min-w-0 and truncate together: without both, a long selected-day line
          wraps and the card grows a row at 402px. */}
      <div className="relative mt-3.5 flex items-center justify-between gap-2.5 border-t border-edge pt-3">
        <p className="min-w-0 flex-1 truncate whitespace-nowrap font-mono text-xs text-muted">
          {chosen
            ? `${format(parseISO(chosen.date), 'EEE d MMM')} · ${
                chosen.pence === 0
                  ? 'nothing logged'
                  : formatPence(chosen.pence)
              }`
            : `Day ${days} of 7`}
        </p>
        <span className="flex-none whitespace-nowrap rounded-lg bg-accent-soft px-2.5 py-1 font-mono text-[11.5px] font-semibold text-accent">
          {chosen
            ? 'clear'
            : pulse.daysToPayday === null
            ? `week to ${format(parseISO(pulse.weekEnd), 'EEE d MMM')}`
            : pulse.daysToPayday === 0
            ? 'pays today'
            : pulse.daysToPayday === 1
            ? 'pays tomorrow'
            : `pays in ${pulse.daysToPayday} days`}
        </span>
      </div>

      {/* What the week is worth after tax. It lived only on Payday at first,
          behind a tax code entered in Setup, and the person who asked for the
          feature could not find it — which is the same as not having built
          it. So it is here too, under the figure it explains, and when there
          is no tax code yet the card says the estimate exists instead of
          saying nothing. Below the footer rather than under the headline so
          its split bar is not stacked against the bars for the days.

          The week's pay across every agency against one tax code: right for
          one employer, a guide for two, and the breakdown says estimate. */}
      {takeHome && takeHome.parts.length > 0 && (
        <div className="relative mt-3 border-t border-edge pt-1.5">
          <TakeHome
            parts={takeHome.parts}
            cycle="weekly"
            extras={takeHome.extras}
            fixHref={
              takeHome.fixAgencyId ? `/agencies/${takeHome.fixAgencyId}#tax` : undefined
            }
          />
        </div>
      )}
      {/* Shown before the first shift too. Gated on pay this week, it was
          invisible on a Monday morning and to everybody who had just
          installed — exactly when someone is deciding what the app can do. */}
      {!takeHome && offerTakeHome && (
        <Link
          to="/settings#tax"
          className="press relative mt-3 flex min-h-[24px] items-center justify-between gap-2 border-t border-edge pt-3 text-[12.5px] text-muted"
        >
          <span>
            See it after tax, NI and pension —{' '}
            <span className="font-semibold text-accent">add your tax code</span>
          </span>
          <span aria-hidden className="text-faint">›</span>
        </Link>
      )}
    </section>
  )
}
