import { useEffect, useRef, useState } from 'react'
import {
  odometerDuration,
  odometerFrame,
  prefersReducedMotion,
} from '../lib/motion'

const STRIP = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/**
 * A figure whose digits roll, column by column, to a new value.
 *
 * Used where a number is the answer to something the person just did — the
 * payslip check's verdict. Each column is a 0–9 strip moved with transform
 * only, so the compositor does the work and nothing reflows. Tabular figures
 * and fixed-height columns keep the width still while it rolls.
 *
 * `from` is where the very first roll starts. Leave it out and the first
 * value simply appears; after that, every change rolls from whatever is
 * currently on screen. Screen readers get the settled value as text and
 * never the moving parts.
 */
export function Odometer({
  value,
  from,
  className = '',
  lineHeight = 1.2,
}: {
  value: string
  from?: string
  className?: string
  /** Height of one digit cell, in em. 1 for a display figure set solid. */
  lineHeight?: number
}) {
  const cell = { height: `${lineHeight}em`, lineHeight: `${lineHeight}em` }
  const reduced = prefersReducedMotion()
  // Starts at `from` when given, so the first painted frame is the start of
  // the roll rather than its answer flashing up and then rolling.
  const [roll, setRoll] = useState<{ from: string; to: string; elapsed: number } | null>(() =>
    from !== undefined && from !== value && !reduced ? { from, to: value, elapsed: 0 } : null,
  )
  // The value last settled on screen, so the frame between a new value
  // arriving and its roll starting still shows the old one.
  const [settled, setSettled] = useState(from ?? value)
  // Where the next roll starts: the last value this showed, or `from` before
  // the first. Read and written only in the effect.
  const origin = useRef<string | undefined>(from)

  useEffect(() => {
    const start = origin.current
    origin.current = value
    if (reduced || start === undefined || start === value) return

    let finished = false
    let frame = 0
    const total = odometerDuration(Math.max(start.length, value.length))
    const began = performance.now()
    const step = (now: number) => {
      const elapsed = (now - began) / 1000
      if (elapsed >= total) {
        finished = true
        setRoll(null)
        setSettled(value)
        return
      }
      setRoll({ from: start, to: value, elapsed })
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      // Interrupted — by a new value, or by React re-running effects in
      // development. Roll the next one from where this one began, so it is
      // never skipped.
      if (!finished) origin.current = start
    }
  }, [value, reduced])

  const cols =
    roll && roll.to === value
      ? odometerFrame(roll.from, roll.to, roll.elapsed)
      : !reduced && settled !== value
        ? odometerFrame(settled, value, 0)
        : odometerFrame(value, value, Infinity)

  return (
    <span className={`inline-flex tabular-nums ${className}`}>
      <span className="sr-only">{value}</span>
      <span aria-hidden className="inline-flex">
        {cols.map((c, i) =>
          c.kind === 'roll' ? (
            <span key={i} className="inline-block overflow-hidden" style={cell}>
              <span
                className="block will-change-transform"
                style={{ transform: `translate3d(0, ${(-c.position * lineHeight).toFixed(3)}em, 0)` }}
              >
                {STRIP.map((d) => (
                  <span key={d} className="block" style={cell}>
                    {d}
                  </span>
                ))}
              </span>
            </span>
          ) : c.char === ' ' ? null : (
            <span
              key={i}
              className="inline-block"
              style={c.kind === 'fade' ? { ...cell, opacity: c.opacity } : cell}
            >
              {c.char}
            </span>
          ),
        )}
      </span>
    </span>
  )
}
