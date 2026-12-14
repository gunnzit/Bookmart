import { NextResponse } from 'next/server'
import { prisma } from '@/lib/chat'
import { sendEmail, layout, firstNameOf, esc } from '@/lib/email'
import { LIFE_DAYS, NUDGE_DAYS, WARN_DAYS_BEFORE, freshWindow, renewLink, unsubscribeLink } from '@/lib/listing-life'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const APP_BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://wrapandread.in'
const DAY = 86400 * 1000
const UNREAD_HOURS = 12
const MAX_PER_STEP = 40 // safety limit per daily run, per kind of email

const priceText = (p: number) => (Number(p) === 0 ? 'Free' : '₹' + p)
const daysAgo = (n: number) => new Date(Date.now() - n * DAY)

// Runs once a day (see vercel.json). Vercel sends  Authorization: Bearer <CRON_SECRET>.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Not allowed' }, { status: 401 })
  }

  const report: Record<string, number> = {}
  const live = { status: 'active', sold: false }
  const sellerSelect = { select: { id: true, name: true, email: true, emailOptOut: true, bannedAt: true } }

  try {
    // 0. Books approved before this feature existed: their 30 days start now
    report.started = (await prisma.listing.updateMany({ where: { ...live, liveFrom: null }, data: freshWindow() })).count

    // 1. Expired: hide the book and tell the seller (always sent, it is about their own book)
    const expired = await prisma.listing.findMany({
      where: { ...live, liveFrom: { lt: daysAgo(LIFE_DAYS) } },
      select: { id: true, title: true, price: true, seller: sellerSelect },
      take: MAX_PER_STEP,
    })
    report.expired = 0
    for (const l of expired) {
      const done = await prisma.listing.updateMany({ where: { id: l.id, status: 'active' }, data: { status: 'expired', featured: false, featuredUntil: null } })
      if (!done.count) continue
      report.expired++
      if (l.seller?.bannedAt) continue
      await sendEmail(
        l.seller?.email,
        `Your listing has expired: ${l.title}`,
        layout({
          heading: 'Your listing has expired',
          paragraphs: [
            `Hi ${firstNameOf(l.seller?.name)},`,
            `"${l.title}" (${priceText(l.price)}) was live for ${LIFE_DAYS} days, so we have taken it off wrap&read for now. Listings expire so buyers only see books that are still available.`,
            'Still have it? One tap puts it back for another 30 days. Sold it already? Mark it sold in My listings.',
          ],
          button: { label: 'Renew for 30 days', href: renewLink(l.id) },
        })
      )
    }

    // 2. Expiring in 3 days (always sent)
    const warn = await prisma.listing.findMany({
      where: { ...live, expiryWarnedAt: null, liveFrom: { lt: daysAgo(LIFE_DAYS - WARN_DAYS_BEFORE), gte: daysAgo(LIFE_DAYS) } },
      select: { id: true, title: true, price: true, seller: sellerSelect },
      take: MAX_PER_STEP,
    })
    report.warned = 0
    for (const l of warn) {
      const claimed = await prisma.listing.updateMany({ where: { id: l.id, expiryWarnedAt: null }, data: { expiryWarnedAt: new Date() } })
      if (!claimed.count || l.seller?.bannedAt) continue
      const ok = await sendEmail(
        l.seller?.email,
        `${l.title} expires in ${WARN_DAYS_BEFORE} days`,
        layout({
          heading: `Your listing expires in ${WARN_DAYS_BEFORE} days`,
          paragraphs: [
            `Hi ${firstNameOf(l.seller?.name)},`,
            `"${l.title}" (${priceText(l.price)}) comes off wrap&read in ${WARN_DAYS_BEFORE} days.`,
            'Still selling it? Renew now and it stays up for another 30 days. A small price drop often helps it sell.',
          ],
          button: { label: 'Keep it live for 30 more days', href: renewLink(l.id) },
        })
      )
      if (ok) report.warned++
    }

    // 3. No messages yet: "lower your price?" on day 7 and day 21 (skipped for people who opted out)
    report.nudged = 0
    for (let i = 0; i < NUDGE_DAYS.length; i++) {
      const day = NUDGE_DAYS[i]
      const quiet = await prisma.listing.findMany({
        where: {
          ...live,
          nudgeCount: i,
          price: { gt: 0 }, // free books have no price to lower
          liveFrom: { lt: daysAgo(day), gte: daysAgo(LIFE_DAYS - WARN_DAYS_BEFORE) },
          conversations: { none: {} },
        },
        select: { id: true, title: true, price: true, origPrice: true, views: true, seller: sellerSelect },
        take: MAX_PER_STEP,
      })
      for (const l of quiet) {
        const claimed = await prisma.listing.updateMany({ where: { id: l.id, nudgeCount: i }, data: { nudgeCount: i + 1 } })
        if (!claimed.count || !l.seller || l.seller.emailOptOut || l.seller.bannedAt) continue
        const suggest = l.price > 20 ? Math.max(1, Math.round((l.price * 0.85) / 5) * 5) : 0
        const views = l.views || 0
        const paras = [
          `Hi ${firstNameOf(l.seller.name)},`,
          `"${l.title}" has been on wrap&read for ${day} days${views ? ` and ${views === 1 ? '1 person has' : views + ' people have'} looked at it` : ''}, but no buyer has messaged you yet.`,
          suggest
            ? `A lower price usually gets the first message. Try ${priceText(suggest)} instead of ${priceText(l.price)}${l.origPrice ? ` (the MRP is ₹${l.origPrice})` : ''}.`
            : 'Clear photos of the front cover and the MRP tag, and a short note on the condition, help buyers decide.',
          'Tap Edit on the book in My listings to change the price.',
        ]
        const unsub = unsubscribeLink(l.seller.id)
        const ok = await sendEmail(
          l.seller.email,
          `No messages yet for ${l.title}? Try a lower price`,
          layout({
            heading: 'Want it to sell faster?',
            paragraphs: paras,
            button: { label: 'Change the price', href: `${APP_BASE}/profile` },
            footer: unsub ? `Don't want these tips? <a href="${esc(unsub)}" style="color:#8a7d66">Stop these emails</a>` : undefined,
          }),
          unsub ? { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined
        )
        if (ok) report.nudged++
      }
    }

    // 4. A buyer is waiting: unread for 12+ hours. Once per chat.
    const waiting = await prisma.conversation.findMany({
      where: {
        sellerRemindedAt: null,
        lastMessageAt: { lt: new Date(Date.now() - UNREAD_HOURS * 3600 * 1000), gt: daysAgo(7) },
        listing: { status: 'active', sold: false },
      },
      select: {
        id: true,
        buyerId: true,
        lastSenderId: true,
        lastMessageAt: true,
        sellerReadAt: true,
        listing: { select: { title: true } },
        buyer: { select: { name: true } },
        seller: sellerSelect,
      },
      take: MAX_PER_STEP * 3,
    })
    report.reminded = 0
    for (const c of waiting) {
      if (report.reminded >= MAX_PER_STEP) break
      // Only when the buyer wrote last and the seller has not opened it since
      if (c.lastSenderId !== c.buyerId) continue
      if (c.sellerReadAt && c.sellerReadAt >= c.lastMessageAt) continue
      const claimed = await prisma.conversation.updateMany({ where: { id: c.id, sellerRemindedAt: null }, data: { sellerRemindedAt: new Date() } })
      if (!claimed.count || c.seller?.bannedAt) continue
      const buyer = firstNameOf(c.buyer?.name)
      const ok = await sendEmail(
        c.seller?.email,
        `${buyer} is waiting for your reply`,
        layout({
          heading: `${buyer} is waiting for your reply`,
          paragraphs: [
            `Hi ${firstNameOf(c.seller?.name)},`,
            `${buyer} messaged you about "${c.listing.title}" and has not heard back yet.`,
            'Buyers often go with the first seller who replies. If the book is gone, mark it sold so no one else waits.',
          ],
          button: { label: 'Reply now', href: `${APP_BASE}/messages/${c.id}` },
        })
      )
      if (ok) report.reminded++
    }

    return NextResponse.json(report)
  } catch (error) {
    console.error('Listing emails run failed', error)
    return NextResponse.json({ error: 'Failed', ...report }, { status: 500 })
  }
}
