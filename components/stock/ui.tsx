'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'

// Shared pieces for the stock register, in the wrap&read sticker look. The pages sit inside the
// admin frame (components/admin/AdminShell.tsx), which gives them the top bar and the tab bar.
// Built for people who are new to phones: big buttons, clear numbers, one main action per screen.

export const rupees = (n: number | null | undefined) => (n == null ? '—' : '₹' + Math.round(n).toLocaleString('en-IN'))
export const shortDate = (d: string | Date | null | undefined) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

// A bold label (the hi/hiSize props are kept for older calls but no longer shown)
export const Bi: React.FC<{ en: string; hi: string; size?: number; hiSize?: number; className?: string }> = ({ en, size = 16, className = '' }) => (
  <span className={'flex flex-col leading-tight ' + className}>
    <span style={{ fontSize: size }} className="font-bold">{en}</span>
  </span>
)

export const Page: React.FC<{ title: string; hi: string; back?: string; children: ReactNode; footer?: ReactNode }> = ({ title, hi, back, children, footer }) => {
  const router = useRouter()
  return (
    <div className="max-w-xl lg:max-w-2xl mx-auto px-4 lg:px-8 pt-5 lg:pt-8">
      <div className="flex items-center gap-3">
        {back && (
          <button type="button" onClick={() => router.push(back)} aria-label="Back" className="wr-stk-sm w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 active:translate-x-[1.5px] active:translate-y-[2px] active:shadow-none">
            <i className="fa-solid fa-arrow-left text-[14px]" />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="wr-stk-text text-[28px] lg:text-[34px] lowercase leading-[1.05] break-words">{title}</h1>
          {hi && <p className="text-[13px] text-stone-600 mt-1.5">{hi}</p>}
        </div>
      </div>
      <div className={'flex flex-col gap-4 mt-5 ' + (footer ? 'pb-40' : '')}>{children}</div>
      {footer && (
        <div className="fixed bottom-0 inset-x-0 lg:left-[248px] z-30 bg-[#FFF8E7]/95 backdrop-blur-md border-t-2 border-[#1C1916] px-4 pt-3"
          style={{ paddingBottom: 'calc(var(--wr-tabbar, 0px) + max(14px, env(safe-area-inset-bottom)))' }}>
          <div className="max-w-xl lg:max-w-2xl mx-auto">{footer}</div>
        </div>
      )}
    </div>
  )
}

export const Card: React.FC<{ children: ReactNode; className?: string }> = ({ children, className = '' }) => (
  <section className={'wr-stk bg-white rounded-[20px] p-4 lg:p-5 ' + className}>{children}</section>
)

// The big main action button
export const BigButton: React.FC<{ onClick?: () => void; href?: string; disabled?: boolean; children: ReactNode; tone?: 'gold' | 'soft' | 'dark' }> = ({ onClick, href, disabled, children, tone = 'gold' }) => {
  const cls = 'wr-stk w-full min-h-[54px] rounded-full px-6 py-3 flex items-center justify-center gap-3 text-center transition-transform active:translate-x-[1.5px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 ' +
    (tone === 'gold' ? 'bg-[#FD6830] text-[#1C1916]' : tone === 'dark' ? 'bg-[#1C1916] text-[#FFE08A]' : 'bg-[#FFF4D2] text-[#1C1916]')
  if (href) return <Link href={href} className={cls}>{children}</Link>
  return <button type="button" onClick={onClick} disabled={disabled} className={cls}>{children}</button>
}

export const Tag: React.FC<{ tone: 'green' | 'yellow' | 'orange' | 'grey'; children: ReactNode }> = ({ tone, children }) => {
  const c = { green: 'bg-[#BFE8C9]', yellow: 'bg-[#FFE08A]', orange: 'bg-[#F4B8A8]', grey: 'bg-[#E5E2DD]' }[tone]
  return <span className={'inline-block -rotate-2 px-2 py-0.5 rounded-md border-[1.5px] border-[#1C1916] text-[11px] font-extrabold uppercase whitespace-nowrap text-[#1C1916] ' + c}>{children}</span>
}

// Full-screen message while something slow happens (reading a bill, saving)
export const Busy: React.FC<{ en: string; hi: string }> = ({ en }) => (
  <div className="fixed inset-0 z-[400] bg-[#FFE08A] flex flex-col items-center justify-center gap-4 px-8 text-center font-['Plus_Jakarta_Sans',sans-serif] text-[#1C1916]">
    <img src="/brand/ampersand.png" alt="" aria-hidden="true" className="w-20 h-20 object-contain animate-bounce" />
    <p className="wr-stk-text wr-sm text-[24px] lowercase">{en}</p>
    <p className="text-[14px] font-semibold">Please keep this screen open</p>
  </div>
)

export async function api<T = any>(url: string, init?: RequestInit): Promise<{ ok: boolean; data: T & { error?: string } }> {
  try {
    const res = await fetch(url, { cache: 'no-store', ...init })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, data }
  } catch {
    return { ok: false, data: { error: 'offline' } as any }
  }
}

// Plain-language messages for errors from the stock API
export const ERR: Record<string, [string]> = {
  offline: ['No internet. Please try again.'],
  reader_busy: ['The bill reader is busy right now. Wait a minute and tap Try reading again.'],
  read_failed: ['The bill could not be read. Try a clearer photo, or type the items.'],
  reader_not_set: ['The bill reader is not set up yet. Tell the owner.'],
  not_set_up: ['Stock is not set up yet: the database tables are missing. Tell the owner.'],
  no_access: ['You do not have access to stock.'],
  storage_not_set: ['Bill photos are not set up yet. Tell the owner.'],
  save_failed: ['Could not save the photo. Try again.'],
  bad_photo: ['That photo could not be used. Take it again.'],
  too_many_photos: ['Up to 4 photos per bill.'],
  need_supplier: ['Please type the supplier name.'],
  no_lines: ['Add at least one item with a quantity.'],
  already_added: ['This bill is already added to stock.'],
  not_enough: ['Not that many in stock.'],
  bad_amount: ['Enter the amount.'],
}
export const errText = (code?: string) => [(ERR[code || ''] || ['Something went wrong. Try again.'])[0]]
