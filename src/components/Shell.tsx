import { Suspense, useEffect, useRef, type RefObject } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Spring } from '../lib/motion'
import { ScreenSkeleton } from './states'
import { useIsOnline, useQueuedWriteCount } from '../lib/offline'
import { GearIcon, ListIcon, WalletIcon, WeekIcon } from './icons'
import { WidgetSync } from './WidgetSync'

// Four, down from five. Two of the five slots were setup rather than daily
// use, and "Add" was a tab for something the home screen already offers three
// ways to do — so the bar was competing with the screen it sat under.
//
// What is left is the three things somebody does in a week and one place for
// everything they configure once. Rates moved into Setup rather than away:
// it is the first card on that screen, which is more prominent than a tab
// label nobody could tell apart from Settings.
const tabs = [
  { to: '/', label: 'Week', Icon: WeekIcon },
  { to: '/shifts', label: 'Shifts', Icon: ListIcon },
  { to: '/payday', label: 'Payday', Icon: WalletIcon },
  { to: '/settings', label: 'Setup', Icon: GearIcon },
]

function OfflineBar() {
  const online = useIsOnline()
  const queued = useQueuedWriteCount()

  if (online && queued === 0) return null

  return (
    <div
      role="status"
      className="sticky top-0 z-10 -mx-5 mb-4 border-b border-edge bg-surface px-5 py-2 text-center text-xs text-muted"
    >
      {online
        ? `Syncing ${queued} ${queued === 1 ? 'change' : 'changes'}…`
        : queued > 0
        ? `Offline — ${queued} ${
            queued === 1 ? 'change' : 'changes'
          } will sync when you reconnect`
        : 'Offline — your shifts are saved on this device'}
    </div>
  )
}

/**
 * Where you are, drawn as one thing that moves rather than a colour that
 * blinks from tab to tab.
 *
 * On a phone it is a short rule along the bar's top edge — the ledger's own
 * mark, a line under the entry that matters. From `md` up it is the sidebar's
 * soft highlight. Either way it travels on two springs, one per edge: the
 * edge heading towards the new tab is quick, the one leaving is slower, so
 * for a moment it stretches across the gap and then catches itself up.
 * Transform only, so the compositor does all of it.
 */
function TabHighlight({ bar }: { bar: RefObject<HTMLDivElement | null> }) {
  const rule = useRef<HTMLSpanElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const { pathname } = useLocation()
  const state = useRef<{
    near: Spring
    far: Spring
    base: number
    vertical: boolean
    placed: boolean
  } | null>(null)

  useEffect(() => {
    const container = bar.current
    if (!container) return
    if (!state.current) {
      const paint = () => {
        const s = state.current!
        const a = s.near.value
        const length = Math.max(0, s.far.value - a)
        if (s.vertical) {
          if (pill.current)
            pill.current.style.transform = `translate3d(0, ${a.toFixed(2)}px, 0) scaleY(${(length / s.base).toFixed(4)})`
        } else if (rule.current) {
          rule.current.style.transform = `translate3d(${a.toFixed(2)}px, 0, 0) scaleX(${(length / s.base).toFixed(4)})`
        }
      }
      state.current = {
        near: new Spring(0, 'lead', paint),
        far: new Spring(0, 'lead', paint),
        base: 1,
        vertical: false,
        placed: false,
      }
    }
    const s = state.current

    const place = (animate: boolean) => {
      const link = container.querySelector<HTMLElement>('a[aria-current="page"]')
      if (!link) return
      const vertical = matchMedia('(min-width: 48rem)').matches
      let start: number
      let end: number
      if (vertical) {
        start = link.offsetTop
        end = start + link.offsetHeight
        s.base = link.offsetHeight
        if (pill.current) {
          pill.current.style.left = `${link.offsetLeft}px`
          pill.current.style.width = `${link.offsetWidth}px`
          pill.current.style.height = `${s.base}px`
        }
      } else {
        // The rule is narrower than the tab, centred over its icon.
        const mid = link.offsetLeft + link.offsetWidth / 2
        start = mid - 14
        end = mid + 14
        s.base = 28
      }
      const switched = vertical !== s.vertical
      s.vertical = vertical
      if (!animate || !s.placed || switched) {
        s.placed = true
        s.near.jump(start)
        s.far.jump(end)
        return
      }
      // Moving forward, the far edge leads; moving back, the near one does.
      const forward = start > s.near.value
      s.far.to(end, forward ? 'lead' : 'trail')
      s.near.to(start, forward ? 'trail' : 'lead')
    }

    place(true)
    // A ResizeObserver reports once as soon as it starts watching. That first
    // report is not a resize, and jumping on it would cancel the move above.
    let first = true
    const watch = new ResizeObserver(() => {
      if (first) first = false
      else place(false)
    })
    watch.observe(container)
    return () => watch.disconnect()
  }, [bar, pathname])

  return (
    <>
      <span
        ref={rule}
        aria-hidden
        className="pointer-events-none absolute -top-px left-0 h-[2px] w-[28px] origin-left rounded-full bg-accent shadow-[0_0_10px_rgba(94,155,255,0.6)] will-change-transform md:hidden"
      />
      <span
        ref={pill}
        aria-hidden
        className="pointer-events-none absolute top-0 hidden origin-top rounded-xl bg-accent/10 will-change-transform md:block"
      />
    </>
  )
}

/**
 * One app, two shapes.
 *
 * On a phone it is what it has always been: a single column with the tabs
 * under your thumb. From `md` up — which is where payweek.app is usually
 * opened — the same navigation becomes a sidebar and the column gets room to
 * breathe, because a 448px strip floating in a field of black is a phone app
 * someone has left on a monitor, not a website.
 *
 * Deliberately one set of markup with responsive classes rather than two
 * trees: the screens themselves stay identical, so there is no second version
 * of anything to keep in step.
 */
export function Shell() {
  const bar = useRef<HTMLDivElement>(null)
  return (
    <div className="md:flex">
      <WidgetSync />
      <nav
        className="
          fixed inset-x-0 bottom-0 z-30 border-t border-edge bg-void
          pb-[env(safe-area-inset-bottom)]
          supports-[backdrop-filter]:bg-void/72 supports-[backdrop-filter]:backdrop-blur-xl
          md:inset-y-0 md:right-auto md:w-60 md:border-r md:border-t-0 md:pb-0
          md:bg-void md:backdrop-blur-none
        "
      >
        {/* Content used to stop dead at the bar's top border. This fades the
            last few millimetres out instead, so the list reads as continuing
            underneath the blur rather than being cut off by it. Sidebar
            layouts have nothing scrolling under them, so it goes away. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-full h-8 bg-gradient-to-t from-void to-transparent md:hidden"
        />
        <div
          ref={bar}
          className="relative mx-auto flex max-w-md md:h-full md:max-w-none md:flex-col md:gap-1 md:p-4"
        >
          <TabHighlight bar={bar} />
          <p className="mb-6 hidden px-3 pt-2 text-lg font-semibold tracking-tight md:block">
            Payweek<span className="text-accent">.</span>
          </p>
          {tabs.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex flex-1 flex-col items-center gap-1 py-3 text-xs font-semibold transition-colors
                 md:flex-none md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:py-2.5 md:text-sm ${
                   isActive
                     ? 'text-accent'
                     : 'text-muted md:hover:bg-surface md:hover:text-ink'
                 }`
              }
            >
              <Icon />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="md:ml-60 md:min-w-0 md:flex-1">
        {/* Bottom padding clears the tab bar *and* the gesture bar underneath
            it; the top respects a notch. viewport-fit=cover means the WebView
            hands us the whole screen, so this is ours to get right. Neither
            applies once the tabs are a sidebar. */}
        <main
          className="
            mx-auto min-h-dvh w-full max-w-md px-5
            pb-[calc(7rem+env(safe-area-inset-bottom))]
            pt-[calc(2rem+env(safe-area-inset-top))]
            md:max-w-2xl md:px-8 md:pb-20 md:pt-12
          "
        >
          <OfflineBar />
          {/* Screens are fetched on first visit, so one has to cover the
              gap. It sits inside the shell rather than around it: tapping a
              tab should not make the tab bar disappear, and the skeleton is
              what these screens already show while their data loads, so a
              chunk arriving looks like data arriving. */}
          <Suspense fallback={<ScreenSkeleton rows={3} />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
