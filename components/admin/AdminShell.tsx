'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Logo from '@/components/Logo'
import LoadingScreen from '@/components/LoadingScreen'

// One home for everything behind the counter: the admin pages and the shop's stock register.
// Laptop: sidebar on the left. Phone: yellow top bar and an ink tab bar at the bottom.
// The owner sees every tab; shop staff (stock register only) see just "Shop stock".
// Tab changes animate like the site's bottom bar: the tapped tab grows into a yellow pill
// straight away, and the hopping-& loading screen covers the wait for the next page.

type Badge = 'listings' | 'orders' | 'notify'
type Tab = { href: string; label: string; short: string; icon: string; badge?: Badge; ownerOnly: boolean; match: (p: string) => boolean }

const TABS: Tab[] = [
  { href: '/admin', label: 'Overview', short: 'Overview', icon: 'fa-chart-simple', ownerOnly: true, match: p => p === '/admin' },
  { href: '/admin/listings', label: 'Listings', short: 'Listings', icon: 'fa-book', badge: 'listings', ownerOnly: true, match: p => p.startsWith('/admin/listings') },
  { href: '/admin/orders', label: 'Kit orders', short: 'Orders', icon: 'fa-box', badge: 'orders', ownerOnly: true, match: p => p.startsWith('/admin/orders') },
  { href: '/admin/stock', label: 'Stock & notify', short: 'Notify', icon: 'fa-bell', badge: 'notify', ownerOnly: true, match: p => p.startsWith('/admin/stock') },
  { href: '/stock', label: 'Shop stock', short: 'Shop', icon: 'fa-warehouse', ownerOnly: false, match: p => p === '/stock' || p.startsWith('/stock/') },
]

// Loading screen timing (same as the site's bottom bar)
const MIN_SHOW_MS = 450
const SETTLE_MS = 200
const MAX_SHOW_MS = 8000

export default function AdminShell({ children, isOwner, name }: { children: ReactNode; isOwner: boolean; name: string }) {
  const router = useRouter()
  const pathname = usePathname() || '/admin'
  const tabs = TABS.filter(t => isOwner || !t.ownerOnly)
  const current = tabs.find(t => t.match(pathname))
  const [selected, setSelected] = useState(current?.href || '')
  const [overlay, setOverlay] = useState<'off' | 'on' | 'out'>('off')
  const [label, setLabel] = useState('')
  const fromPath = useRef(pathname)
  const startedAt = useRef(0)
  const [badges, setBadges] = useState<Record<Badge, number>>({ listings: 0, orders: 0, notify: 0 })

  // Keep the lit tab in step with the page (also covers links inside pages and the back button)
  useEffect(() => { setSelected(tabs.find(t => t.match(pathname))?.href || '') }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  // Loading screen: once the new page is in, wait for the minimum time and a settle moment, then fade out
  useEffect(() => {
    if (overlay !== 'on' || pathname === fromPath.current) return
    let cancelled = false
    const timers: ReturnType<typeof setTimeout>[] = []
    const wait = Math.max(0, MIN_SHOW_MS - (Date.now() - startedAt.current))
    timers.push(setTimeout(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        timers.push(setTimeout(() => {
          if (cancelled) return
          window.scrollTo(0, 0)
          setOverlay('out')
        }, SETTLE_MS))
      }))
    }, wait))
    return () => { cancelled = true; timers.forEach(clearTimeout) }
  }, [pathname, overlay])

  useEffect(() => {
    if (overlay !== 'out') return
    const t = setTimeout(() => setOverlay('off'), 280)
    return () => clearTimeout(t)
  }, [overlay])

  // Safety: the loading screen can never get stuck
  useEffect(() => {
    if (overlay !== 'on') return
    const t = setTimeout(() => setOverlay('off'), MAX_SHOW_MS)
    return () => clearTimeout(t)
  }, [overlay])

  function go(t: Tab) {
    setSelected(t.href)
    if (t.match(pathname) && pathname === t.href) return // already here
    fromPath.current = pathname
    startedAt.current = Date.now()
    setLabel('Opening ' + t.label)
    setOverlay('on')
    router.push(t.href)
  }

  // Counts of things waiting for the owner. Each call fails quietly so one broken endpoint never blanks the bar.
  useEffect(() => {
    if (!isOwner) return
    let gone = false
    ;(async () => {
      const next: Record<Badge, number> = { listings: 0, orders: 0, notify: 0 }
      try {
        const l = await fetch('/api/listings?admin=true&t=' + Date.now(), { cache: 'no-store' }).then(r => r.json())
        if (Array.isArray(l)) next.listings = l.filter((x: any) => x.status === 'pending').length
      } catch {}
      try {
        const o = await fetch('/api/kit-orders', { cache: 'no-store' }).then(r => r.json())
        if (Array.isArray(o)) next.orders = o.filter((x: any) => x.status === 'cancellation_requested' || x.status === 'cancel_requested').length
      } catch {}
      try {
        const n = await fetch('/api/stock/notify', { cache: 'no-store' }).then(r => r.json())
        if (Array.isArray(n)) next.notify = n.filter((x: any) => !x.notified).length
      } catch {}
      if (!gone) setBadges(next)
    })()
    return () => { gone = true }
  }, [isOwner, pathname])

  const count = (t: Tab) => (t.badge ? badges[t.badge] : 0)
  const hasBar = tabs.length > 1
  const loadingOn = overlay !== 'off'

  return (
    // --wr-tabbar: room the phone tab bar takes, so fixed footers on pages (stock bills) sit above it
    <div className={'min-h-screen bg-[#FFF8E7] text-[#1C1916] antialiased font-[\'Plus_Jakarta_Sans\',sans-serif] ' + (hasBar ? '[--wr-tabbar:76px] lg:[--wr-tabbar:0px]' : '[--wr-tabbar:0px]')}>

      {loadingOn && <LoadingScreen out={overlay === 'out'} label={label} />}

      {/* ── Laptop: sidebar ─────────────────────────────────────────── */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[248px] z-40 flex-col bg-[#FFE08A] border-r-2 border-[#1C1916] overflow-hidden">
        <img src="/brand/ampersand.png" alt="" aria-hidden="true" className="pointer-events-none select-none absolute -left-10 -bottom-10 w-52 opacity-[0.12] -rotate-12" />
        <div className="relative px-5 pt-6 pb-5 flex flex-col gap-3">
          <Link href={isOwner ? '/admin' : '/stock'} aria-label="Admin home"><Logo height={30} /></Link>
          <span className="self-start -rotate-2 px-2.5 py-0.5 rounded-md bg-[#1C1916] text-[#FFE08A] text-[11px] font-extrabold uppercase tracking-wider">{isOwner ? 'Admin' : 'Shop team'}</span>
        </div>
        <nav aria-label="Admin" className="relative flex-1 px-3 flex flex-col gap-1.5">
          {tabs.map(t => {
            const on = selected === t.href
            const n = count(t)
            return (
              <button key={t.href} type="button" onClick={() => go(t)} aria-current={on ? 'page' : undefined}
                className={'flex items-center gap-3 h-11 px-3.5 rounded-full text-[14px] text-left transition-all duration-300 ease-out active:scale-[0.97] ' + (on ? 'wr-stk-sm bg-[#1C1916] text-[#FFE08A] font-bold translate-x-1' : 'font-semibold hover:bg-white/60 hover:translate-x-1')}>
                <i className={'fa-solid ' + t.icon + ' w-4 text-center text-[14px] transition-transform duration-300 ' + (on ? 'scale-110' : '')} />
                <span className="flex-1 truncate">{t.label}</span>
                {n > 0 && <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#FD6830] border-[1.5px] border-[#1C1916] text-[#1C1916] text-[11px] font-extrabold flex items-center justify-center">{n}</span>}
              </button>
            )
          })}
        </nav>
        <div className="relative px-4 pb-5 pt-3 flex flex-col gap-2 border-t-2 border-[#1C1916]/15 mx-3">
          <p className="text-[12px] font-semibold text-[#1C1916]/70 truncate px-1">Signed in as {name}</p>
          <Link href="/" className="wr-stk-sm h-10 rounded-full bg-white flex items-center justify-center gap-2 text-[13px] font-bold">
            <i className="fa-solid fa-arrow-left text-[12px]" />Back to the site
          </Link>
        </div>
      </aside>

      {/* ── Phone: top bar ──────────────────────────────────────────── */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#FFE08A] border-b-2 border-[#1C1916]" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="h-14 px-4 flex items-center gap-2.5">
          <Link href={isOwner ? '/admin' : '/stock'} aria-label="Admin home"><Logo height={24} /></Link>
          <span className="-rotate-2 px-2 py-0.5 rounded-md bg-[#1C1916] text-[#FFE08A] text-[10px] font-extrabold uppercase tracking-wider">{isOwner ? 'Admin' : 'Shop team'}</span>
          <span className="flex-1 min-w-0 truncate text-right text-[13px] font-bold">{current?.label || ''}</span>
          <Link href="/" aria-label="Back to the site" className="wr-stk-sm w-9 h-9 rounded-full bg-white flex items-center justify-center shrink-0">
            <i className="fa-solid fa-arrow-right-from-bracket text-[13px]" />
          </Link>
        </div>
      </header>

      {/* ── Page ────────────────────────────────────────────────────── */}
      <main className={'lg:ml-[248px] min-h-screen lg:pb-12 ' + (hasBar ? 'pb-28' : 'pb-12')}>
        {children}
      </main>

      {/* ── Phone: bottom tab bar (the tapped tab grows into a yellow pill with its name) ── */}
      {hasBar && (
        <nav aria-label="Admin" className="lg:hidden fixed inset-x-0 flex justify-center px-3 pointer-events-none"
          style={{ zIndex: loadingOn ? 300 : 40, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)' }}>
          <div className="pointer-events-auto w-full max-w-[420px] h-[56px] bg-[#1C1916] rounded-full px-1.5 flex items-center justify-between gap-0.5" style={{ boxShadow: '2px 3px 0 #FD6830' }}>
            {tabs.map(t => {
              const on = selected === t.href
              const n = count(t)
              return (
                <button key={t.href} type="button" onClick={() => go(t)} aria-label={t.label} aria-current={on ? 'page' : undefined}
                  className={'relative h-11 rounded-full flex items-center justify-center select-none transition-all duration-300 ease-out active:scale-95 ' + (on ? 'px-3.5 gap-1.5 flex-row bg-[#FFE08A] text-[#1C1916]' : 'flex-1 min-w-0 flex-col gap-0.5 text-white/90 hover:text-[#FFE08A]')}>
                  <i className={'fa-solid ' + t.icon + ' ' + (on ? 'text-[13px]' : 'text-[14px]')} />
                  <span className={'whitespace-nowrap font-bold leading-none ' + (on ? 'text-[13px]' : 'text-[10px]')}>{t.short}</span>
                  {n > 0 && <span className={'absolute top-0 min-w-[16px] h-4 px-1 rounded-full bg-[#FD6830] border border-[#1C1916] text-[#1C1916] text-[9px] font-extrabold flex items-center justify-center ' + (on ? '-right-0.5' : 'right-[14%]')}>{n}</span>}
                </button>
              )
            })}
          </div>
        </nav>
      )}
    </div>
  )
}
