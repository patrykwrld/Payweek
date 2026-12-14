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
