import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { stockUser } from '@/lib/stock'
import { auth } from '@clerk/nextjs/server'
import AdminShell from '@/components/admin/AdminShell'

export const metadata: Metadata = { title: 'Shop stock', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

// Only the owner and the people in STOCK_EMAILS can open any /stock page.
// The pages sit inside the admin frame: the owner gets every admin tab, shop staff get only "Shop stock".
export default async function StockLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in?redirect_url=%2Fstock')
  const me = await stockUser()
  if (!me) {
    return (
      <div className="min-h-screen bg-[#FFE08A] flex flex-col items-center justify-center gap-4 px-8 text-center font-['Plus_Jakarta_Sans',sans-serif] text-[#1C1916]">
        <span className="wr-stk w-16 h-16 rounded-full bg-white flex items-center justify-center"><i className="fa-solid fa-lock text-[24px]" /></span>
        <h1 className="wr-stk-text text-[28px] lowercase">shop team only</h1>
        <p className="text-[14px] font-semibold">This page is for the wrap&amp;read shop team.</p>
      </div>
    )
  }
  return <AdminShell isOwner={me.isOwner} name={me.name}>{children}</AdminShell>
}
