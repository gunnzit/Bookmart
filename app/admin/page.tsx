import type { ReactNode } from 'react'
import Link from 'next/link'
import { getDashboardStats } from '@/lib/analytics'
import { stockUser } from '@/lib/stock'

export const dynamic = 'force-dynamic' // always fresh numbers

// Admin Overview: what needs attention first, then the numbers (was the hub + /admin/analytics).

function rupees(n: number) {
  return '₹' + Number(n || 0).toLocaleString('en-IN')
}

export default async function AdminOverview() {
  const [s, me] = await Promise.all([getDashboardStats(), stockUser()])
  const maxTrend = Math.max(1, ...s.trend.map(d => d.kit + d.marketplace))
  const waiting = s.restock.reduce((sum, r) => sum + Number(r.requests || 0), 0)
  const updated = new Date(s.generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

  const attention = [
    { href: '/admin/listings', icon: 'fa-book', label: 'Listings to approve', value: s.marketplace.pendingApproval, bg: 'bg-[#FD6830]' },
    { href: '/admin/orders', icon: 'fa-box', label: 'Kit orders to fulfil', value: s.kpis.pendingFulfillment, bg: 'bg-[#FFE08A]' },
    { href: '/admin/stock', icon: 'fa-bell', label: 'People waiting for restock', value: waiting, bg: 'bg-white' },
    { href: '/requests', icon: 'fa-magnifying-glass', label: 'Open book requests', value: s.kpis.openRequests, bg: 'bg-white' },
  ]

  const kpis = [
    { label: 'Revenue this month', value: rupees(s.kpis.revenueMonth) },
    { label: 'Revenue today', value: rupees(s.kpis.revenueToday) },
    { label: 'Orders this month', value: String(s.kpis.ordersMonth) },
    { label: 'Average order', value: rupees(s.kpis.avgOrderValue) },
    { label: 'Owed (pay later)', value: rupees(s.kpis.outstandingPayLater) },
    { label: 'Cancelled this month', value: String(s.kpis.cancelledMonth) },
    { label: 'New users this month', value: String(s.kpis.newUsersMonth) },
    { label: 'Seller rating', value: s.kpis.avgRating ? s.kpis.avgRating + ' ★ (' + s.kpis.reviewCount + ')' : 'No reviews yet' },
  ]

  return (
    <div className="max-w-[1100px] mx-auto px-4 lg:px-8 pt-5 lg:pt-8 flex flex-col gap-7">

      {/* Greeting */}
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="wr-stk-text text-[30px] lg:text-[38px]">Hi {me?.name || 'there'}!</h1>
          <p className="text-[13px] text-stone-600 mt-2">Updated {updated}. Pull down or reopen to refresh.</p>
        </div>
      </div>

      {/* Needs attention */}
      <section>
        <H>needs attention</H>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          {attention.map(a => (
            <Link key={a.label} href={a.href} className={'wr-stk rounded-[18px] p-3.5 lg:p-4 flex flex-col gap-2 ' + a.bg}>
              <div className="flex items-center justify-between">
                <span className="w-9 h-9 rounded-full bg-white border-[1.5px] border-[#1C1916] flex items-center justify-center"><i className={'fa-solid ' + a.icon + ' text-[14px]'} /></span>
                <i className="fa-solid fa-arrow-right text-[12px]" />
              </div>
              <span className="wr-rubik text-[28px] leading-none">{a.value}</span>
              <span className="text-[12px] lg:text-[13px] font-bold leading-snug">{a.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Numbers */}
      <section>
        <H>this month</H>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          {kpis.map(k => (
            <div key={k.label} className="wr-stk bg-white rounded-[16px] p-3.5">
              <div className="text-[12px] font-semibold text-stone-600">{k.label}</div>
              <div className="wr-rubik text-[20px] mt-1 leading-tight">{k.value}</div>
            </div>
          ))}
        </div>
        <p className="text-[13px] text-stone-700 mt-3">
          This month: <b>{rupees(s.revenueSplit.kit)}</b> from kits · <b>{rupees(s.revenueSplit.marketplace)}</b> from the marketplace
        </p>
      </section>

      {/* Last 30 days */}
      <section>
        <H>last 30 days</H>
        <div className="wr-stk bg-white rounded-[18px] p-4">
          <div className="flex items-end gap-[3px] h-36">
            {s.trend.map(d => {
              const total = d.kit + d.marketplace
              const h = Math.round((total / maxTrend) * 100)
              return (
                <div key={d.date} title={d.date + ': ' + rupees(total)} className="flex-1 rounded-t-[4px] bg-[#FD6830] border-[1.5px] border-b-0 border-[#1C1916]" style={{ height: Math.max(3, h) + '%' }} />
              )
            })}
          </div>
          <div className="flex justify-between text-[11px] font-semibold text-stone-500 mt-2">
            <span>{s.trend[0]?.date || ''}</span><span>Today</span>
          </div>
        </div>
      </section>

      {/* Tables */}
      <div className="grid lg:grid-cols-2 gap-7">
        <section>
          <H>what to pre-assemble</H>
          <Table head={['School', 'Class', 'Orders', 'Revenue']} rows={s.topCombos.map(c => [c.school, String(c.class), String(c.orders), rupees(c.revenue)])} empty="No kit orders yet" />
        </section>
        <section>
          <H>what to restock</H>
          <Table head={['Item', 'People waiting']} rows={s.restock.map(r => [r.itemName, String(r.requests)])} empty="No one is waiting for an item" />
        </section>
        <section className="lg:col-span-2">
          <H>marketplace</H>
          <div className="flex flex-wrap gap-2 mb-3">
            {[['Active', s.marketplace.active], ['Pending approval', s.marketplace.pendingApproval], ['Sold', s.marketplace.sold]].map(([l, v]) => (
              <span key={String(l)} className="px-3 h-8 rounded-full bg-white border-[1.5px] border-[#1C1916] text-[13px] font-semibold flex items-center gap-1.5">{l}: <b>{v}</b></span>
            ))}
          </div>
          <Table head={['Top seller', 'Books sold']} rows={s.marketplace.topSellers.map(t => [t.name, String(t.sold)])} empty="No sales yet" />
        </section>
      </div>
    </div>
  )
}

function H({ children }: { children: ReactNode }) {
  return <h2 className="wr-stk-text wr-sm text-[21px] lowercase mb-3">{children}</h2>
}

function Table({ head, rows, empty }: { head: string[]; rows: string[][]; empty: string }) {
  if (rows.length === 0) return <p className="wr-stk bg-white rounded-[16px] p-4 text-[13px] text-stone-500">{empty}</p>
  return (
    <div className="wr-stk bg-white rounded-[16px] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="bg-[#FFE08A] border-b-2 border-[#1C1916]">
            <tr>{head.map(h => <th key={h} className="px-3.5 py-2.5 text-left font-bold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-[#1C1916]/10">
                {r.map((c, j) => <td key={j} className="px-3.5 py-2.5">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
