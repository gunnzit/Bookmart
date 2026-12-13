'use client'
import { Fragment, useEffect, useState } from 'react'

// Admin › Listings: approve, edit, feature and manage every marketplace book.
// Only the owner can open it (checked on the server in app/admin/layout.tsx).

const ADMIN_ID = 'user_3KzRslgyuOOk5UY4fABoZ67plzS'
type Status = 'all' | 'pending' | 'active' | 'rejected'

export default function AdminListingsPage() {
  const [listings, setListings] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [tab, setTab] = useState<'listings' | 'users'>('listings')
  const [statusFilter, setStatusFilter] = useState<Status>('all')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<any>({})
  const [saving, setSaving] = useState(false)
  const [bannedUsers, setBannedUsers] = useState<Set<string>>(new Set())

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    try {
      const res = await fetch('/api/listings?admin=true&t=' + Date.now(), { cache: 'no-store' })
      const data = await res.json()
      if (Array.isArray(data)) {
        setListings(data)
        const userMap = new Map()
        data.forEach((l: any) => {
          if (l.seller && !userMap.has(l.sellerId)) userMap.set(l.sellerId, { ...l.seller, id: l.sellerId, listingCount: 0 })
          if (userMap.has(l.sellerId)) userMap.get(l.sellerId).listingCount++
        })
        setUsers(Array.from(userMap.values()))
        // Saved bans come from the server
        setBannedUsers(new Set(data.filter((l: any) => l.seller?.bannedAt).map((l: any) => l.sellerId)))
      }
    } catch {}
    setLoading(false)
  }

  async function deleteListing(id: string) {
    if (!confirm('Delete this listing?')) return
    await fetch('/api/listings/' + id, { method: 'DELETE' })
    setListings(prev => prev.filter(l => l.id !== id))
  }

  async function saveEdit(id: string) {
    setSaving(true)
    const res = await fetch('/api/listings/' + id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm),
    })
    const updated = await res.json()
    setListings(prev => prev.map(l => l.id === id ? { ...l, ...updated } : l))
    setEditingId(null)
    setSaving(false)
  }

  async function toggleSold(id: string, sold: boolean) {
    await fetch('/api/listings/' + id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sold: !sold }),
    })
    setListings(prev => prev.map(l => l.id === id ? { ...l, sold: !sold } : l))
  }

  async function toggleFeatured(id: string, featured: boolean) {
    const ok = featured
      ? confirm('Stop featuring this book? Any paid feature time left on it ends now.')
      : confirm('Feature this book at the top of Home and Marketplace? It stays featured until you unfeature it.')
    if (!ok) return
    const res = await fetch('/api/listings/' + id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ featured: !featured }),
    })
    const updated = await res.json()
    if (updated && !updated.error) setListings(prev => prev.map(l => l.id === id ? { ...l, featured: !featured } : l))
  }

  async function approveListing(id: string, action: 'approve' | 'reject') {
    await fetch(`/api/listings/${id}/approve?action=${action}`)
    // Reload, so a launch-offer free feature shows straight away
    await fetchData()
  }

  // Saved on the server: a banned person cannot post, chat or request, and their books are hidden
  async function toggleBan(userId: string) {
    const banning = !bannedUsers.has(userId)
    const msg = banning
      ? 'Ban this person? They will not be able to post, chat, make offers or request books, and all their books will be hidden.'
      : 'Unban this person? Their books will show again.'
    if (!confirm(msg)) return
    try {
      const res = await fetch('/api/admin/ban', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, banned: banning }),
      })
      const out = await res.json().catch(() => ({}))
      if (!res.ok || !out.ok) { alert(out.error || 'Could not save. Try again.'); return }
      setBannedUsers(prev => {
        const next = new Set(prev)
        if (banning) next.add(userId)
        else next.delete(userId)
        return next
      })
    } catch {
      alert('Could not save. Check your connection and try again.')
    }
  }

  const q = search.toLowerCase()
  const filteredListings = listings.filter(l => {
    const matchSearch = !q || l.title?.toLowerCase().includes(q) || l.seller?.name?.toLowerCase().includes(q) || l.location?.toLowerCase().includes(q)
    const matchStatus = statusFilter === 'all' || l.status === statusFilter
    return matchSearch && matchStatus
  })
  const filteredUsers = users.filter(u => !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q))

  const stats = {
    total: listings.length,
    pending: listings.filter(l => l.status === 'pending').length,
    active: listings.filter(l => l.status === 'active' && !l.sold).length,
    sold: listings.filter(l => l.sold).length,
    users: users.length,
  }

  function statusTag(l: any) {
    if (l.status === 'pending') return { cls: 'bg-[#FD6830]', label: 'Pending' }
    if (l.status === 'rejected') return { cls: 'bg-[#F4B8A8]', label: 'Rejected' }
    if (l.sold) return { cls: 'bg-[#E5E2DD]', label: 'Sold' }
    return { cls: 'bg-[#BFE8C9]', label: 'Live' }
  }

  const btn = 'h-8 px-3 rounded-full border-[1.5px] border-[#1C1916] text-[12px] font-bold flex items-center gap-1.5 active:translate-y-px transition-transform'

  return (
    <div className="max-w-[1100px] mx-auto px-4 lg:px-8 pt-5 lg:pt-8 flex flex-col gap-5">

      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="wr-stk-text text-[30px] lg:text-[36px] lowercase">listings</h1>
          <p className="text-[13px] text-stone-600 mt-2">Approve, edit, feature and manage every book on the marketplace.</p>
        </div>
        <button type="button" onClick={fetchData} className="wr-stk-sm h-9 px-4 rounded-full bg-white text-[13px] font-bold flex items-center gap-2">
          <i className={'fa-solid fa-rotate-right text-[12px] ' + (loading ? 'animate-spin' : '')} />Refresh
        </button>
      </div>

      {/* Numbers */}
      <div className="grid grid-cols-3 lg:grid-cols-5 gap-2.5 lg:gap-3">
        {[
          { label: 'Total', value: stats.total, bg: 'bg-white' },
          { label: 'Pending', value: stats.pending, bg: stats.pending > 0 ? 'bg-[#FD6830]' : 'bg-white' },
          { label: 'Live', value: stats.active, bg: 'bg-[#FFE08A]' },
          { label: 'Sold', value: stats.sold, bg: 'bg-white' },
          { label: 'Sellers', value: stats.users, bg: 'bg-white' },
        ].map(s => (
          <div key={s.label} className={'wr-stk rounded-[16px] px-3.5 py-3 ' + s.bg}>
            <div className="wr-rubik text-[24px] leading-none">{s.value}</div>
            <div className="text-[12px] font-bold mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Search + Listings/Users switch */}
      <div className="flex flex-col lg:flex-row gap-2.5">
        <label className="wr-stk-sm flex-1 h-10 bg-white rounded-full flex items-center gap-2 px-4">
          <i className="fa-solid fa-magnifying-glass text-[13px] text-stone-500" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search books, sellers or areas" aria-label="Search"
            className="flex-1 min-w-0 bg-transparent outline-none text-[14px]" />
          {search && <button type="button" aria-label="Clear search" onClick={() => setSearch('')}><i className="fa-solid fa-xmark text-[13px]" /></button>}
        </label>
        <div className="flex p-1 bg-white rounded-full border-2 border-[#1C1916] self-start">
          {(['listings', 'users'] as const).map(t => (
            <button key={t} type="button" onClick={() => setTab(t)}
              className={'h-8 px-4 rounded-full text-[13px] font-bold ' + (tab === t ? 'bg-[#1C1916] text-[#FFE08A]' : 'text-[#1C1916]')}>
              {t === 'listings' ? `Books (${filteredListings.length})` : `Sellers (${filteredUsers.length})`}
            </button>
          ))}
        </div>
      </div>

      {tab === 'listings' && (
        <>
          <div className="flex gap-2 flex-wrap">
            {([
              ['all', `All (${stats.total})`],
              ['pending', `Pending (${stats.pending})`],
              ['active', `Live (${stats.active})`],
              ['rejected', 'Rejected'],
            ] as [Status, string][]).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setStatusFilter(k)}
                className={'h-8 px-3.5 rounded-full border-[1.5px] border-[#1C1916] text-[12px] font-bold ' + (statusFilter === k ? 'bg-[#1C1916] text-[#FFE08A]' : 'bg-white')}>
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex flex-col gap-3">{[0, 1, 2].map(k => <div key={k} className="h-24 rounded-[18px] bg-white/70 border-2 border-[#1C1916]/10 animate-pulse" />)}</div>
          ) : filteredListings.length === 0 ? (
            <p className="wr-stk bg-white rounded-[18px] p-8 text-center text-[14px] text-stone-600">No listings found</p>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredListings.map(l => {
                const tag = statusTag(l)
                const editing = editingId === l.id
                return (
                  <Fragment key={l.id}>
                    <div className={'wr-stk bg-white rounded-[18px] p-3 lg:p-3.5 flex flex-col lg:flex-row lg:items-center gap-3 ' + (l.status === 'pending' ? '!shadow-[2px_3px_0_#FD6830]' : '')}>
                      <a href={'/listing/' + l.id} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 min-w-0 lg:flex-1">
                        <div className="w-14 h-[72px] rounded-[10px] bg-[#FFF4D2] border-[1.5px] border-[#1C1916] overflow-hidden shrink-0 flex items-center justify-center text-[22px]">
                          {l.images?.[0] ? <img src={l.images[0]} alt="" className="w-full h-full object-cover" /> : (l.emoji || '📚')}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={'px-2 py-0.5 rounded-md border-[1.5px] border-[#1C1916] text-[10px] font-extrabold uppercase -rotate-2 ' + tag.cls}>{tag.label}</span>
                            {l.featured && <span className="px-2 py-0.5 rounded-md border-[1.5px] border-[#1C1916] bg-[#FFE08A] text-[10px] font-extrabold uppercase -rotate-2"><i className="fa-solid fa-star text-[8px] mr-1" />Featured</span>}
                          </div>
                          <h3 className="text-[14px] font-bold leading-snug truncate mt-1">{l.title}</h3>
                          <p className="text-[12px] text-stone-600 truncate">
                            {l.seller?.name || '—'}{l.seller?.phone ? ' · ' + l.seller.phone : ''}{l.location ? ' · ' + l.location : ''}
                          </p>
                          <p className="text-[11px] text-stone-500 capitalize">{l.category} · {l.images?.length || 0} photos</p>
                        </div>
                      </a>
                      <div className="flex items-baseline gap-1.5 lg:w-[110px] lg:justify-end">
                        <span className="wr-rubik text-[18px]">{Number(l.price) === 0 ? 'Free' : '₹' + l.price}</span>
                        {l.origPrice ? <span className="text-[11px] text-stone-500 line-through">₹{l.origPrice}</span> : null}
                      </div>
                      <div className="flex gap-1.5 flex-wrap lg:justify-end lg:w-[330px]">
                        {l.status === 'pending' && (
                          <>
                            <button type="button" onClick={() => approveListing(l.id, 'approve')} className={btn + ' bg-[#BFE8C9]'}><i className="fa-solid fa-check text-[11px]" />Approve</button>
                            <button type="button" onClick={() => approveListing(l.id, 'reject')} className={btn + ' bg-[#F4B8A8]'}><i className="fa-solid fa-xmark text-[11px]" />Reject</button>
                          </>
                        )}
                        {l.status === 'rejected' && (
                          <button type="button" onClick={() => approveListing(l.id, 'approve')} className={btn + ' bg-[#BFE8C9]'}><i className="fa-solid fa-rotate-left text-[11px]" />Approve</button>
                        )}
                        {l.status === 'active' && (
                          <button type="button" onClick={() => toggleFeatured(l.id, l.featured)} className={btn + ' ' + (l.featured ? 'bg-[#FFE08A]' : 'bg-white')}>
                            <i className={(l.featured ? 'fa-solid' : 'fa-regular') + ' fa-star text-[11px]'} />{l.featured ? 'Unfeature' : 'Feature'}
                          </button>
                        )}
                        {l.status === 'active' && (
                          <button type="button" onClick={() => toggleSold(l.id, l.sold)} className={btn + ' bg-white'}>
                            <i className="fa-solid fa-tag text-[11px]" />{l.sold ? 'Relist' : 'Mark sold'}
                          </button>
                        )}
                        <button type="button" aria-label="Edit"
                          onClick={() => { setEditingId(editing ? null : l.id); setEditForm({ title: l.title, subtitle: l.subtitle || '', price: l.price, origPrice: l.origPrice || '', condition: l.condition, location: l.location }) }}
                          className={btn + ' ' + (editing ? 'bg-[#1C1916] text-[#FFE08A]' : 'bg-white')}><i className="fa-solid fa-pen text-[11px]" />Edit</button>
                        <button type="button" aria-label="Delete" onClick={() => deleteListing(l.id)} className={btn + ' bg-white text-[#C94A17]'}><i className="fa-regular fa-trash-can text-[11px]" /></button>
                      </div>
                    </div>

                    {editing && (
                      <div className="-mt-1 wr-stk-sm bg-[#FFF4D2] rounded-[16px] p-3.5 flex flex-col gap-3">
                        <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5">
                          {[['Title', 'title', 'text'], ['Subtitle', 'subtitle', 'text'], ['Price (₹)', 'price', 'number'], ['MRP (₹)', 'origPrice', 'number'], ['Condition', 'condition', 'text'], ['Area', 'location', 'text']].map(([label, field, type]) => (
                            <label key={field} className="flex flex-col gap-1">
                              <span className="text-[11px] font-bold uppercase tracking-wide text-stone-600">{label}</span>
                              <input type={type} value={editForm[field] ?? ''} onChange={e => setEditForm({ ...editForm, [field]: e.target.value })}
                                className="h-9 px-3 rounded-[10px] bg-white border-[1.5px] border-[#1C1916] text-[13px] outline-none focus:ring-2 focus:ring-[#FD6830]/40" />
                            </label>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => saveEdit(l.id)} disabled={saving} className="wr-stk-sm h-9 px-5 rounded-full bg-[#FD6830] text-[13px] font-bold disabled:opacity-60">{saving ? 'Saving…' : 'Save changes'}</button>
                          <button type="button" onClick={() => setEditingId(null)} className="h-9 px-5 rounded-full bg-white border-[1.5px] border-[#1C1916] text-[13px] font-bold">Cancel</button>
                        </div>
                      </div>
                    )}
                  </Fragment>
                )
              })}
            </div>
          )}
        </>
      )}

      {tab === 'users' && (
        loading ? null : filteredUsers.length === 0 ? (
          <p className="wr-stk bg-white rounded-[18px] p-8 text-center text-[14px] text-stone-600">No sellers found</p>
        ) : (
          <div className="grid lg:grid-cols-2 gap-3">
            {filteredUsers.map(u => {
              const banned = bannedUsers.has(u.id)
              return (
                <div key={u.id} className="wr-stk bg-white rounded-[18px] p-3.5 flex items-center gap-3">
                  <span className={'wr-rubik w-11 h-11 rounded-full border-2 border-[#1C1916] flex items-center justify-center text-[17px] shrink-0 ' + (banned ? 'bg-[#F4B8A8]' : 'bg-[#FFE08A]')}>
                    {u.name?.charAt(0).toUpperCase() || '?'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[14px] font-bold truncate">{u.name || '—'}</span>
                      {u.id === ADMIN_ID && <span className="px-1.5 rounded bg-[#1C1916] text-[#FFE08A] text-[9px] font-extrabold">ADMIN</span>}
                      {banned && <span className="px-1.5 rounded bg-[#ba1a1a] text-white text-[9px] font-extrabold">BANNED</span>}
                    </div>
                    <p className="text-[12px] text-stone-600 truncate">{u.email || '—'}{u.phone ? ' · ' + u.phone : ''}</p>
                    <p className="text-[12px] font-bold">{u.listingCount} {u.listingCount === 1 ? 'book' : 'books'}</p>
                  </div>
                  {u.id !== ADMIN_ID && (
                    <button type="button" onClick={() => toggleBan(u.id)}
                      className={btn + ' shrink-0 ' + (banned ? 'bg-[#BFE8C9]' : 'bg-white text-[#C94A17]')}>
                      {banned ? 'Unban' : 'Ban'}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )
      )}
    </div>
  )
}
