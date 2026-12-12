'use client'
import { useEffect, useState } from 'react'

// Admin › Kit orders: school-kit orders, moving them along, and cancellation requests.
// Only the owner can open it (checked on the server in app/admin/layout.tsx).

const statusFlow = ['confirmed', 'assembling', 'ready', 'delivered']
const statusConfig: Record<string, { label: string; bg: string; icon: string }> = {
  confirmed: { label: 'Confirmed', bg: 'bg-white', icon: 'fa-circle-check' },
  assembling: { label: 'Assembling', bg: 'bg-[#FFE08A]', icon: 'fa-box-open' },
  ready: { label: 'Ready', bg: 'bg-[#FD6830]', icon: 'fa-bag-shopping' },
  delivered: { label: 'Delivered', bg: 'bg-[#BFE8C9]', icon: 'fa-house-circle-check' },
  cancellation_requested: { label: 'Cancel requested', bg: 'bg-[#F4B8A8]', icon: 'fa-hourglass-half' },
  cancelled: { label: 'Cancelled', bg: 'bg-[#E5E2DD]', icon: 'fa-ban' },
}
const money = (n: any) => '₹' + Number(n || 0).toLocaleString('en-IN')

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => { fetchOrders() }, [])

  async function fetchOrders() {
    setLoading(true)
    try {
      // Server identifies the admin from the Clerk session — no query params needed.
      const res = await fetch('/api/kit-orders', { cache: 'no-store' })
      const data = await res.json()
      if (Array.isArray(data)) setOrders(data)
    } catch {}
    setLoading(false)
  }

  async function updateStatus(id: string, status: string) {
    setUpdating(id)
    await fetch('/api/kit-orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o))
    setUpdating(null)
  }

  // Approve or decline a customer's cancellation request.
  async function handleCancelDecision(id: string, decision: 'approve-cancel' | 'decline-cancel') {
    const order = orders.find(o => o.id === id)
    if (decision === 'approve-cancel') {
      if (!confirm('Approve cancellation?\n\nIMPORTANT: refund ₹' + (order?.paidNow ?? '') + ' to this customer in your Razorpay dashboard FIRST, then approve. This marks the order Cancelled.')) return
    } else {
      if (!confirm('Decline this cancellation request? The order goes back to Confirmed.')) return
    }
    setUpdating(id)
    const res = await fetch('/api/kit-orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: decision }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      const newStatus = decision === 'approve-cancel' ? 'cancelled' : 'confirmed'
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status: newStatus } : o))
    } else {
      alert(data.error || 'Failed to update')
    }
    setUpdating(null)
  }

  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter)
  const stats = {
    total: orders.length,
    confirmed: orders.filter(o => o.status === 'confirmed').length,
    assembling: orders.filter(o => o.status === 'assembling').length,
    ready: orders.filter(o => o.status === 'ready').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    cancelReqs: orders.filter(o => o.status === 'cancellation_requested').length,
    // Revenue excludes cancelled orders (they're refunded)
    revenue: orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + (o.paidNow || 0), 0),
    pending: orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + (o.payLater || 0), 0),
  }

  const btn = 'h-9 px-3.5 rounded-full border-[1.5px] border-[#1C1916] text-[12px] font-bold flex items-center gap-1.5 disabled:opacity-50'

  return (
    <div className="max-w-[1100px] mx-auto px-4 lg:px-8 pt-5 lg:pt-8 flex flex-col gap-5">

      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="wr-stk-text text-[30px] lg:text-[36px] lowercase">kit orders</h1>
          <p className="text-[13px] text-stone-600 mt-2">School-kit orders: move them along and handle cancellations.</p>
        </div>
        <button type="button" onClick={fetchOrders} className="wr-stk-sm h-9 px-4 rounded-full bg-white text-[13px] font-bold flex items-center gap-2">
          <i className={'fa-solid fa-rotate-right text-[12px] ' + (loading ? 'animate-spin' : '')} />Refresh
        </button>
      </div>

      {stats.cancelReqs > 0 && (
        <button type="button" onClick={() => setFilter('cancellation_requested')} className="wr-stk text-left bg-[#F4B8A8] rounded-[18px] px-4 py-3 flex items-center gap-3">
          <span className="w-9 h-9 rounded-full bg-white border-[1.5px] border-[#1C1916] flex items-center justify-center shrink-0"><i className="fa-solid fa-hourglass-half text-[14px]" /></span>
          <span className="text-[14px] font-bold">{stats.cancelReqs} cancellation request{stats.cancelReqs !== 1 ? 's' : ''} waiting for you. Tap to see {stats.cancelReqs !== 1 ? 'them' : 'it'}.</span>
        </button>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 lg:gap-3">
        {[
          { label: 'Total orders', value: stats.total, bg: 'bg-white' },
          { label: 'Confirmed', value: stats.confirmed, bg: 'bg-white' },
          { label: 'Assembling', value: stats.assembling, bg: 'bg-[#FFE08A]' },
          { label: 'Ready', value: stats.ready, bg: 'bg-[#FD6830]' },
          { label: 'Delivered', value: stats.delivered, bg: 'bg-[#BFE8C9]' },
          { label: 'Cancel requests', value: stats.cancelReqs, bg: stats.cancelReqs > 0 ? 'bg-[#F4B8A8]' : 'bg-white' },
          { label: 'Paid so far', value: money(stats.revenue), bg: 'bg-white' },
          { label: 'Still to collect', value: money(stats.pending), bg: 'bg-white' },
        ].map(s => (
          <div key={s.label} className={'wr-stk rounded-[16px] px-3.5 py-3 ' + s.bg}>
            <div className="wr-rubik text-[22px] leading-none">{s.value}</div>
            <div className="text-[12px] font-bold mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 flex-wrap">
        {['all', 'confirmed', 'assembling', 'ready', 'delivered', 'cancellation_requested', 'cancelled'].map(f => (
          <button key={f} type="button" onClick={() => setFilter(f)}
            className={'h-8 px-3.5 rounded-full border-[1.5px] border-[#1C1916] text-[12px] font-bold flex items-center gap-1.5 ' + (filter === f ? 'bg-[#1C1916] text-[#FFE08A]' : 'bg-white')}>
            {f !== 'all' && <i className={'fa-solid ' + statusConfig[f].icon + ' text-[11px]'} />}
            {f === 'all' ? 'All' : statusConfig[f].label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">{[0, 1, 2].map(k => <div key={k} className="h-24 rounded-[18px] bg-white/70 border-2 border-[#1C1916]/10 animate-pulse" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="wr-stk bg-white rounded-[18px] p-10 text-center">
          <i className="fa-solid fa-box-open text-[28px] text-[#C94A17]" />
          <p className="text-[15px] font-bold mt-2">No orders here yet</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map(order => {
            const sc = statusConfig[order.status] || statusConfig.confirmed
            const isExpanded = expandedId === order.id
            const items = Array.isArray(order.items) ? order.items : []
            const isCancelReq = order.status === 'cancellation_requested'
            const isCancelled = order.status === 'cancelled'
            return (
              <div key={order.id} className={'wr-stk bg-white rounded-[18px] overflow-hidden ' + (isCancelReq ? '!shadow-[2px_3px_0_#C94A17]' : '')}>
                <button type="button" onClick={() => setExpandedId(isExpanded ? null : order.id)} className="w-full text-left p-3.5 lg:p-4 flex items-center gap-3 flex-wrap">
                  <span className={'w-11 h-11 rounded-[12px] border-[1.5px] border-[#1C1916] flex items-center justify-center shrink-0 ' + sc.bg}><i className={'fa-solid ' + sc.icon + ' text-[16px]'} /></span>
                  <div className="flex-1 min-w-[180px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="wr-rubik text-[16px]">Class {order.class} kit</span>
                      <span className={'px-2 py-0.5 rounded-md border-[1.5px] border-[#1C1916] text-[10px] font-extrabold uppercase -rotate-2 ' + sc.bg}>{sc.label}</span>
                      {order.payLater > 0 && !isCancelled && <span className="px-2 py-0.5 rounded-md border-[1.5px] border-[#1C1916] bg-[#FFF4D2] text-[10px] font-extrabold">{money(order.payLater)} to collect</span>}
                    </div>
                    <p className="text-[13px] text-stone-700 mt-0.5">{order.buyerName} · {order.buyerPhone}</p>
                    <p className="text-[12px] text-stone-500">
                      <i className={'fa-solid ' + (order.deliveryMode === 'delivery' ? 'fa-truck' : 'fa-store') + ' text-[10px] mr-1'} />
                      {order.deliveryMode === 'delivery' ? 'Delivery: ' + order.address : 'Pickup'} · {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="wr-rubik text-[19px]">{money(order.paidNow)}</div>
                    <div className="text-[11px] text-stone-500">paid · total {money(order.totalAmount)}</div>
                    <div className="text-[11px] text-stone-500">{order.paymentMode === 'full' ? 'Paid in full' : '30% upfront'}</div>
                  </div>
                  <i className={'fa-solid fa-chevron-down text-[13px] shrink-0 transition-transform ' + (isExpanded ? 'rotate-180' : '')} />
                </button>

                {isExpanded && (
                  <div className="border-t-2 border-dashed border-[#1C1916]/20 bg-[#FFF8E7] p-3.5 lg:p-4 flex flex-col gap-4">
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wide text-stone-600 mb-2">Items ({items.length})</p>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((item: string, i: number) => <span key={i} className="px-2.5 py-1 rounded-[8px] bg-white border-[1.5px] border-[#1C1916]/30 text-[12px]">{item}</span>)}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
                      {[
                        { l: 'Kit subtotal', v: money(order.kitSubtotal) },
                        { l: 'Delivery fee', v: order.deliveryFee > 0 ? money(order.deliveryFee) : 'Free' },
                        { l: 'Paid now', v: money(order.paidNow) },
                        { l: 'Due at ' + order.deliveryMode, v: order.payLater > 0 ? money(order.payLater) : '—' },
                        { l: 'Payment ID', v: (order.paymentId || '').slice(-10) + '…' },
                      ].map(r => (
                        <div key={r.l} className="bg-white rounded-[12px] border-[1.5px] border-[#1C1916]/30 px-3 py-2">
                          <div className="text-[10px] font-extrabold uppercase text-stone-500">{r.l}</div>
                          <div className="text-[13px] font-bold">{r.v}</div>
                        </div>
                      ))}
                    </div>

                    {isCancelReq && (
                      <div className="wr-stk-sm bg-[#F4B8A8] rounded-[14px] p-3.5">
                        <p className="text-[13px] font-bold"><i className="fa-solid fa-hourglass-half mr-1.5" />Customer asked to cancel</p>
                        <p className="text-[12px] mt-1 leading-relaxed">Refund <b>{money(order.paidNow)}</b> to this customer in your Razorpay dashboard first, then approve. Payment ID: {(order.paymentId || '').slice(-12)}</p>
                        <div className="flex gap-2 flex-wrap mt-3">
                          <button type="button" disabled={updating === order.id} onClick={() => handleCancelDecision(order.id, 'approve-cancel')} className={btn + ' bg-white text-[#C94A17]'}>
                            {updating === order.id ? '…' : <><i className="fa-solid fa-check text-[11px]" />Approve and mark cancelled</>}
                          </button>
                          <button type="button" disabled={updating === order.id} onClick={() => handleCancelDecision(order.id, 'decline-cancel')} className={btn + ' bg-white'}>
                            {updating === order.id ? '…' : <><i className="fa-solid fa-rotate-left text-[11px]" />Decline (back to confirmed)</>}
                          </button>
                        </div>
                      </div>
                    )}

                    {!isCancelled && !isCancelReq && (
                      <div className="flex gap-2 items-center flex-wrap">
                        <span className="text-[12px] font-bold text-stone-600">Move to:</span>
                        {statusFlow.filter(s => s !== order.status).map(s => {
                          const sc2 = statusConfig[s]
                          return (
                            <button key={s} type="button" disabled={updating === order.id} onClick={() => updateStatus(order.id, s)} className={btn + ' ' + sc2.bg}>
                              {updating === order.id ? '…' : <><i className={'fa-solid ' + sc2.icon + ' text-[11px]'} />{sc2.label}</>}
                            </button>
                          )
                        })}
                        <button type="button"
                          onClick={() => window.open('https://wa.me/91' + String(order.buyerPhone || '').replace(/\D/g, '') + '?text=' + encodeURIComponent('Hi ' + order.buyerName + ', your Class ' + order.class + ' kit is ' + statusConfig[order.status]?.label?.toLowerCase() + '. — wrap&read 📚'), '_blank')}
                          className={'wr-stk-sm lg:ml-auto ' + btn + ' bg-[#25D366]'}>
                          <i className="fa-brands fa-whatsapp text-[14px]" />WhatsApp buyer
                        </button>
                      </div>
                    )}

                    {isCancelled && (
                      <p className="text-[12px] font-bold text-stone-600"><i className="fa-solid fa-ban mr-1.5" />Order cancelled. Make sure the {money(order.paidNow)} refund went through in Razorpay.</p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
