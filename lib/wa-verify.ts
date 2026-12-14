// Seller number check by WhatsApp, the other way round: the seller sends us a code,
// so WhatsApp itself tells us their number. Receiving messages is free, so no Meta billing is needed.
import { createHmac, randomInt } from 'crypto'

export const VERIFY_MINUTES = 10
export const MAX_STARTS_PER_HOUR = 6

// The wrap&read business number that sellers message (country code, no +)
export const BUSINESS_WA = (process.env.WA_BUSINESS_NUMBER || '919056115738').replace(/\D/g, '')

export function newCode(): string {
  return String(randomInt(100000, 1000000))
}

export function verifyMessage(code: string): string {
  return `Verify my number for wrap&read. Code: ${code}`
}

export function waLink(code: string): string {
  return `https://wa.me/${BUSINESS_WA}?text=${encodeURIComponent(verifyMessage(code))}`
}

function secret() {
  return process.env.OTP_SECRET || process.env.CLERK_SECRET_KEY || 'pageplus-otp'
}

// Stored instead of the code, so it can be looked up when the message arrives
export function inboundHash(code: string): string {
  return createHmac('sha256', secret()).update(`wa-in:${code}`).digest('hex')
}

// The 6-digit code inside a message like "Verify my number for wrap&read. Code: 482913"
export function codeInText(text: unknown): string | null {
  if (typeof text !== 'string') return null
  const m = /code[:\s]*(\d{6})\b/i.exec(text) || /\b(\d{6})\b/.exec(text)
  return m ? m[1] : null
}

// Marks stored in PhoneOtp.phone while a check is waiting or failed
export const PENDING = 'wa-pending'
export const TAKEN = 'wa-taken'
