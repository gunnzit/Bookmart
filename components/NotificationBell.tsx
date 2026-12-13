'use client'

// The bell: new messages, offers on your books, and your books approved or rejected.
// A red dot shows when something is new. Opening it marks approvals as seen.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'

type Note = {
  id: string
  kind: 'message' | 'offer' | 'approved' | 'rejected'
  title: string
  text: string
  href: string
  at: string
  unread: boolean
}

const ICON: Record<Note['kind'], { icon: string; bg: string }> = {
  message: { icon: 'fa-comment-dots', bg: 'bg-[#FFE08A]' },
  offer: { icon: 'fa-indian-rupee-sign', bg: 'bg-[#FD6830]' },
  approved: { icon: 'fa-circle-check', bg: 'bg-[#BFE8C9]' },
  rejected: { icon: 'fa-circle-xmark', bg: 'bg-[#F4B8A8]' },
}

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return Math.floor(s / 60) + 'm ago'
  if (s < 86400) return Math.floor(s / 3600) + 'h ago'
  return Math.floor(s / 86400) + 'd ago'
}

export default function NotificationBell({ className, iconSize = 14 }: { className: string; iconSize?: number }) {
  const router = useRouter()
  const { isSignedIn } = useUser()
  const [open, setOpen] = useState(false)
  const [notes, setNotes] = useState<Note[]>([])
  const [unseen, setUnseen] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  async function load() {
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' })
      const d = await res.json()
      setNotes(Array.isArray(d.notes) ? d.notes : [])
      setUnseen(Number(d.unseen) || 0)
    } catch {}
    setLoaded(true)
  }

  useEffect(() => {
    if (!isSignedIn) { setNotes([]); setUnseen(0); return }
    load()
    const t = setInterval(load, 60000)
    return () => clearInterval(t)
  }, [isSignedIn])

  function toggle() {
    if (!isSignedIn) {
      router.push('/sign-in?redirect_url=' + encodeURIComponent(window.location.pathname + window.location.search))
      return
    }
    const next = !open
    setOpen(next)
    if (next) {
      load()
      fetch('/api/notifications', { method: 'POST' }).catch(() => {})
    } else {
      // Approvals were seen; messages stay until their chat is opened
      setUnseen(notes.filter(n => n.unread && (n.kind === 'message' || n.kind === 'offer')).length)
    }
  }

  function go(n: Note) {
    setOpen(false)
    router.push(n.href)
  }

  return (
    <>
      <button type="button" onClick={toggle} aria-label={unseen > 0 ? 'Alerts, ' + unseen + ' new' : 'Alerts'} aria-expanded={open} className={className}>
        <i className="fa-regular fa-bell" style={{ fontSize: iconSize }} />
        {unseen > 0 && (
          <span className="absolute -top-1 -right-1 bg-[#C94A17] text-white text-[10px] font-extrabold px-1 rounded-full border-2 border-[#FFE08A] leading-tight">{unseen > 9 ? '9+' : unseen}</span>
        )}
      </button>

      {open && mounted && createPortal(
        <div className="fixed inset-0 z-[1000] bg-[#1C1916]/40 flex items-end md:items-start md:justify-end md:pt-20 md:pr-8" onClick={toggle}>
          <div onClick={e => e.stopPropagation()}
            className="w-full md:w-[380px] max-h-[75vh] overflow-y-auto bg-[#FAF8F3] border-2 border-[#1C1916] rounded-t-[24px] md:rounded-[22px] shadow-[4px_5px_0_#1C1916] p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[18px] font-extrabold">Alerts</h3>
              <button type="button" aria-label="Close alerts" onClick={toggle}
                className="w-10 h-10 rounded-full bg-white border-2 border-[#1C1916] flex items-center justify-center">
                <i className="fa-solid fa-xmark text-[14px]" />
              </button>
            </div>

            {loaded && notes.length === 0 ? (
              <div className="text-center py-10 px-4">
                <i className="fa-regular fa-bell text-[28px] text-[#817661]" />
                <p className="text-[14px] font-semibold mt-3">No alerts yet</p>
                <p className="text-[13px] text-[#4f4633] mt-1">New messages, offers on your books and approvals show up here.</p>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {notes.map(n => (
                  <li key={n.id}>
                    <button type="button" onClick={() => go(n)}
                      className={'w-full text-left flex items-start gap-3 p-3 rounded-[16px] border-2 border-[#1C1916] active:scale-[0.99] transition-transform ' + (n.unread ? 'bg-white shadow-[2px_3px_0_#1C1916]' : 'bg-white/60')}>
                      <span className={'w-10 h-10 rounded-full border-2 border-[#1C1916] flex items-center justify-center shrink-0 ' + ICON[n.kind].bg}>
                        <i className={'fa-solid ' + ICON[n.kind].icon + ' text-[14px]'} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="text-[14px] font-bold truncate">{n.title}</span>
                          {n.unread && <span className="w-2 h-2 rounded-full bg-[#C94A17] shrink-0" aria-label="new" />}
                        </span>
                        {n.text && <span className="block text-[12.5px] text-[#4f4633] truncate">{n.text}</span>}
                        <span className="block text-[11px] text-[#817661] mt-0.5">{ago(n.at)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
