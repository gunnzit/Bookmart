import { NextResponse } from 'next/server'
import { prisma, getMe } from '@/lib/chat'
import { TAKEN } from '@/lib/wa-verify'

export const dynamic = 'force-dynamic'

// GET: has the seller's WhatsApp message arrived yet? The page asks every few seconds.
export async function GET() {
  try {
    const me = await getMe()
    if (!me) return NextResponse.json({ error: 'signin' }, { status: 401 })
    const [user, otp] = await Promise.all([
      prisma.user.findUnique({ where: { id: me.id }, select: { phone: true, phoneVerifiedAt: true } }),
      prisma.phoneOtp.findUnique({ where: { userId: me.id }, select: { phone: true, expiresAt: true } }),
    ])
    if (user?.phone && user.phoneVerifiedAt) return NextResponse.json({ verified: true, phone: user.phone })
    if (otp?.phone === TAKEN) return NextResponse.json({ verified: false, error: 'phone_taken' })
    if (!otp || otp.expiresAt.getTime() < Date.now()) return NextResponse.json({ verified: false, expired: true })
    return NextResponse.json({ verified: false })
  } catch (error) {
    console.error('Phone verify status error', error)
    return NextResponse.json({ verified: false, error: 'failed' }, { status: 500 })
  }
}
