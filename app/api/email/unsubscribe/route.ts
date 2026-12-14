import { prisma } from '@/lib/chat'
import { checkLink } from '@/lib/listing-life'

export const dynamic = 'force-dynamic'

const APP_BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://wrapandread.in'

function page(heading: string, body: string) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${heading} | wrap&amp;read</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#FFF8EE;font-family:-apple-system,Segoe UI,Roboto,sans-serif;padding:20px;box-sizing:border-box}.c{background:#fff;border:2px solid #1C1916;border-radius:20px;padding:28px;max-width:380px;text-align:center}h1{font-size:20px;color:#1C1916;margin:0 0 10px}p{color:#4f4633;line-height:1.6;font-size:15px;margin:0}a{display:inline-block;margin-top:20px;color:#C94A17;font-weight:700}</style></head>
<body><div class="c"><h1>${heading}</h1><p>${body}</p><a href="${APP_BASE}">Back to wrap&amp;read</a></div></body></html>`
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

async function optOut(request: Request) {
  const url = new URL(request.url)
  const u = url.searchParams.get('u') || ''
  if (!u || !checkLink('unsub', u, url.searchParams.get('t'))) return null
  await prisma.user.updateMany({ where: { id: u }, data: { emailOptOut: true } })
  return u
}

// GET: the "Stop these tips" link in the nudge emails
export async function GET(request: Request) {
  try {
    const u = await optOut(request)
    if (!u) return page('This link does not work', 'Write to us on WhatsApp at +91 88722 35738 and we will stop the emails.')
    return page('Done, no more tips', 'We will not send "lower your price" emails any more. You will still get emails about your own books going live, expiring, and buyers messaging you.')
  } catch {
    return page('Something went wrong', 'Please try again in a minute.')
  }
}

// POST: one-click unsubscribe from the email app (List-Unsubscribe-Post header)
export async function POST(request: Request) {
  try {
    await optOut(request)
  } catch {}
  return new Response('OK')
}
