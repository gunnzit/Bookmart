import { createHmac, timingSafeEqual } from 'crypto'
import { prisma } from '@/lib/chat'
import { cleanPhone } from '@/lib/phone-otp'
import { codeInText, inboundHash, PENDING, TAKEN } from '@/lib/wa-verify'

export const dynamic = 'force-dynamic'

// WhatsApp delivery reports. Meta calls this address each time a message the site sent is
// sent, delivered, read or failed. Each report becomes one line in the Vercel logs
// ("WhatsApp status: ..."), with the phone number partly hidden. Nothing is saved or sent.
//
// Needs two settings in Vercel: META_WEBHOOK_VERIFY_TOKEN (the password typed into Meta's
// "Verify token" box) and META_APP_SECRET (Meta app > App settings > Basic > App secret).

// GET: Meta's one-time handshake when the address is saved in "Configure Webhooks"
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const expected = process.env.META_WEBHOOK_VERIFY_TOKEN
  if (!expected) {
    console.error('WhatsApp webhook: META_WEBHOOK_VERIFY_TOKEN is not set in Vercel')
    return new Response('Not set up', { status: 403 })
  }
  if (params.get('hub.mode') === 'subscribe' && params.get('hub.verify_token') === expected) {
    return new Response(params.get('hub.challenge') || '', { status: 200, headers: { 'Content-Type': 'text/plain' } })
  }
  return new Response('Forbidden', { status: 403 })
}

function fromMeta(raw: string, signature: string | null): boolean {
  const secret = process.env.META_APP_SECRET
  if (!secret || !signature?.startsWith('sha256=')) return false
  const expected = createHmac('sha256', secret).update(raw).digest('hex')
  const got = signature.slice(7)
  return got.length === expected.length && timingSafeEqual(Buffer.from(got, 'hex'), Buffer.from(expected, 'hex'))
}

function hideNumber(n: unknown): string {
  const d = String(n || '').replace(/\D/g, '').slice(-10)
  return d.length === 10 ? d.slice(0, 5) + '•••' + d.slice(-2) : '•••'
}

// POST: the delivery reports
// A seller sent "Verify my number for wrap&read. Code: 123456": WhatsApp tells us who sent it,
// so that number is saved as verified on the account that asked for the code.
async function checkVerifyMessage(m: any) {
  try {
    const text = m?.text?.body ?? m?.button?.text ?? ''
    const code = codeInText(text)
    if (!code) return
    const phone = cleanPhone(String(m?.from || ''))
    const otp = await prisma.phoneOtp.findFirst({
      where: { codeHash: inboundHash(code), phone: PENDING, expiresAt: { gt: new Date() } },
    })
    if (!otp) { console.log('WhatsApp verify: a code arrived that is unknown or expired'); return }
    if (!phone) { console.log('WhatsApp verify: code from a non-Indian number, ignored'); return }

    const taken = await prisma.user.findFirst({
      where: { phone, phoneVerifiedAt: { not: null }, NOT: { id: otp.userId } },
      select: { id: true },
    })
    if (taken) {
      await prisma.phoneOtp.update({ where: { userId: otp.userId }, data: { phone: TAKEN } })
      console.log('WhatsApp verify: number already verified on another account ' + hideNumber(phone))
      return
    }

    const before = await prisma.user.findUnique({ where: { id: otp.userId }, select: { phoneSavedAt: true } })
    await prisma.user.update({
      where: { id: otp.userId },
      data: { phone, phoneVerifiedAt: new Date(), ...(before?.phoneSavedAt ? {} : { phoneSavedAt: new Date() }) },
    })
    await prisma.phoneOtp.delete({ where: { userId: otp.userId } }).catch(() => {})
    console.log('WhatsApp verify: number verified ' + hideNumber(phone))
  } catch (e) {
    console.error('WhatsApp verify error', e)
  }
}

export async function POST(request: Request) {
  const raw = await request.text()
  if (!fromMeta(raw, request.headers.get('x-hub-signature-256'))) {
    console.error('WhatsApp webhook: ignored a report that was not signed by Meta (check META_APP_SECRET)')
    // 200 so Meta does not keep retrying; the report is simply not used
    return new Response('ok', { status: 200 })
  }

  try {
    const body = JSON.parse(raw)
    for (const entry of body?.entry || []) {
      for (const change of entry?.changes || []) {
        const value = change?.value || {}
        for (const s of value.statuses || []) {
          const err = (s.errors || [])[0]
          const reason = err
            ? ` · error ${err.code} · ${err.title || ''}${err.error_data?.details ? ' · ' + err.error_data.details : ''}`
            : ''
          const log = s.status === 'failed' ? console.error : console.log
          log(`WhatsApp status: ${s.status} · to ${hideNumber(s.recipient_id)}${reason}`)
        }
        // People messaging the business number. A message with a seller's verify code confirms their number.
        const incoming = value.messages || []
        if (incoming.length) console.log(`WhatsApp webhook: ${incoming.length} incoming message(s) to the business number`)
        for (const m of incoming) await checkVerifyMessage(m)
      }
    }
  } catch {
    console.error('WhatsApp webhook: could not read a report')
  }
  return new Response('ok', { status: 200 })
}
