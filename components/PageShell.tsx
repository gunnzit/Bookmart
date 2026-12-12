'use client'
import type { ReactNode } from 'react'
import { useRouter } from 'next/navigation'

// Plain wrap&read page: glass top bar with a back button and title, warm off-white page.
// Used by the info pages (contact, terms, refund).
export default function PageShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const router = useRouter()
  return (
    <div className="min-h-screen bg-[#fcf9f4] text-[#1C1916] antialiased font-['Plus_Jakarta_Sans',sans-serif]">
      {/* On desktop the global top bar sticks to the top, so this header sits in the page flow below it */}
      <header className="fixed top-0 inset-x-0 z-50 bg-[#FFE08A] border-b-2 border-[#1C1916] lg:static lg:bg-transparent lg:border-b-0 lg:pt-6" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="w-full max-w-2xl mx-auto h-16 px-4 flex items-center gap-3">
          <button aria-label="Back" onClick={() => (window.history.length > 1 ? router.back() : router.push('/'))}
            className="wr-stk-sm w-9 h-9 rounded-full bg-white flex items-center justify-center active:scale-90 transition-transform shrink-0">
            <span className="material-symbols-outlined text-[22px]">arrow_back</span>
          </button>
          <div className="min-w-0">
            <h1 className="wr-rubik text-[18px] leading-[24px] truncate">{title}</h1>
            {subtitle && <p className="text-[12px] text-[#4f4633] truncate">{subtitle}</p>}
          </div>
        </div>
      </header>
      <main className="w-full max-w-2xl mx-auto px-4 pb-16 lg:pt-4!" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 80px)' }}>
        {children}
      </main>
    </div>
  )
}
