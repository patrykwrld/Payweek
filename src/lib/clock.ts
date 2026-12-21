/**
 * The running clock-in, shared by the first screen and the home-screen
 * widget.
 *
 * Only the start instant is stored (an ISO string); elapsed time is always
 * derived, so a WebView frozen for six hours wakes up with the right number.
 *
 * On Android there are two copies: localStorage, which the app reads
 * synchronously, and the widget's own storage, which the widget writes when
 * somebody clocks in from the home screen. The app writes both on every
 * change. The widget only ever starts a clock, never stops one (stopping
 * writes a shift, which needs the app), so reconciling is simple: a clock
 * the widget has and the app doesn't was started from the widget, and wins;
 * a clock the app has and the widget doesn't predates the widget, and is
 * copied across. See resolveClock.
 */
import { useSyncExternalStore } from 'react'
import { readWidgetClock, setWidgetClock } from './widget'

export const CLOCK_KEY = 'payweek-clocked-in-at'

const listeners = new Set<() => void>()

function readLocal(): string | null {
  try {
    return localStorage.getItem(CLOCK_KEY)
  } catch {
    return null
  }
}

function writeLocal(value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(CLOCK_KEY)
    else localStorage.setItem(CLOCK_KEY, value)
  } catch {
    // Storage blocked: the clock lasts as long as the screen does.
  }
  listeners.forEach((l) => l())
}

export function getClockedInAt(): string | null {
  return readLocal()
}

/** Start (an ISO instant) or stop (null) the clock, everywhere. */
export function setClockedInAt(value: string | null): void {
  writeLocal(value)
  void setWidgetClock(value)
}

export function useClockedInAt(): string | null {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    readLocal,
    () => null,
  )
}

/**
 * What the clock should be, given the app's copy and the widget's.
 * `widget` is undefined where there is no widget (the web, iPhone).
 */
export function resolveClock(
  local: string | null,
  widget: string | null | undefined,
): { value: string | null; pushToWidget: boolean } {
  if (widget === undefined) return { value: local, pushToWidget: false }
  if (widget !== null) return { value: widget, pushToWidget: false }
  return { value: local, pushToWidget: local !== null }
}

/** Bring the app's clock in line with the widget's. Call on launch and resume. */
export async function reconcileClockWithWidget(): Promise<void> {
  const local = readLocal()
  const { value, pushToWidget } = resolveClock(local, await readWidgetClock())
  if (value !== local) writeLocal(value)
  if (pushToWidget) void setWidgetClock(value)
}
