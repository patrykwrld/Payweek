import { useEffect, useRef, useState, type ReactNode } from 'react'
import { prefersReducedMotion, stepSpring } from '../lib/motion'

/**
 * A button that acts only after it has been held.
 *
 * For actions that are easy to set off by accident in a pocket or with a
 * thumb on the way to something else, and annoying to undo: clocking in
 * starts a timer that becomes a shift, clocking out writes that shift.
 *
 * - Press and hold: a fill sweeps across. Let go early and it springs back;
 *   reach the end and `onConfirm` runs once.
 * - A tap that lets go early says "Keep holding" in place of the label, so
 *   nobody is left wondering why the button ignored them.
 * - Keyboard: hold Space or Enter.
 * - Screen readers and switch access activate with a click that has no
 *   press before it (TalkBack's double-tap, a switch). Asking them to hold
 *   would lock them out, so that click confirms straight away.
 * - Reduced motion: the fill still shows progress — it is information, not
 *   decoration — but the spring back is a jump.
 */
export function HoldButton({
  onConfirm,
  children,
  holdingLabel = 'Keep holding',
  durationMs = 900,
  className = '',
  fillClassName = 'bg-white/15',
  ariaLabel,
}: {
  onConfirm: () => void
  children: ReactNode
  holdingLabel?: string
  durationMs?: number
  className?: string
  fillClassName?: string
  ariaLabel?: string
}) {
  const fill = useRef<HTMLSpanElement>(null)
  const frame = useRef(0)
  const progress = useRef({ x: 0, v: 0 })
  const pressed = useRef(false)
  // When a key last went down or up: the browser's own click for that key
  // must not count as a second, instant confirmation.
  const lastKey = useRef(-Infinity)
  const [hint, setHint] = useState(false)
  const hintTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const paint = () => {
    const x = Math.min(1, Math.max(0, progress.current.x))
    if (fill.current) fill.current.style.transform = `scaleX(${x.toFixed(4)})`
  }

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      clearTimeout(hintTimer.current)
    },
    [],
  )

  function start() {
    if (pressed.current) return
    pressed.current = true
    setHint(false)
    cancelAnimationFrame(frame.current)
    // Resume from wherever a spring-back left the fill, so a quick
    // re-press does not make anyone start over.
    const from = Math.max(0, progress.current.x)
    const began = performance.now()
    const step = (now: number) => {
      progress.current = { x: from + (now - began) / durationMs, v: 0 }
      if (progress.current.x >= 1) {
        pressed.current = false
        progress.current = { x: 0, v: 0 }
        paint()
        navigator.vibrate?.(12)
        onConfirm()
        return
      }
      paint()
      frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  function release() {
    if (!pressed.current) return
    pressed.current = false
    cancelAnimationFrame(frame.current)
    if (progress.current.x < 0.98) {
      setHint(true)
      clearTimeout(hintTimer.current)
      hintTimer.current = setTimeout(() => setHint(false), 1400)
    }
    if (prefersReducedMotion()) {
      progress.current = { x: 0, v: 0 }
      paint()
      return
    }
    let last = performance.now()
    const back = (now: number) => {
      stepSpring(progress.current, 0, Math.min(0.05, (now - last) / 1000))
      last = now
      paint()
      if (Math.abs(progress.current.x) > 0.001 || Math.abs(progress.current.v) > 0.01) {
        frame.current = requestAnimationFrame(back)
      } else {
        progress.current = { x: 0, v: 0 }
        paint()
      }
    }
    frame.current = requestAnimationFrame(back)
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-description="Press and hold"
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        start()
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault()
          lastKey.current = performance.now()
          start()
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          lastKey.current = performance.now()
          release()
        }
      }}
      onClick={(e) => {
        // detail 0 is a click with no pointer press behind it: assistive
        // technology, or a keyboard we did not see go down.
        if (
          e.detail === 0 &&
          !pressed.current &&
          progress.current.x <= 0 &&
          performance.now() - lastKey.current > 600
        )
          onConfirm()
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative touch-none select-none overflow-hidden [-webkit-touch-callout:none] ${className}`}
    >
      <span
        ref={fill}
        aria-hidden
        // Inline, not Tailwind's scale-x-0: that sets the CSS `scale`
        // property, which multiplies with this transform and pins it at 0.
        style={{ transform: 'scaleX(0)' }}
        className={`pointer-events-none absolute inset-0 origin-left ${fillClassName}`}
      />
      <span className="relative">{hint ? holdingLabel : children}</span>
    </button>
  )
}
