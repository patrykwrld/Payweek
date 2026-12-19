import { describe, expect, it } from 'vitest'
import type { Tables } from './database.types'
import { shortPayMessage } from './agencyMessage'
import { buildAgencyWeeks } from './payday'

const agency: Tables<'agencies'> = {
  id: 'a1',
  user_id: 'u1',
  name: 'Meridian Staffing',
  base_rate_pence: 1200,
  pay_cycle: 'weekly',
  pay_week_start_day: 1,
  pay_delay_days: 4,
  tax_code: null,
  notes: null,
  archived: false,
  created_at: '',
}

const shift = (id: string, date: string, start: string, end: string, breakMin = 0): Tables<'shifts'> => ({
  id,
  user_id: 'u1',
  agency_id: 'a1',
  date,
  start_time: start,
  end_time: end,
  break_minutes: breakMin,
  breaks: [],
  manual_rate_pence: null,
  notes: null,
  created_at: '',
})

// Logged newest first, the way the shifts query returns them.
const weeks = buildAgencyWeeks(
  [shift('s2', '2026-12-03', '08:00:00', '16:00:00', 30), shift('s1', '2026-12-01', '08:00:00', '12:00:00')],
  [agency],
  [],
)
const week = weeks[0]!

describe('shortPayMessage', () => {
  const text = shortPayMessage(week, 12000)

  it('states both figures and the difference', () => {
    // 4h + 7.5h at £12 = £138.00; paid £120.00.
    expect(text).toContain('should have been paid £138.00 gross')
    expect(text).toContain('shows £120.00')
    expect(text).toContain('£18.00 less than expected')
  })

  it('names the week by the day it ended', () => {
    expect(text).toContain('week ending Sun 6 Dec')
  })

  it('lists every shift in the order they were worked', () => {
    const lines = text.split('\n').filter((l) => / to \d\d:\d\d /.test(l))
    expect(lines).toEqual([
      'Tue 1 Dec, 08:00 to 12:00 (4h paid): £48.00',
      'Thu 3 Dec, 08:00 to 16:00 (7.5h paid): £90.00',
    ])
  })

  it('asks, rather than accuses', () => {
    expect(text).toMatch(/Could you have a look/)
    expect(text).not.toMatch(/owe|illegal|legal/i)
  })

  it('reads like a person wrote it: no dashes, bullets or dots', () => {
    expect(text).not.toMatch(/[—–•·]/)
  })
})
