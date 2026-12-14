import { PrismaClient } from '@prisma/client'
import { NextResponse, after } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { notifyAdminNewListing } from '@/lib/listing-alerts'
import { PHONE_OTP_REQUIRED } from '@/lib/features'
import { getMe } from '@/lib/chat'
import { withFeaturedNow, isFeaturedNow, featuredDaysLeft } from '@/lib/featured'
import { isBanned, bannedResponse, SELLER_NOT_BANNED } from '@/lib/ban'

export const dynamic = 'force-dynamic'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }
const prisma = globalForPrisma.prisma ?? new PrismaClient()
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// Same admin as the admin pages (set ADMIN_CLERK_ID in Vercel to override)
const ADMIN_ID = process.env.ADMIN_CLERK_ID || 'user_3EMHmiU5Qw2vZpxYOFM7viVRYZD'

const CATEGORIES = ['textbook', 'novel', 'notebook', 'art', 'stationery', 'competitive']
const CONDITIONS = ['New', 'Good', 'Fair']

async function getUserId(): Promise<string | null> {
  try {
    const { userId } = await auth()
    return userId || null
  } catch {
    return null
  }
}

async function moderateListing(title: string, subtitle: string, category: string): Promise<{ approved: boolean; reason: string }> {
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 100,
        messages: [
          {
            role: 'user',
            content: `You are a content moderator for wrap&read, a student marketplace in Chandigarh, India for buying and selling books, notebooks, stationery and art supplies.

Review this listing and respond with ONLY a JSON object like: {"approved": true} or {"approved": false, "reason": "short explanation"}

Approve if: it's a book, notebook, stationery item, art supply, or educational material with a reasonable title.
Reject if: offensive/abusive language, spam, completely unrelated items (food, electronics, clothing, etc.), gibberish, or fake/misleading content.

Listing:
Title: ${title}
Subtitle: ${subtitle || 'none'}
Category: ${category}

Respond with JSON only, nothing else.`,
          },
        ],
      }),
    })

    const data = await response.json()
    const text = (data.content?.[0]?.text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
    const parsed = JSON.parse(text)
    return { approved: parsed.approved === true, reason: parsed.reason || '' }
  } catch (err) {
    console.error('Moderation error:', err)
    // If moderation fails, allow the listing (fail open)
    return { approved: true, reason: '' }
  }
}

export async function GET() {
  try {
    const userId = await getUserId()
    // Makes sure an old account is linked to this sign-in before looking for "my books"
    if (userId) await getMe().catch(() => null)
    const isAdmin = !!userId && userId === ADMIN_ID

    // Admin: everything. Everyone else: live listings, plus their own.
    const where = isAdmin
      ? undefined
      : userId
        ? { OR: [{ status: 'active', ...SELLER_NOT_BANNED }, { sellerId: userId }] }
        : { status: 'active', ...SELLER_NOT_BANNED }

    const rows = await prisma.listing.findMany({
      where,
      include: { seller: true },
      orderBy: { createdAt: 'desc' },
    })

    // How much attention each of the signed-in seller's own books got (never shown for other people's books)
    const chatCount = new Map<string, number>()
    const saveCount = new Map<string, number>()
    if (!isAdmin && userId) {
      const mine = rows.filter(l => l.sellerId === userId).map(l => l.id)
      if (mine.length > 0) {
        const [chats, saves] = await Promise.all([
          prisma.conversation.groupBy({ by: ['listingId'], where: { listingId: { in: mine } }, _count: { _all: true } }),
          prisma.wishlist.groupBy({ by: ['listingId'], where: { listingId: { in: mine } }, _count: { _all: true } }),
        ])
        chats.forEach(c => chatCount.set(c.listingId, c._count._all))
        saves.forEach(c => saveCount.set(c.listingId, c._count._all))
      }
    }

    // Phone numbers and emails are never sent to other people.
    const out = isAdmin
      ? rows
      : rows.map(l => l.sellerId === userId
          ? {
              ...l,
              seller: { id: l.seller.id, name: l.seller.name, phone: l.seller.phone },
              stats: { chats: chatCount.get(l.id) || 0, saves: saveCount.get(l.id) || 0 },
              featuredDaysLeft: isFeaturedNow(l) ? featuredDaysLeft(l) : null,
            }
          : {
              ...l,
              seller: { id: l.seller.id, name: l.seller.name },
            })

    // Paid features that have run out are sent as not featured
    return NextResponse.json(out.map(withFeaturedNow))
  } catch (error) {
    console.error('GET error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId()
    if (!userId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
    await getMe().catch(() => null)
    if (await isBanned(userId)) return bannedResponse()

    // Selling needs a WhatsApp number verified with a code (the admin is exempt)
    if (PHONE_OTP_REQUIRED && userId !== ADMIN_ID) {
      const seller = await prisma.user.findFirst({
        where: { OR: [{ id: userId }, { clerkId: userId }] },
        select: { phone: true, phoneVerifiedAt: true },
      })
      if (!seller?.phone || !seller.phoneVerifiedAt) {
        return NextResponse.json({ error: 'phone_not_verified' }, { status: 403 })
      }
    }

    const body = await request.json().catch(() => ({}))

    // The seller is always the signed-in person
    if (body.sellerId && body.sellerId !== userId) {
      return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
    }

    const title = String(body.title || '').replace(/\s+/g, ' ').trim()
    const subtitle = String(body.subtitle || '').replace(/\s+/g, ' ').trim()
    const location = String(body.location || '').trim()
    const category = String(body.category || '')
    const condition = String(body.condition || '')
    const price = Number(body.price)
    const origPrice = body.origPrice ? Number(body.origPrice) : null
    const images: string[] = Array.isArray(body.images)
      ? body.images.filter((u: unknown) => typeof u === 'string' && u.startsWith('https://') && u.length < 600).slice(0, 3)
      : []

    if (title.length < 3 || title.length > 120) return NextResponse.json({ error: 'Title must be 3 to 120 characters' }, { status: 400 })
    if (subtitle.length > 120) return NextResponse.json({ error: 'Subtitle is too long' }, { status: 400 })
    if (location.length < 2 || location.length > 100) return NextResponse.json({ error: 'Choose a location' }, { status: 400 })
    if (!CATEGORIES.includes(category)) return NextResponse.json({ error: 'Invalid category' }, { status: 400 })
    if (!CONDITIONS.includes(condition)) return NextResponse.json({ error: 'Invalid condition' }, { status: 400 })
    if (!Number.isInteger(price) || price < 0 || price > 10000) return NextResponse.json({ error: 'Price must be between ₹0 (free) and ₹10,000' }, { status: 400 })
    if (origPrice !== null) {
      if (!Number.isInteger(origPrice) || origPrice <= price) return NextResponse.json({ error: 'Original price must be higher than your price' }, { status: 400 })
      // The 90% limit is for books on sale. Free (donated) books are 100% off by design.
      if (price > 0 && Math.round((1 - price / origPrice) * 100) > 90) return NextResponse.json({ error: 'Discount cannot exceed 90%' }, { status: 400 })
    }

    // AI moderation check
    const moderation = await moderateListing(title, subtitle, category)
    if (!moderation.approved) {
      return NextResponse.json(
        { error: 'listing_rejected', reason: moderation.reason || 'This listing does not meet our guidelines. Please post only books, stationery, or educational materials.' },
        { status: 422 }
      )
    }

    // status is left to the database default ("pending") so it waits for approval
    const listing = await prisma.listing.create({
      data: {
        title,
        subtitle,
        price,
        origPrice,
        condition,
        category,
        emoji: String(body.emoji || '📗').slice(0, 8),
        location,
        sellerId: userId,
        images,
      },
    })

    // Tell the admin on WhatsApp (after the reply, so the seller is not kept waiting)
    const alertJob = () => notifyAdminNewListing({ id: listing.id, title: listing.title, price: listing.price, sellerId: listing.sellerId })
    try {
      after(alertJob)
    } catch {
      alertJob().catch(() => {})
    }

    return NextResponse.json(listing)
  } catch (error) {
    console.error('POST error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}