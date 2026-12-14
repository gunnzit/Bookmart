import { NextResponse } from 'next/server'
import { prisma, getMe } from '@/lib/chat'
import { isBanned, bannedResponse } from '@/lib/ban'
import { newCode, inboundHash, waLink, verifyMessage, BUSINESS_WA, VERIFY_MINUTES, MAX_STARTS_PER_HOUR, PENDING } from '@/lib/wa-verify'

export const dynamic = 'force-dynamic'

// POST: a seller asks to verify their number. Returns the WhatsApp link with the code typed in.
export async function POST() {
  try {
    const me = await getMe()
    if (!me) return NextResponse.json({ error: 'signin' }, { status: 401 })
    if (await isBanned(me.id)) return bannedResponse()

    const now = Date.now()
    const old = await prisma.phoneOtp.findUnique({ where: { userId: me.id } })
    let sentCount = 1
    let windowStart = new Date(now)
    if (old && now - old.windowStart.getTime() < 3600 * 1000) {
      if (old.sentCount >= MAX_STARTS_PER_HOUR) return NextResponse.json({ error: 'too_many' }, { status: 429 })
      sentCount = old.sentCount + 1
      windowStart = old.windowStart
    }

    const code = newCode()
    const expiresAt = new Date(now + VERIFY_MINUTES * 60 * 1000)
    const data = { phone: PENDING, codeHash: inboundHash(code), expiresAt, attempts: 0, sentCount, windowStart, lastSentAt: new Date(now) }
    await prisma.phoneOtp.upsert({ where: { userId: me.id }, create: { userId: me.id, ...data }, update: data })

    return NextResponse.json({
      ok: true,
      link: waLink(code),
      message: verifyMessage(code),
      businessNumber: '+' + BUSINESS_WA,
      expiresAt: expiresAt.toISOString(),
    })
  } catch (error) {
    console.error('Phone verify start error', error)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
