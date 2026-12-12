'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import Logo from '@/components/Logo'

// One home for everything behind the counter: the admin pages and the shop's stock register.
// Laptop: sidebar on the left. Phone: yellow top bar and an ink tab bar at the bottom.
// The owner sees every tab; shop staff (stock register only) see just "Shop stock".

type Badge = 'listings' | 'orders' | 'notify'
type Tab = { href: string; label: string; short: string; icon: string; badge?: Badge; ownerOnly: boolean; match: (p: string) => boolean }

const TABS: Tab[] = [
  { href: '/admin', label: 'Overview', short: 'Overview', icon: 'fa-chart-simple', ownerOnly: true, match: p => p === '/admin' },
  { href: '/admin/listings', label: 'Listings', short: 'Listings', icon: 'fa-book', badge: 'listings', ownerOnly: true, match: p => p.startsWith('/admin/listings') },
  { href: '/admin/orders', label: 'Kit orders', short: 'Orders', icon: 'fa-box', badge: 'orders', ownerOnly: true, match: p => p.startsWith('/admin/orders') },
  { href: '/admin/stock', label: 'Stock & notify', short: 'Notify', icon: 'fa-bell', badge: 'notify', ownerOnly: true, match: p => p.startsWith('/admin/stock') },
  { href: '/stock', label: 'Shop stock register', short: 'Shop', icon: 'fa-warehouse', ownerOnly: false, match: p => p === '/stock' || p.startsWith('/stock/') },
]

export default function AdminShell({ children, isOwner, name }: { children: ReactNode; isOwner: boolean; name: string }) {
  const pathname = usePathname() || '/admin'
  const tabs = TABS.filter(t => isOwner || !t.ownerOnly)
  const active = tabs.find(t => t.match(pathname))
  const [badges, setBadges] = useState<Record<Badge, number>>({ listings: 0, orders: 0, notify: 0 })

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

  return (
    <div className="min-h-screen bg-[#FFF8E7] text-[#1C1916] antialiased font-['Plus_Jakarta_Sans',sans-serif]">

      {/* ── Laptop: sidebar ─────────────────────────────────────────── */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[248px] z-40 flex-col bg-[#FFE08A] border-r-2 border-[#1C1916] overflow-hidden">
        <img src="/brand/ampersand.png" alt="" aria-hidden="true" className="pointer-events-none select-none absolute -left-10 -bottom-10 w-52 opacity-[0.12] -rotate-12" />
        <div className="relative px-5 pt-6 pb-5 flex flex-col gap-3">
          <Link href={isOwner ? '/admin' : '/stock'} aria-label="Admin home"><Logo height={30} /></Link>
          <span className="self-start -rotate-2 px-2.5 py-0.5 rounded-md bg-[#1C1916] text-[#FFE08A] text-[11px] font-extrabold uppercase tracking-wider">{isOwner ? 'Admin' : 'Shop team'}</span>
        </div>
        <nav aria-label="Admin" className="relative flex-1 px-3 flex flex-col gap-1.5">
          {tabs.map(t => {
            const on = active?.href === t.href
            const n = count(t)
            return (
              <Link key={t.href} href={t.href} aria-current={on ? 'page' : undefined}
                className={'flex items-center gap-3 h-11 px-3.5 rounded-full text-[14px] transition-colors ' + (on ? 'wr-stk-sm bg-[#1C1916] text-[#FFE08A] font-bold' : 'font-semibold hover:bg-white/60')}>
                <i className={'fa-solid ' + t.icon + ' w-4 text-center text-[14px]'} />
                <span className="flex-1 truncate">{t.label}</span>
                {n > 0 && <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#FD6830] border-[1.5px] border-[#1C1916] text-[#1C1916] text-[11px] font-extrabold flex items-center justify-center">{n}</span>}
              </Link>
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
          <span className="flex-1 min-w-0 truncate text-right text-[13px] font-bold">{active?.label || ''}</span>
          <Link href="/" aria-label="Back to the site" className="wr-stk-sm w-9 h-9 rounded-full bg-white flex items-center justify-center shrink-0">
            <i className="fa-solid fa-arrow-right-from-bracket text-[13px]" />
          </Link>
        </div>
      </header>

      {/* ── Page ────────────────────────────────────────────────────── */}
      <main className="lg:ml-[248px] min-h-screen pb-28 lg:pb-12">
        {children}
      </main>

      {/* ── Phone: bottom tab bar ───────────────────────────────────── */}
      {tabs.length > 1 && (
        <nav aria-label="Admin" className="lg:hidden fixed inset-x-0 z-40 flex justify-center px-3 pointer-events-none" style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)' }}>
          <div className="pointer-events-auto w-full max-w-[420px] h-[58px] bg-[#1C1916] rounded-full px-1.5 flex items-center justify-between gap-0.5" style={{ boxShadow: '2px 3px 0 #FD6830' }}>
            {tabs.map(t => {
              const on = active?.href === t.href
              const n = count(t)
              return (
                <Link key={t.href} href={t.href} aria-label={t.label} aria-current={on ? 'page' : undefined}
                  className={'relative flex-1 h-11 rounded-full flex flex-col items-center justify-center gap-0.5 ' + (on ? 'bg-[#FFE08A] text-[#1C1916]' : 'text-white/90')}>
                  <i className={'fa-solid ' + t.icon + ' text-[14px]'} />
                  <span className="text-[10px] font-bold leading-none">{t.short}</span>
                  {n > 0 && <span className="absolute top-0.5 right-[18%] min-w-[16px] h-4 px-1 rounded-full bg-[#FD6830] border border-[#1C1916] text-[#1C1916] text-[9px] font-extrabold flex items-center justify-center">{n}</span>}
                </Link>
              )
            })}
          </div>
        </nav>
      )}
    </div>
  )
}
