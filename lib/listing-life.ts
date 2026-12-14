import crypto from 'crypto'
import { prisma } from '@/lib/chat'

// How long a book stays live before the seller has to renew it, and when the nudge emails go out.
export const LIFE_DAYS = 30
export const NUDGE_DAYS = [7, 21] // "no messages yet, lower your price?" on these days
export const WARN_DAYS_BEFORE = 3 // "your listing expires in 3 days"

const APP_BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://wrapandread.in'
const DAY = 86400 * 1000

// Fields that start a fresh 30-day window (on approval and on renew)
export function freshWindow(now = new Date()) {
  return { liveFrom: now, nudgeCount: 0, expiryWarnedAt: null }
}

export function expiresAt(liveFrom: Date) {
  return new Date(liveFrom.getTime() + LIFE_DAYS * DAY)
}

// Signed links in emails, so renew and unsubscribe work in one tap without signing in.
// Uses EMAIL_LINK_SECRET, or CRON_SECRET when that is not set.
function secret() {
  return process.env.EMAIL_LINK_SECRET || process.env.CRON_SECRET || ''
}

export function signLink(kind: string, id: string) {
  const s = secret()
  if (!s) return ''
  return crypto.createHmac('sha256', s).update(kind + ':' + id).digest('base64url').slice(0, 32)
}

export function checkLink(kind: string, id: string, token: string | null) {
  const good = signLink(kind, id)
  if (!good || !token || token.length !== good.length) return false
  return crypto.timingSafeEqual(Buffer.from(good), Buffer.from(token))
}

export const renewLink = (listingId: string) => `${APP_BASE}/api/listings/${listingId}/renew?t=${signLink('renew', listingId)}`
export const unsubscribeLink = (userId: string) => `${APP_BASE}/api/email/unsubscribe?u=${userId}&t=${signLink('unsub', userId)}`

// Puts an expired (or soon-expiring) book back live for another 30 days.
// Returns false when the book is sold, deleted, not approved, or the seller is banned.
export async function renewListing(listingId: string) {
  const l = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { status: true, sold: true, seller: { select: { bannedAt: true } } },
  })
  if (!l || l.sold || l.seller?.bannedAt) return false
  if (l.status !== 'active' && l.status !== 'expired') return false
  await prisma.listing.update({ where: { id: listingId }, data: { status: 'active', ...freshWindow() } })
  return true
}
