/**
 * The bridge to Payweek's Android home-screen widget.
 *
 * The widget is native (android/app/src/main/java/app/payweek/widget) and
 * cannot run any of the app's code: no Supabase session, no rate engine. So
 * the app hands it a finished snapshot — the week's figure already formatted,
 * whether a clock-in is running — and the widget only ever displays what it
 * was last told. Clocking in is the one thing the widget does by itself,
 * which is why the clock lives on both sides (see lib/clock).
 *
 * Everything here is a no-op off Android, and every call swallows its own
 * failure: a widget that misses one update is stale for a minute, while an
 * exception here would take down the screen it was called from.
 */
import { Capacitor, registerPlugin } from '@capacitor/core'

export interface WidgetSnapshot {
  /** False when nobody is signed in: the widget hides every figure. */
  signedIn: boolean
  /** Whether a clock-in can become a shift (an agency and a shift exist). */
  canClockIn: boolean
  /** "£412.50" — already formatted, the widget does no arithmetic. */
  weekTotal: string
  /** "31.5h · 4 shifts" */
  weekDetail: string
  /** "Week ending Sun 21 Dec", so a stale figure says which week it is. */
  weekLabel: string
}

interface PayweekWidgetPlugin {
  update(snapshot: WidgetSnapshot): Promise<void>
  setClock(options: { clockedInAt: string | null }): Promise<void>
  getClock(): Promise<{ clockedInAt: string | null }>
}

/** The link the widget opens the app with (PayweekWidgetProvider.WIDGET_URL). */
export const WIDGET_URL = 'payweek://widget'

const plugin = registerPlugin<PayweekWidgetPlugin>('PayweekWidget')

export function widgetAvailable(): boolean {
  return Capacitor.getPlatform() === 'android'
}

export async function updateWidget(snapshot: WidgetSnapshot): Promise<void> {
  if (!widgetAvailable()) return
  try {
    await plugin.update(snapshot)
  } catch {
    // Stale for now; the next change sends a fresh snapshot.
  }
}

export async function setWidgetClock(clockedInAt: string | null): Promise<void> {
  if (!widgetAvailable()) return
  try {
    await plugin.setClock({ clockedInAt })
  } catch {
    // See updateWidget.
  }
}

/** The widget's idea of the clock, or undefined where there is no widget. */
export async function readWidgetClock(): Promise<string | null | undefined> {
  if (!widgetAvailable()) return undefined
  try {
    const { clockedInAt } = await plugin.getClock()
    return clockedInAt ?? null
  } catch {
    return undefined
  }
}

export const SIGNED_OUT_SNAPSHOT: WidgetSnapshot = {
  signedIn: false,
  canClockIn: false,
  weekTotal: '',
  weekDetail: '',
  weekLabel: '',
}
