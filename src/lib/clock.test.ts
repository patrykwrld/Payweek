import { describe, expect, it } from 'vitest'
import { resolveClock } from './clock'

const MORNING = '2026-12-20T07:58:00.000Z'
const NIGHT = '2026-12-19T21:00:00.000Z'

describe('resolveClock', () => {
  it('leaves the app alone where there is no widget', () => {
    expect(resolveClock(MORNING, undefined)).toEqual({ value: MORNING, pushToWidget: false })
    expect(resolveClock(null, undefined)).toEqual({ value: null, pushToWidget: false })
  })

  it('takes a clock-in started from the widget', () => {
    expect(resolveClock(null, MORNING)).toEqual({ value: MORNING, pushToWidget: false })
  })

  it('prefers the widget when both are running, because only it can have changed', () => {
    expect(resolveClock(NIGHT, MORNING)).toEqual({ value: MORNING, pushToWidget: false })
  })

  it('copies an app clock-in the widget has never heard of', () => {
    expect(resolveClock(NIGHT, null)).toEqual({ value: NIGHT, pushToWidget: true })
  })

  it('does nothing when neither is running', () => {
    expect(resolveClock(null, null)).toEqual({ value: null, pushToWidget: false })
  })
})
