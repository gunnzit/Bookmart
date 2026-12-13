import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { prisma } from '@/lib/chat'

export const dynamic = 'force-dynamic'

// Same admin as the listings routes (set ADMIN_CLERK_ID in Vercel to override)
const ADMIN_ID = process.env.ADMIN_CLERK_ID || 'user_3EMHmiU5Qw2vZpxYOFM7viVRYZD'

// POST { userId, banned }: the admin bans or unbans a person. Saved on the server.
export async function POST(request: Request) {
  try {
    let clerkId: string | null = null
    try { clerkId = (await auth()).userId || null } catch { clerkId = null }
    if (!clerkId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
    if (clerkId !== ADMIN_ID) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })

    const body = await request.json().catch(() => ({}))
    const userId = typeof body.userId === 'string' ? body.userId : ''
    if (!userId || typeof body.banned !== 'boolean') return NextResponse.json({ error: 'Missing userId or banned' }, { status: 400 })

    const user = await prisma.user.findFirst({ where: { OR: [{ id: userId }, { clerkId: userId }] }, select: { id: true, clerkId: true } })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    if (user.id === ADMIN_ID || user.clerkId === ADMIN_ID) return NextResponse.json({ error: 'The admin cannot be banned.' }, { status: 400 })

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { bannedAt: body.banned ? new Date() : null },
      select: { id: true, bannedAt: true },
    })
    return NextResponse.json({ ok: true, userId: updated.id, banned: !!updated.bannedAt })
  } catch (error) {
    console.error('Ban error:', error)
    return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 500 })
  }
}
