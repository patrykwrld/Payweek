import { describe, expect, it } from 'vitest'
import type { WeekPulse } from './weekPulse'
import { widgetSnapshot } from './widgetSnapshot'

const pulse = (over: Partial<WeekPulse>): WeekPulse => ({
  grossPence: 0,
  paidMinutes: 0,
  shiftCount: 0,
  previousGrossPence: null,
  dayOfWeek: 1,
  weekEnd: '2026-12-20',
  paydayDate: null,
  daysToPayday: null,
  perDay: [],
  byAgency: [],
  ...over,
})

describe('widgetSnapshot', () => {
  it('formats the week the way the first screen does', () => {
    expect(widgetSnapshot(pulse({ grossPence: 41250, paidMinutes: 1890, shiftCount: 4 }), true)).toEqual({
      signedIn: true,
      canClockIn: true,
      weekTotal: '£412.50',
      weekDetail: '31.5h · 4 shifts',
      weekLabel: 'Week ending Sun 20 Dec',
    })
  })

  it('says one shift, not one shifts', () => {
    expect(widgetSnapshot(pulse({ grossPence: 9000, paidMinutes: 450, shiftCount: 1 }), true).weekDetail).toBe(
      '7.5h · 1 shift',
    )
  })

  it('reads sensibly on a Monday morning', () => {
    const s = widgetSnapshot(pulse({}), false)
    expect(s.weekTotal).toBe('£0.00')
    expect(s.weekDetail).toBe('No shifts yet')
    expect(s.canClockIn).toBe(false)
  })
})
