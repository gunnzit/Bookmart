'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Page, Bi, api, rupees } from '@/components/stock/ui'

type S = { id: string; name: string; owed: number }

export default function Suppliers() {
  const [list, setList] = useState<S[] | null>(null)
  useEffect(() => { api<{ suppliers: S[] }>('/api/stock/suppliers').then(r => setList(r.ok ? r.data.suppliers : [])) }, [])
  const total = (list || []).reduce((s, x) => s + Math.max(0, x.owed), 0)

  return (
    <Page title="Supplier khata" hi="" back="/stock">
      <div className="bg-white rounded-[20px] p-5 flex items-center justify-between wr-stk">
        <Bi en="Total to pay" hi="" size={18} />
        <span className={'text-[26px] font-extrabold ' + (total > 0 ? 'text-[#C94A17]' : '')}>{list ? rupees(total) : '…'}</span>
      </div>
      {list?.length === 0 && <p className="text-[15px] text-stone-600 bg-white rounded-[18px] p-5">Suppliers appear here when you add their bill.</p>}
      <div className="flex flex-col gap-3">
        {list?.map(s => (
          <Link key={s.id} href={'/stock/suppliers/' + s.id} className="bg-white rounded-[18px] p-5 flex items-center justify-between gap-3 wr-stk active:scale-[0.99]">
            <span className="text-[16px] font-bold min-w-0 truncate">{s.name}</span>
            <span className="flex items-center gap-2 shrink-0">
              <span className="flex flex-col items-end">
                <span className={'text-[18px] font-extrabold ' + (s.owed > 0 ? 'text-[#C94A17]' : 'text-[#1F7A3D]')}>{s.owed > 0 ? rupees(s.owed) : 'Paid ✓'}</span>
                <span className="text-[13px] font-bold text-stone-600">{s.owed > 0 ? 'to pay' : 'settled'}</span>
              </span>
              <span className="material-symbols-outlined text-[22px] text-[#C94A17]">chevron_right</span>
            </span>
          </Link>
        ))}
      </div>
    </Page>
  )
}
