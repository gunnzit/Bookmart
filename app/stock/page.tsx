'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Page, Tag, Busy, api, errText, rupees, shortDate } from '@/components/stock/ui'

type Summary = {
  me: { name: string; isOwner: boolean }
  units: number; value: number; low: number; owed: number; dueSoon: number
  recent: { id: string; supplierName: string; billNo: string | null; total: number | null; status: string; createdAt: string }[]
}

// Phone photos are large; shrink to 2000px on the long side before sending (keeps the bill readable)
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((res, rej) => canvas.toBlob(b => (b ? res(b) : rej()), 'image/jpeg', 0.85))
  } catch {
    return file
  }
}

// Short money for small tiles: ₹1.86 L instead of ₹1,86,450 (the full amount shows on long-press)
const short = (n: number) => (n >= 100000 ? '₹' + (n / 100000).toFixed(2).replace(/\.?0+$/, '') + ' L' : rupees(n))

const press = 'transition-transform active:translate-x-[1.5px] active:translate-y-[2px] active:shadow-none'

export default function StockHome() {
  const router = useRouter()
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const [s, setS] = useState<Summary | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')

  useEffect(() => {
    api<Summary>('/api/stock/summary').then(r => {
      if (r.ok) setS(r.data)
      else setErr(errText(r.data.error).join(' · '))
    })
  }, [])

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return
    setErr('')
    setBusy(true)
    const form = new FormData()
    for (const f of Array.from(files).slice(0, 4)) form.append('photos', await shrink(f), 'bill.jpg')
    const r = await api<{ id: string }>('/api/stock/bills', { method: 'POST', body: form })
    if (r.ok && r.data.id) { router.push('/stock/bills/' + r.data.id); return }
    setBusy(false)
    setErr(errText(r.data.error)[0])
  }

  return (
    <Page title="shop stock" hi="Bills in, stock counted, suppliers paid.">
      {busy && <Busy en="Reading your bill…" hi="" />}

      {/* Two ways in: the camera, or photos already on the phone (gallery). "capture" forces the camera, so the gallery input has none. */}
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={e => { upload(e.target.files); e.target.value = '' }} />
      <input ref={gallery} type="file" accept="image/*" multiple hidden onChange={e => { upload(e.target.files); e.target.value = '' }} />

      {/* Add bill: the main action */}
      <button type="button" onClick={() => camera.current?.click()} className={'wr-stk relative overflow-hidden w-full rounded-[22px] bg-[#FD6830] text-[#1C1916] p-4 flex items-center gap-4 text-left ' + press}>
        <img src="/brand/ampersand.png" alt="" aria-hidden="true" className="pointer-events-none absolute -right-4 -bottom-6 w-28 opacity-25 rotate-12" />
        <span className="w-14 h-14 rounded-full bg-[#FFE08A] border-2 border-[#1C1916] flex items-center justify-center shrink-0">
          <i className="fa-solid fa-camera text-[22px]" />
        </span>
        <span className="relative flex flex-col">
          <span className="wr-rubik text-[22px] leading-tight">Add bill</span>
          <span className="text-[13px] font-semibold mt-0.5">Take a photo of the supplier bill</span>
        </span>
      </button>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => gallery.current?.click()} className={'wr-stk-sm h-12 rounded-full bg-white flex items-center justify-center gap-2 text-[14px] font-bold ' + press}>
          <i className="fa-solid fa-images text-[14px] text-[#C94A17]" />From gallery
        </button>
        <Link href="/stock/count" className={'wr-stk-sm h-12 rounded-full bg-[#1C1916] text-[#FFE08A] flex items-center justify-center gap-2 text-[14px] font-bold ' + press}>
          <i className="fa-solid fa-boxes-stacked text-[14px]" />Count shelves
        </Link>
      </div>
      {err && <p className="wr-stk-sm text-[14px] font-bold bg-[#F4B8A8] rounded-[14px] px-4 py-3">{err}</p>}
      <p className="text-[12px] text-stone-600 -mt-1 px-1">Long bill? Choose up to 4 photos together from the gallery.</p>

      {/* Numbers */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { l: 'In stock', v: s ? s.units.toLocaleString('en-IN') : '…', href: '/stock/items', bg: 'bg-white' },
          { l: 'Stock value', v: s ? short(s.value) : '…', full: s ? rupees(s.value) : '', href: '/stock/items', bg: 'bg-[#FFE08A]' },
          { l: 'Running low', v: s ? String(s.low) : '…', href: '/stock/items?filter=low', bg: s && s.low > 0 ? 'bg-[#F4B8A8]' : 'bg-white' },
        ].map(t => (
          <Link key={t.l} href={t.href} className={'wr-stk rounded-[16px] px-3 py-3 flex flex-col gap-1.5 ' + t.bg + ' ' + press}>
            <span title={(t as any).full || undefined} className="wr-rubik text-[19px] leading-none whitespace-nowrap">{t.v}</span>
            <span className="text-[12px] font-bold">{t.l}</span>
          </Link>
        ))}
      </div>

      {/* Owed to suppliers */}
      <Link href="/stock/suppliers" className={'wr-stk bg-white rounded-[20px] p-4 flex items-center justify-between gap-4 ' + press}>
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-11 h-11 rounded-[12px] bg-[#FFF4D2] border-[1.5px] border-[#1C1916] flex items-center justify-center shrink-0"><i className="fa-solid fa-book-bookmark text-[16px]" /></span>
          <div className="flex flex-col min-w-0">
            <span className="text-[15px] font-bold">Supplier khata</span>
            <span className={'text-[12px] font-semibold ' + (s && s.dueSoon > 0 ? 'text-[#C94A17]' : 'text-stone-600')}>
              {s && s.dueSoon > 0 ? s.dueSoon + ' bill' + (s.dueSoon > 1 ? 's' : '') + ' due this week' : 'What you owe each supplier'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={'wr-rubik text-[20px] ' + (s && s.owed > 0 ? 'text-[#C94A17]' : '')}>{s ? rupees(s.owed) : '…'}</span>
          <i className="fa-solid fa-chevron-right text-[13px]" />
        </div>
      </Link>

      {/* Search */}
      <form onSubmit={e => { e.preventDefault(); router.push('/stock/items' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : '')) }} className="wr-stk-sm h-12 bg-white rounded-full flex items-center gap-2 pl-4 pr-1.5">
        <i className="fa-solid fa-magnifying-glass text-[14px] text-stone-500" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search books or stationery" aria-label="Search books or stationery" className="flex-1 min-w-0 bg-transparent outline-none text-[15px]" />
        <button type="submit" aria-label="Search" className="w-9 h-9 rounded-full bg-[#1C1916] text-[#FFE08A] flex items-center justify-center shrink-0 active:scale-95">
          <i className="fa-solid fa-arrow-right text-[13px]" />
        </button>
      </form>

      {/* Recent bills */}
      <section className="flex flex-col gap-2.5 mt-1">
        <div className="flex items-end justify-between px-1">
          <h2 className="wr-stk-text wr-sm text-[20px] lowercase">recent bills</h2>
          <Link href="/stock/items" className="text-[13px] font-bold text-[#C94A17]">Stock list →</Link>
        </div>
        {s && s.recent.length === 0 && (
          <div className="wr-stk bg-white rounded-[18px] p-6 text-center">
            <i className="fa-solid fa-receipt text-[24px] text-[#C94A17]" />
            <p className="text-[14px] font-bold mt-2">No bills yet. Tap “Add bill” to start.</p>
          </div>
        )}
        {!s && !err && [0, 1].map(k => <div key={k} className="h-[68px] rounded-[18px] bg-white/70 border-2 border-[#1C1916]/10 animate-pulse" />)}
        {s?.recent.map(b => (
          <Link key={b.id} href={'/stock/bills/' + b.id} className={'wr-stk bg-white rounded-[18px] p-3.5 flex items-center justify-between gap-3 ' + press}>
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-[10px] bg-[#FFF4D2] border-[1.5px] border-[#1C1916] flex items-center justify-center shrink-0"><i className="fa-solid fa-receipt text-[14px]" /></span>
              <div className="min-w-0">
                <p className="text-[15px] font-bold truncate">{b.supplierName || 'Bill'}</p>
                <p className="text-[12px] text-stone-600">{shortDate(b.createdAt)}{b.billNo ? ' · #' + b.billNo : ''}</p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="wr-rubik text-[16px]">{rupees(b.total)}</span>
              {b.status === 'added' ? <Tag tone="green">Added</Tag> : <Tag tone="yellow">Check</Tag>}
            </div>
          </Link>
        ))}
      </section>
    </Page>
  )
}
