'use client'
import { useEffect, useState } from 'react'
import { kits } from '@/lib/kit-prices'

// Admin › Stock & notify: mark kit items out of stock, and tell people when they are back.
// Only the owner can open it (checked on the server in app/admin/layout.tsx).

const STORE_NAME = 'wrap&read'

// Build the unique item list once, with which classes each item appears in.
function buildItemIndex() {
  const map = new Map<string, Set<number>>()
  for (const key of Object.keys(kits)) {
    const cls = Number(key)
    const kit = (kits as any)[cls]
    for (const it of [...kit.ncert, ...kit.pvt, ...kit.stationery]) {
      if (!map.has(it.name)) map.set(it.name, new Set())
      map.get(it.name)!.add(cls)
    }
    for (const nb of kit.notebooks) {
      if (!map.has(nb.name)) map.set(nb.name, new Set())
      map.get(nb.name)!.add(cls)
    }
  }
  return Array.from(map.entries())
    .map(([name, classes]) => ({ name, classes: Array.from(classes).sort((a, b) => a - b) }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export default function AdminStockPage() {
  const [tab, setTab] = useState<'stock' | 'notify'>('stock')
  const [oos, setOos] = useState<Set<string>>(new Set())
  const [notifies, setNotifies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [onlyOut, setOnlyOut] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  const items = buildItemIndex()

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const [s, n] = await Promise.all([
        fetch('/api/stock', { cache: 'no-store' }).then(r => r.json()),
        fetch('/api/stock/notify', { cache: 'no-store' }).then(r => r.json()),
      ])
      if (s?.outOfStock) setOos(new Set(s.outOfStock))
      if (Array.isArray(n)) setNotifies(n)
    } catch {}
    setLoading(false)
  }

  async function toggle(name: string, currentlyOOS: boolean) {
    setBusy(name)
    const inStock = currentlyOOS // if it's currently out of stock and we tap, it goes back in stock
    const res = await fetch('/api/stock', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemName: name, inStock }),
    })
    if (res.ok) {
      setOos(prev => {
        const next = new Set(prev)
        if (inStock) next.delete(name); else next.add(name)
        return next
      })
    } else {
      const d = await res.json().catch(() => ({}))
      alert(d.error || 'Could not update')
    }
    setBusy(null)
  }

  async function markNotified(id: string) {
    await fetch('/api/stock/notify', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, notified: true }),
    })
    setNotifies(prev => prev.map(n => n.id === id ? { ...n, notified: true } : n))
  }

  async function removeNotify(id: string) {
    if (!confirm('Remove this request from the list?')) return
    await fetch('/api/stock/notify', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, delete: true }),
    })
    setNotifies(prev => prev.filter(n => n.id !== id))
  }

  const shownItems = items.filter(i => (!search || i.name.toLowerCase().includes(search.toLowerCase())) && (!onlyOut || oos.has(i.name)))
  const waiting = notifies.filter(n => !n.notified)

  // Group notify requests by item
  const byItem = new Map<string, any[]>()
  for (const n of notifies) {
    if (!byItem.has(n.itemName)) byItem.set(n.itemName, [])
    byItem.get(n.itemName)!.push(n)
  }

  const btn = 'h-8 px-3 rounded-full border-[1.5px] border-[#1C1916] text-[12px] font-bold flex items-center gap-1.5 shrink-0 disabled:opacity-50'

  return (
    <div className="max-w-[900px] mx-auto px-4 lg:px-8 pt-5 lg:pt-8 flex flex-col gap-5">

      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="wr-stk-text text-[30px] lg:text-[36px] lowercase">stock &amp; notify</h1>
          <p className="text-[13px] text-stone-600 mt-2">Mark kit items out of stock, and tell people when they are back.</p>
        </div>
        <button type="button" onClick={load} className="wr-stk-sm h-9 px-4 rounded-full bg-white text-[13px] font-bold flex items-center gap-2">
          <i className={'fa-solid fa-rotate-right text-[12px] ' + (loading ? 'animate-spin' : '')} />Refresh
        </button>
      </div>

      <div className="flex p-1 bg-white rounded-full border-2 border-[#1C1916] self-start">
        <button type="button" onClick={() => setTab('stock')} className={'h-9 px-4 rounded-full text-[13px] font-bold flex items-center gap-2 ' + (tab === 'stock' ? 'bg-[#1C1916] text-[#FFE08A]' : '')}>
          <i className="fa-solid fa-box text-[12px]" />Kit items <span className="opacity-80">({oos.size} out)</span>
        </button>
        <button type="button" onClick={() => setTab('notify')} className={'h-9 px-4 rounded-full text-[13px] font-bold flex items-center gap-2 ' + (tab === 'notify' ? 'bg-[#1C1916] text-[#FFE08A]' : '')}>
          <i className="fa-solid fa-bell text-[12px]" />Waiting <span className="opacity-80">({waiting.length})</span>
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">{[0, 1, 2, 3].map(k => <div key={k} className="h-14 rounded-[14px] bg-white/70 border-2 border-[#1C1916]/10 animate-pulse" />)}</div>
      ) : tab === 'stock' ? (
        <>
          <p className="text-[13px] text-stone-700 leading-relaxed">
            Mark an item <b>out of stock</b> and it shows as unavailable on every kit it is in, with a “Notify me” button for customers. Mark it back <b>in stock</b> when it arrives.
          </p>
          <div className="flex gap-2 flex-wrap items-center">
            <label className="wr-stk-sm flex-1 min-w-[220px] h-10 bg-white rounded-full flex items-center gap-2 px-4">
              <i className="fa-solid fa-magnifying-glass text-[13px] text-stone-500" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items" aria-label="Search items" className="flex-1 min-w-0 bg-transparent outline-none text-[14px]" />
              {search && <button type="button" aria-label="Clear search" onClick={() => setSearch('')}><i className="fa-solid fa-xmark text-[13px]" /></button>}
            </label>
            <button type="button" onClick={() => setOnlyOut(v => !v)}
              className={'h-10 px-4 rounded-full border-[1.5px] border-[#1C1916] text-[13px] font-bold ' + (onlyOut ? 'bg-[#1C1916] text-[#FFE08A]' : 'bg-white')}>
              Only out of stock
            </button>
          </div>

          <div className="wr-stk bg-white rounded-[18px] overflow-hidden">
            {shownItems.map((it, i) => {
              const isOOS = oos.has(it.name)
              return (
                <div key={it.name} className={'flex items-center gap-3 px-3.5 py-2.5 ' + (i > 0 ? 'border-t border-[#1C1916]/10' : '') + (isOOS ? ' bg-[#FFF1EC]' : '')}>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold leading-snug">{it.name}</p>
                    <p className="text-[11px] text-stone-500">Classes {it.classes.join(', ')}</p>
                  </div>
                  <span className={'hidden sm:inline-flex px-2 py-0.5 rounded-md border-[1.5px] border-[#1C1916] text-[10px] font-extrabold uppercase -rotate-2 ' + (isOOS ? 'bg-[#F4B8A8]' : 'bg-[#BFE8C9]')}>
                    {isOOS ? 'Out of stock' : 'In stock'}
                  </span>
                  <button type="button" disabled={busy === it.name} onClick={() => toggle(it.name, isOOS)}
                    className={btn + ' min-w-[112px] justify-center ' + (isOOS ? 'bg-[#BFE8C9]' : 'bg-white text-[#C94A17]')}>
                    {busy === it.name ? '…' : isOOS ? 'Mark in stock' : 'Mark out'}
                  </button>
                </div>
              )
            })}
            {shownItems.length === 0 && <p className="p-8 text-center text-[13px] text-stone-500">{onlyOut ? 'Nothing is out of stock.' : 'No items match “' + search + '”.'}</p>}
          </div>
        </>
      ) : (
        <>
          <p className="text-[13px] text-stone-700 leading-relaxed">People waiting to be told an item is back. WhatsApp them, then tap <b>Mark notified</b>.</p>
          {byItem.size === 0 ? (
            <div className="wr-stk bg-white rounded-[18px] p-10 text-center">
              <i className="fa-solid fa-bell text-[26px] text-[#C94A17]" />
              <p className="text-[14px] font-bold mt-2">No one is waiting right now</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {Array.from(byItem.entries()).map(([itemName, reqs]) => {
                const stillOOS = oos.has(itemName)
                const open = reqs.filter((n: any) => !n.notified).length
                return (
                  <div key={itemName} className="wr-stk bg-white rounded-[18px] overflow-hidden">
                    <div className="px-3.5 py-3 bg-[#FFE08A] border-b-2 border-[#1C1916] flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-bold">{itemName}</span>
                      <span className={'px-2 py-0.5 rounded-md border-[1.5px] border-[#1C1916] text-[10px] font-extrabold uppercase -rotate-2 ' + (stillOOS ? 'bg-[#F4B8A8]' : 'bg-[#BFE8C9]')}>
                        {stillOOS ? 'Still out' : 'Back in stock'}
                      </span>
                      <span className="ml-auto text-[12px] font-bold">{open} waiting</span>
                    </div>
                    {reqs.map((n: any, i: number) => (
                      <div key={n.id} className={'flex items-center gap-2 px-3.5 py-2.5 flex-wrap ' + (i > 0 ? 'border-t border-[#1C1916]/10 ' : '') + (n.notified ? 'opacity-50' : '')}>
                        <div className="flex-1 min-w-[150px]">
                          <p className="text-[13px] font-bold">{n.buyerName || 'Customer'} · {n.phone}</p>
                          <p className="text-[11px] text-stone-500">{new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}{n.notified ? ' · told ✓' : ''}</p>
                        </div>
                        <button type="button" className={btn + ' bg-[#25D366]'}
                          onClick={() => window.open('https://wa.me/91' + String(n.phone).replace(/\D/g, '') + '?text=' + encodeURIComponent('Hi' + (n.buyerName ? ' ' + n.buyerName : '') + ', good news — "' + itemName + '" is back in stock at ' + STORE_NAME + '! You can order it now. 📚'), '_blank')}>
                          <i className="fa-brands fa-whatsapp text-[13px]" />WhatsApp
                        </button>
                        {!n.notified && <button type="button" onClick={() => markNotified(n.id)} className={btn + ' bg-[#FFE08A]'}><i className="fa-solid fa-check text-[11px]" />Mark notified</button>}
                        <button type="button" aria-label="Remove" onClick={() => removeNotify(n.id)} className="w-8 h-8 rounded-full border-[1.5px] border-[#1C1916]/30 flex items-center justify-center shrink-0"><i className="fa-solid fa-xmark text-[12px]" /></button>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
