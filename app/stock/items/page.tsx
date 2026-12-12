'use client'
import { useEffect, useState } from 'react'
import { Page, Bi, BigButton, api, errText, rupees } from '@/components/stock/ui'

type Item = { id: string; name: string; category: string; qty: number; mrp: number | null; costPrice: number | null; lowAt: number }
const FILTERS = [
  { k: 'all', en: 'All', hi: '' }, { k: 'book', en: 'Books', hi: '' },
  { k: 'notebook', en: 'Notebooks', hi: '' }, { k: 'stationery', en: 'Stationery', hi: '' }, { k: 'low', en: 'Running low', hi: '' },
]

export default function StockList() {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [items, setItems] = useState<Item[] | null>(null)
  const [open, setOpen] = useState<Item | null>(null)
  const [count, setCount] = useState('1')
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  // starting search/filter from the address (links from the stock home)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    if (p.get('q')) setQ(p.get('q')!)
    if (p.get('filter')) setFilter(p.get('filter')!)
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      api<{ items: Item[] }>(`/api/stock/items?q=${encodeURIComponent(q)}&filter=${filter}`).then(r => setItems(r.ok ? r.data.items : []))
    }, 250)
    return () => clearTimeout(t)
  }, [q, filter])

  async function takeOut(reason: 'sold' | 'adjust', change: number) {
    if (!open) return
    setSaving(true); setMsg('')
    const r = await api<{ qty: number }>('/api/stock/items/' + open.id, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ change, reason }) })
    setSaving(false)
    if (r.ok) {
      setItems(items?.map(i => (i.id === open.id ? { ...i, qty: r.data.qty } : i)) || null)
      setOpen(null); setCount('1')
    } else setMsg(errText(r.data.error).join(' · '))
  }

  return (
    <Page title="Stock list" hi="" back="/stock">
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" className="h-12 rounded-full bg-white px-5 text-[16px] wr-stk-sm outline-none focus:ring-2 focus:ring-[#FD6830]" />
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {FILTERS.map(f => (
          <button key={f.k} onClick={() => setFilter(f.k)} className={'shrink-0 h-12 px-5 rounded-full flex items-center ' + (filter === f.k ? (f.k === 'low' ? 'bg-[#FD6830] text-[#1C1916] border-[1.5px] border-[#1C1916]' : 'bg-[#1C1916] text-[#FFE08A]') : 'bg-white wr-stk-sm')}>
            <Bi en={f.en} hi={f.hi} size={15} hiSize={12} />
          </button>
        ))}
      </div>

      {items === null && <p className="text-[15px] text-stone-600">Loading…</p>}
      {items?.length === 0 && <p className="text-[15px] text-stone-600 bg-white rounded-[18px] p-5">Nothing here yet. Items appear when a bill is added.</p>}
      <div className="flex flex-col gap-3">
        {items?.map(i => {
          const low = i.qty <= i.lowAt
          return (
            <button key={i.id} onClick={() => { setOpen(i); setMsg('') }} className="bg-white rounded-[18px] p-4 flex items-center gap-3 text-left wr-stk active:scale-[0.99]">
              <div className="flex-1 min-w-0">
                <p className="text-[16px] font-bold leading-snug">{i.name}</p>
                <p className="text-[14px] text-stone-600 mt-0.5">{i.category === 'book' ? 'Book' : i.category === 'notebook' ? 'Notebook' : i.category === 'stationery' ? 'Stationery' : 'Other'}{i.mrp != null ? ' · MRP ' + rupees(i.mrp) : ''}</p>
              </div>
              <div className={'shrink-0 min-w-[64px] rounded-[18px] px-3 py-2 text-center ' + (low ? 'bg-[#FFF1EC] text-[#C94A17]' : 'bg-[#FFF4D2] border-[1.5px] border-[#1C1916]/30')}>
                <p className="text-[22px] font-extrabold leading-none">{i.qty}</p>
                <p className="text-[13px] font-bold mt-1">left</p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Item sheet: take items out of stock */}
      {open && (
        <div className="fixed inset-0 z-[60] bg-[#1C1916]/55 flex items-end justify-center" onClick={() => setOpen(null)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-xl bg-[#FFF8E7] rounded-t-[24px] border-2 border-b-0 border-[#1C1916] p-5 flex flex-col gap-4" style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}>
            <div className="w-12 h-1.5 rounded-full bg-[#1C1916]/25 mx-auto" />
            <div>
              <p className="text-[18px] font-extrabold leading-snug">{open.name}</p>
              <p className="text-[16px] text-stone-600 mt-1"><b className="text-[#1C1916] text-[20px]">{open.qty}</b> in stock{open.mrp != null ? ' · MRP ' + rupees(open.mrp) : ''}</p>
            </div>
            <Bi en="How many sold or used?" hi="" size={18} />
            <div className="flex items-center gap-3">
              <button onClick={() => setCount(String(Math.max(1, (Number(count) || 1) - 1)))} className="w-12 h-12 rounded-[20px] bg-[#FFF4D2] border-[1.5px] border-[#1C1916] text-[26px] font-bold">−</button>
              <input inputMode="numeric" value={count} onChange={e => setCount(e.target.value.replace(/\D/g, ''))} className="flex-1 h-12 rounded-[20px] bg-white border-2 border-[#1C1916] text-center text-[24px] font-extrabold outline-none focus:ring-2 focus:ring-[#FD6830]" />
              <button onClick={() => setCount(String((Number(count) || 0) + 1))} className="w-12 h-12 rounded-[20px] bg-[#FFF4D2] border-[1.5px] border-[#1C1916] text-[26px] font-bold">+</button>
            </div>
            {msg && <p className="text-[14px] font-bold text-[#C94A17]">{msg}</p>}
            <BigButton onClick={() => takeOut('sold', -(Number(count) || 0))} disabled={saving || !(Number(count) > 0)}>
              <Bi en={`Sold / used ${Number(count) || 0}`} hi="" size={20} hiSize={16} className="items-center" />
            </BigButton>
            <button onClick={() => { const v = prompt('Correct count in shop?', String(open.qty)); if (v != null && v.trim() !== '') takeOut('adjust', Math.round(Number(v)) - open.qty) }} className="h-12 rounded-[18px] bg-[#FFF4D2] border-[1.5px] border-[#1C1916] text-[14px] font-bold">Fix the count</button>
          </div>
        </div>
      )}
    </Page>
  )
}
