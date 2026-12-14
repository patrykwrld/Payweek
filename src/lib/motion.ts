/**
 * Spring motion, the two curves the app uses.
 *
 * Both are pure functions of progress p in [0, 1], so the same p always
 * draws the same frame: nothing accumulates between frames, a dropped frame
 * costs smoothness and never correctness, and both are testable.
 *
 * They start with zero velocity, so the first frame on a 120 Hz screen does
 * not jump, and they end exactly on 1, so a figure always lands on its true
 * value rather than a rounding of it.
 */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

/* A damped spring released from rest (damping ratio about 0.55): one
   overshoot of about 12%, then it settles. Normalised so spring(1) === 1. */
const springRaw = (p: number) =>
  1 - Math.exp(-6.5 * p) * (Math.cos(9.86 * p) + (6.5 / 9.86) * Math.sin(9.86 * p))
const SPRING_END = springRaw(1)

/** Physical travel: a digit rolling, a bar filling. */
export function spring(p: number): number {
  if (p <= 0) return 0
  if (p >= 1) return 1
  return springRaw(p) / SPRING_END
}

/* Critically damped: no overshoot. For opacity, where going past 1 means
   nothing and going past 0 flickers. */
const softRaw = (q: number) => 1 - Math.exp(-7 * q) * (1 + 7 * q)
const SOFT_END = softRaw(1)

/** Fades and anything that must not overshoot. */
export function soft(p: number): number {
  if (p <= 0) return 0
  if (p >= 1) return 1
  return softRaw(p) / SOFT_END
}

export interface DigitFrame {
  /** The character this column settles on. */
  char: string
  /** 'roll' columns move a 0–9 strip; 'fade' columns crossfade a symbol. */
  kind: 'roll' | 'fade' | 'still'
  /** For 'roll': which digit the strip is showing, 0–9, fractional mid-roll. */
  position: number
  /** For 'fade': how far the new character has faded in, 0–1. */
  opacity: number
}

/**
 * One frame of an odometer rolling from one string to another, `elapsed`
 * seconds in. Columns are aligned from the right, so £9.99 → £10.00 adds a
 * column at the left rather than shifting every digit one place.
 *
 * Each column starts `stagger` seconds after the one to its left, which is
 * what makes it read as a mechanism and not a flicker.
 */
export function odometerFrame(
  from: string,
  to: string,
  elapsed: number,
  duration = 0.65,
  stagger = 0.04,
): DigitFrame[] {
  const n = Math.max(from.length, to.length)
  const a = from.padStart(n, ' ')
  const b = to.padStart(n, ' ')
  const frames: DigitFrame[] = []
  for (let i = 0; i < n; i++) {
    const before = a[i]!
    const after = b[i]!
    const local = clamp01((elapsed - i * stagger) / duration)
    if (/\d/.test(before) && /\d/.test(after)) {
      // Clamped to the strip: the spring's overshoot past 9 or below 0 would
      // show the empty space beyond the last digit for a frame.
      const pos = Math.min(9, Math.max(0, +before + (+after - +before) * spring(local)))
      frames.push({ char: after, kind: 'roll', position: pos, opacity: 1 })
    } else if (before === after) {
      frames.push({ char: after, kind: 'still', position: 0, opacity: 1 })
    } else {
      frames.push({
        char: after,
        kind: 'fade',
        position: 0,
        opacity: soft(clamp01((elapsed - i * stagger) / (duration * 0.65))),
      })
    }
  }
  return frames
}

/** How long a roll between two strings of this length takes, in seconds. */
export function odometerDuration(length: number, duration = 0.65, stagger = 0.04): number {
  return duration + Math.max(0, length - 1) * stagger
}

/**
 * A damped spring stepped through time — for motion that has to start from
 * wherever it currently is, such as a hold-to-confirm fill let go halfway.
 * Each spring copies its stiffness and damping, so changing one never
 * changes another.
 */
export function stepSpring(
  state: { x: number; v: number },
  target: number,
  dt: number,
  stiffness = 280,
  damping = 22,
): void {
  // Sub-stepped at 1/120 s so the result does not depend on the frame rate.
  const steps = Math.max(1, Math.ceil(dt * 120))
  const h = dt / steps
  for (let i = 0; i < steps; i++) {
    const force = -stiffness * (state.x - target) - damping * state.v
    state.v += force * h
    state.x += state.v * h
  }
}

export const prefersReducedMotion = () =>
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The feel of each kind of movement, as stiffness and damping.
 *
 * follow — tracks a finger or pointer: no lag, no overshoot.
 * settle — lands on a choice: one small overshoot, then still.
 * soft   — something large moving, like a sheet: unhurried, barely past.
 * lead / trail — the two edges of a highlight travelling between tabs.
 *          The leading edge is quick and the trailing one lags, so it
 *          stretches toward where it is going and catches itself up.
 * pop    — a small thing confirming, like a figure being nudged.
 */
export const SPRINGS = {
  follow: { stiffness: 900, damping: 50 },
  settle: { stiffness: 280, damping: 22 },
  soft: { stiffness: 260, damping: 24 },
  lead: { stiffness: 620, damping: 36 },
  trail: { stiffness: 190, damping: 19 },
  pop: { stiffness: 520, damping: 16 },
} as const

export type SpringName = keyof typeof SPRINGS

/**
 * One animated value, driven by a real spring.
 *
 * Unlike a CSS transition it can be retargeted mid-flight without a jolt —
 * it keeps its velocity — which is what lets a dragged sheet be let go, or a
 * tab highlight change its mind halfway across. It paints through `onFrame`,
 * which should only ever write a transform or an opacity.
 *
 * Reduced motion: every move is a jump to the end.
 */
export class Spring {
  value: number
  velocity = 0
  private target: number
  private feel: { stiffness: number; damping: number }
  private frame = 0
  private last = 0
  private rest?: () => void
  private readonly onFrame: (value: number) => void

  constructor(initial: number, feel: SpringName, onFrame: (value: number) => void) {
    this.value = initial
    this.target = initial
    this.feel = { ...SPRINGS[feel] }
    this.onFrame = onFrame
  }

  /**
   * Head for `target`, optionally with a different feel from here on, and
   * optionally be told once it has come to rest there.
   */
  to(target: number, feel?: SpringName, onRest?: () => void): void {
    this.target = target
    if (feel) this.feel = { ...SPRINGS[feel] }
    this.rest = onRest
    if (prefersReducedMotion()) {
      this.stop()
      this.value = target
      this.velocity = 0
      this.onFrame(target)
      this.settled()
      return
    }
    if (this.frame) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  /** Be at `value` now, with no motion — for following a finger exactly. */
  jump(value: number): void {
    this.stop()
    this.rest = undefined
    this.value = this.target = value
    this.velocity = 0
    this.onFrame(value)
  }

  /** Throw it: give it speed, then let it settle on its target. */
  kick(velocity: number): void {
    this.velocity = velocity
    this.to(this.target, undefined, this.rest)
  }

  stop(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  private settled() {
    const rest = this.rest
    this.rest = undefined
    rest?.()
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const state = { x: this.value, v: this.velocity }
    stepSpring(state, this.target, dt, this.feel.stiffness, this.feel.damping)
    this.value = state.x
    this.velocity = state.v
    const span = Math.max(1, Math.abs(this.target))
    if (
      Math.abs(this.value - this.target) < 0.0005 * span &&
      Math.abs(this.velocity) < 0.005 * span
    ) {
      this.value = this.target
      this.velocity = 0
      this.frame = 0
      this.onFrame(this.value)
      this.settled()
      return
    }
    this.onFrame(this.value)
    this.frame = requestAnimationFrame(this.tick)
  }
}
