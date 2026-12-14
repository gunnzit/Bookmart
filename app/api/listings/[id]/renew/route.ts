import { NextResponse } from 'next/server'
import { prisma, getMe } from '@/lib/chat'
import { checkLink, renewListing, LIFE_DAYS } from '@/lib/listing-life'
import { esc } from '@/lib/email'

export const dynamic = 'force-dynamic'

const APP_BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://wrapandread.in'

function page(ok: boolean, heading: string, body: string, button: { label: string; href: string }) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(heading)} | wrap&amp;read</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#FFF8EE;font-family:-apple-system,Segoe UI,Roboto,sans-serif;padding:20px;box-sizing:border-box}.c{background:#fff;border:2px solid #1C1916;border-radius:20px;padding:28px;max-width:380px;text-align:center}h1{font-size:20px;color:#1C1916;margin:8px 0 10px}p{color:#4f4633;line-height:1.6;font-size:15px;margin:0}a{display:inline-block;margin-top:20px;background:#FD6830;color:#1C1916;font-weight:700;text-decoration:none;padding:12px 24px;border-radius:999px;border:2px solid #1C1916}.i{font-size:36px}</style></head>
<body><div class="c"><div class="i">${ok ? '✅' : '⚠️'}</div><h1>${esc(heading)}</h1><p>${body}</p><a href="${esc(button.href)}">${esc(button.label)}</a></div></body></html>`
  return new Response(html, { status: ok ? 200 : 400, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

// GET: the one-tap "Renew" link in the expiry emails (signed, no sign-in needed)
export async function GET(request: Request, context: any) {
  const { id } = await context.params
  const t = new URL(request.url).searchParams.get('t')
  if (!checkLink('renew', id, t)) {
    return page(false, 'This link does not work', 'Open My listings on wrap&amp;read to renew your book.', { label: 'Open My listings', href: `${APP_BASE}/profile` })
  }
  try {
    const listing = await prisma.listing.findUnique({ where: { id }, select: { title: true } })
    const ok = await renewListing(id)
    if (!ok) {
      return page(false, 'Could not renew this book', 'It may be sold, deleted or waiting for approval. Check My listings on wrap&amp;read.', { label: 'Open My listings', href: `${APP_BASE}/profile` })
    }
    return page(true, 'Your book is live again', `"${esc(listing?.title)}" is back on wrap&amp;read for another ${LIFE_DAYS} days.`, { label: 'See your listing', href: `${APP_BASE}/listing/${id}` })
  } catch (e) {
    console.error('Renew failed', e)
    return page(false, 'Something went wrong', 'Please try again in a minute.', { label: 'Open wrap&read', href: APP_BASE })
  }
}

// POST: the "Renew" button in My listings (signed-in owner only)
export async function POST(_request: Request, context: any) {
  try {
    const { id } = await context.params
    const me = await getMe()
    if (!me) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
    const listing = await prisma.listing.findUnique({ where: { id }, select: { sellerId: true } })
    if (!listing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (listing.sellerId !== me.id) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
    const ok = await renewListing(id)
    if (!ok) return NextResponse.json({ error: 'This book cannot be renewed.' }, { status: 400 })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('Renew failed', e)
    return NextResponse.json({ error: 'Could not renew' }, { status: 500 })
  }
}
