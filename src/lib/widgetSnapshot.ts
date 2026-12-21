import { formatMinutes, formatPence } from './money'
import type { WeekPulse } from './weekPulse'
import { formatDay } from './weeks'
import type { WidgetSnapshot } from './widget'

/**
 * What the home-screen widget shows for a week, worked out here because the
 * widget can't do any of it. `canClockIn` mirrors the first screen: a clock
 * out turns into a shift against the last shift's agency, so with no shifts
 * there is nothing for a clock-in to become.
 */
export function widgetSnapshot(pulse: WeekPulse, canClockIn: boolean): WidgetSnapshot {
  const shifts = pulse.shiftCount === 1 ? '1 shift' : `${pulse.shiftCount} shifts`
  return {
    signedIn: true,
    canClockIn,
    weekTotal: formatPence(pulse.grossPence),
    weekDetail:
      pulse.shiftCount === 0 ? 'No shifts yet' : `${formatMinutes(pulse.paidMinutes)} · ${shifts}`,
    weekLabel: `Week ending ${formatDay(pulse.weekEnd)}`,
  }
}
