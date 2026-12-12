import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'
import { stockUser } from '@/lib/stock'
import AdminShell from '@/components/admin/AdminShell'

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

// Every /admin page: checked on the server, so only the owner can open any of them
// (the pages used to hide themselves in the browser only).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in?redirect_url=%2Fadmin')
  const me = await stockUser()
  if (!me?.isOwner) redirect('/')
  return <AdminShell isOwner name={me.name}>{children}</AdminShell>
}
