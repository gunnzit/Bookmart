import { NextResponse } from 'next/server'
import { prisma, getMe, firstName } from '@/lib/chat'

export const dynamic = 'force-dynamic'

const DAYS = 30

type Note = {
  id: string
  kind: 'message' | 'offer' | 'approved' | 'rejected'
  title: string
  text: string
  href: string
  at: string
  unread: boolean
}

function offerAmount(body: string | null | undefined): number | null {
  const m = /^I offer ₹(\d+)/.exec(body || '')
  return m ? Number(m[1]) : null
}

// GET: the signed-in person's alerts, built from chats and listing decisions already stored.
// New messages and offers stay "unread" until the chat is opened; approvals until the bell is opened.
export async function GET() {
  try {
    const me = await getMe()
    if (!me) return NextResponse.json({ notes: [], unseen: 0 })

    const since = new Date(Date.now() - DAYS * 86400000)
    const [user, convs, decided] = await Promise.all([
      prisma.user.findUnique({ where: { id: me.id }, select: { notifSeenAt: true } }),
      prisma.conversation.findMany({
        where: {
          OR: [{ buyerId: me.id }, { sellerId: me.id }],
          lastMessageAt: { gte: since },
          lastSenderId: { not: me.id },
          NOT: { lastSenderId: null },
        },
        orderBy: { lastMessageAt: 'desc' },
        take: 20,
        include: {
          listing: { select: { title: true } },
          buyer: { select: { name: true } },
          seller: { select: { name: true } },
        },
      }),
      prisma.listing.findMany({
        where: { sellerId: me.id, decidedAt: { gte: since }, status: { in: ['active', 'rejected'] } },
        orderBy: { decidedAt: 'desc' },
        take: 10,
        select: { id: true, title: true, status: true, decidedAt: true, featured: true, featuredUntil: true },
      }),
    ])

    const seenAt = user?.notifSeenAt ? user.notifSeenAt.getTime() : 0
    const notes: Note[] = []

    for (const c of convs) {
      const iAmBuyer = c.buyerId === me.id
      const myReadAt = iAmBuyer ? c.buyerReadAt : c.sellerReadAt
      const unread = !myReadAt || myReadAt < c.lastMessageAt
      const other = firstName(iAmBuyer ? c.seller?.name : c.buyer?.name) || 'Someone'
      const amt = offerAmount(c.lastMessageText)
      notes.push({
        id: 'c_' + c.id,
        kind: amt && !iAmBuyer ? 'offer' : 'message',
        title: amt && !iAmBuyer ? `${other} offered ₹${amt.toLocaleString('en-IN')}` : `New message from ${other}`,
        text: c.listing?.title || '',
        href: '/messages/' + c.id,
        at: c.lastMessageAt.toISOString(),
        unread,
      })
    }

    for (const l of decided) {
      if (!l.decidedAt) continue
      const ok = l.status === 'active'
      const freeFeature = ok && l.featured && !!l.featuredUntil && l.featuredUntil.getTime() > Date.now()
      notes.push({
        id: 'l_' + l.id,
        kind: ok ? 'approved' : 'rejected',
        title: ok ? 'Your book is live' : 'Your book was not approved',
        text: ok ? l.title + (freeFeature ? ' · featured at the top' : '') : l.title + ' · tap to see why or edit it',
        href: ok ? '/listing/' + l.id : '/profile',
        at: l.decidedAt.toISOString(),
        unread: l.decidedAt.getTime() > seenAt,
      })
    }

    notes.sort((a, b) => (a.at < b.at ? 1 : -1))
    const unseen = notes.filter(n => n.unread).length
    return NextResponse.json({ notes: notes.slice(0, 25), unseen })
  } catch (error) {
    console.error('Notifications error:', error)
    return NextResponse.json({ notes: [], unseen: 0 })
  }
}

// POST: the bell was opened, so approvals so far count as seen (messages stay unread until the chat is opened)
export async function POST() {
  try {
    const me = await getMe()
    if (!me) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
    await prisma.user.update({ where: { id: me.id }, data: { notifSeenAt: new Date() } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
