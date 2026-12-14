import { describe, expect, it } from 'vitest'
import { odometerFrame, soft, spring, stepSpring } from './motion'

describe('spring and soft', () => {
  it('start at 0 and land exactly on 1', () => {
    for (const f of [spring, soft]) {
      expect(f(0)).toBe(0)
      expect(f(1)).toBe(1)
      expect(f(-1)).toBe(0)
      expect(f(2)).toBe(1)
    }
  })

  it('spring overshoots once by about 12%, soft never does', () => {
    let springPeak = 0
    let softPeak = 0
    for (let i = 0; i <= 1000; i++) {
      springPeak = Math.max(springPeak, spring(i / 1000))
      softPeak = Math.max(softPeak, soft(i / 1000))
    }
    expect(springPeak).toBeGreaterThan(1.1)
    expect(springPeak).toBeLessThan(1.14)
    expect(softPeak).toBe(1)
  })
})

describe('odometerFrame', () => {
  const settled = (from: string, to: string) =>
    odometerFrame(from, to, 5).map((f) => f.char).join('').trim()

  it('settles on the target string, whatever it started from', () => {
    expect(settled('£437.53', '£30.00')).toBe('£30.00')
    expect(settled('£9.99', '£10.00')).toBe('£10.00')
    expect(settled('£0.00', '£0.00')).toBe('£0.00')
  })

  it('rolls digits, keeps unchanged symbols still', () => {
    const f = odometerFrame('£30.00', '£31.00', 0)
    expect(f[0]).toMatchObject({ char: '£', kind: 'still' })
    expect(f[3]).toMatchObject({ char: '.', kind: 'still' })
    expect(f[2]).toMatchObject({ kind: 'roll', position: 0 })
  })

  it('never shows a position off the 0–9 strip', () => {
    for (let t = 0; t < 1.5; t += 0.01) {
      for (const f of odometerFrame('£00.00', '£99.99', t)) {
        expect(f.position).toBeGreaterThanOrEqual(0)
        expect(f.position).toBeLessThanOrEqual(9)
      }
    }
  })

  it('fades in a column that did not exist before', () => {
    const f = odometerFrame('£9.99', '£10.00', 0)
    expect(f[0]).toMatchObject({ char: '£', kind: 'fade', opacity: 0 })
  })
})

describe('stepSpring', () => {
  it('returns to rest at the target and is independent of frame rate', () => {
    const a = { x: 0.6, v: 0 }
    const b = { x: 0.6, v: 0 }
    for (let i = 0; i < 120; i++) stepSpring(a, 0, 1 / 60)
    for (let i = 0; i < 240; i++) stepSpring(b, 0, 1 / 120)
    expect(Math.abs(a.x)).toBeLessThan(0.001)
    expect(Math.abs(a.x - b.x)).toBeLessThan(1e-9)
  })
})

describe('SPRINGS', () => {
  it('each spring is its own copy, so changing one never changes another', async () => {
    const { Spring, SPRINGS } = await import('./motion')
    // Node has no animation frames; the springs only need to be scheduled.
    globalThis.requestAnimationFrame ??= () => 1
    globalThis.cancelAnimationFrame ??= () => {}
    const s = new Spring(0, 'settle', () => {})
    s.to(1, 'pop')
    s.stop()
    expect(SPRINGS.settle).toEqual({ stiffness: 280, damping: 22 })
  })

  it('says when it has come to rest, once, on the target', async () => {
    const { Spring } = await import('./motion')
    // A fake clock: each frame is 1/60s later than the last.
    let now = 0
    let queued: FrameRequestCallback | null = null
    const raf = globalThis.requestAnimationFrame
    const caf = globalThis.cancelAnimationFrame
    globalThis.requestAnimationFrame = (cb) => ((queued = cb), 1)
    globalThis.cancelAnimationFrame = () => (queued = null)
    const realNow = performance.now
    performance.now = () => now
    try {
      const seen: number[] = []
      let rested = 0
      const s = new Spring(0, 'follow', (v) => seen.push(v))
      s.to(400, undefined, () => rested++)
      for (let i = 0; i < 600 && queued; i++) {
        now += 1000 / 60
        const cb: FrameRequestCallback = queued
        queued = null
        cb(now)
      }
      expect(rested).toBe(1)
      expect(seen.at(-1)).toBe(400)
      expect(s.velocity).toBe(0)
    } finally {
      globalThis.requestAnimationFrame = raf
      globalThis.cancelAnimationFrame = caf
      performance.now = realNow
    }
  })
})
