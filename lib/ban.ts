// Admin ban. A banned person cannot post, chat, make offers, request books or review,
// and their books are hidden from everyone else until the admin unbans them.
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/chat'

// Add to any public listing query so banned sellers' books never show
export const SELLER_NOT_BANNED = { seller: { bannedAt: null } } as const

// Accepts the account id or the sign-in (Clerk) id
export async function isBanned(id: string | null | undefined): Promise<boolean> {
  if (!id) return false
  try {
    const u = await prisma.user.findFirst({
      where: { OR: [{ id }, { clerkId: id }] },
      select: { bannedAt: true },
    })
    return !!u?.bannedAt
  } catch {
    return false
  }
}

export function bannedResponse() {
  return NextResponse.json(
    { error: 'Your account is blocked. Message wrap&read on WhatsApp if you think this is a mistake.' },
    { status: 403 }
  )
}
