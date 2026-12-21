import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as CapacitorApp } from '@capacitor/app'
import { reconcileClockWithWidget } from '../lib/clock'
import { loggableAgencies } from '../lib/agencyChoices'
import { useAppData } from '../lib/useAppData'
import { weekPulse } from '../lib/weekPulse'
import { todayISO } from '../lib/weeks'
import { WIDGET_URL, updateWidget, widgetAvailable } from '../lib/widget'
import { widgetSnapshot } from '../lib/widgetSnapshot'

/**
 * Keeps the Android home-screen widget current. Mounted once inside the
 * signed-in shell, renders nothing.
 *
 * - On launch and every time the app comes back to the front, it picks up a
 *   clock-in started from the widget (lib/clock).
 * - Whenever the week's shifts change, it sends the widget a fresh snapshot.
 * - A tap on the widget opens the first screen, whatever screen the app was
 *   last left on, because that is where the clock is.
 */
export function WidgetSync() {
  const data = useAppData()
  const navigate = useNavigate()

  useEffect(() => {
    if (!widgetAvailable()) return
    void reconcileClockWithWidget()
    const resume = CapacitorApp.addListener('resume', () => {
      void reconcileClockWithWidget()
    })
    const opened = CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      if (!url.startsWith(WIDGET_URL)) return
      void reconcileClockWithWidget()
      navigate('/')
    })
    return () => {
      void resume.then((l) => l.remove())
      void opened.then((l) => l.remove())
    }
  }, [navigate])

  const ready = data.status === 'ready'
  const shifts = ready ? data.shifts : null
  const agencies = ready ? data.agencies : null
  const rules = ready ? data.rules : null

  useEffect(() => {
    if (!widgetAvailable() || !shifts || !agencies || !rules) return
    const pulse = weekPulse(shifts, agencies, rules, todayISO())
    const canClockIn = shifts.length > 0 && loggableAgencies(agencies).length > 0
    void updateWidget(widgetSnapshot(pulse, canClockIn))
  }, [shifts, agencies, rules])

  return null
}
