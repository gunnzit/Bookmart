'use client'

// Seller number check, the other way round: the seller sends a pre-typed WhatsApp message with a code
// to the wrap&read number. WhatsApp tells the site who sent it, so the number is verified with no typing.
import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'

type Start = { link: string; message: string; businessNumber: string; expiresAt: string }

const ERRORS: Record<string, string> = {
  too_many: 'Too many tries. Please try again in an hour.',
  phone_taken: 'That WhatsApp number is already verified on another wrap&read account. Send the message from a different number, or chat with us.',
  signin: 'Please sign in again.',
}

export default function WhatsAppVerify({ onVerified, onSkip }: { onVerified: (phone: string) => void; onSkip: () => void }) {
  const [start, setStart] = useState<Start | null>(null)
  const [qr, setQr] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [expired, setExpired] = useState(false)
  const [opened, setOpened] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  function stopPolling() {
    if (timer.current) clearInterval(timer.current)
    timer.current = null
  }

  async function begin() {
    if (busy) return
    setBusy(true)
    setMsg('')
    setExpired(false)
    setOpened(false)
    try {
      const res = await fetch('/api/phone-verify/start', { method: 'POST' })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) { setMsg(ERRORS[d.error] || d.error || 'Something went wrong. Please try again.'); setBusy(false); return }
      setStart(d)
      setQr(await QRCode.toDataURL(d.link, { margin: 1, width: 220, color: { dark: '#1C1916', light: '#FFFFFF' } }))
    } catch {
      setMsg('Could not connect. Please try again.')
    }
    setBusy(false)
  }

  // While a code is waiting, ask every 2.5 seconds whether the message has arrived
  useEffect(() => {
    if (!start) return
    stopPolling()
    timer.current = setInterval(async () => {
      try {
        const d = await (await fetch('/api/phone-verify/status', { cache: 'no-store' })).json()
        if (d.verified) { stopPolling(); onVerified(String(d.phone || '')); return }
        if (d.error) { stopPolling(); setMsg(ERRORS[d.error] || 'Something went wrong. Please try again.'); setStart(null); return }
        if (d.expired) { stopPolling(); setExpired(true); setStart(null) }
      } catch {}
    }, 2500)
    return stopPolling
  }, [start])

  const waGreen = 'w-full h-[52px] rounded-full bg-[#25D366] text-[#1C1916] text-[15px] font-bold wr-stk active:scale-[0.98] transition-transform flex items-center justify-center gap-2 disabled:opacity-50'

  return (
    <div>
      {!start ? (
        <>
          <p className="text-[14px] text-[#4f4633] leading-[20px] mb-4">
            {expired
              ? 'That code expired before your message arrived. Get a new one and send it within 10 minutes.'
              : 'Confirm your WhatsApp number by sending us one message. We will open WhatsApp with the message already typed. Just tap Send.'}
          </p>
          {msg && <p className="text-[12px] text-[#ba1a1a] mb-3">{msg}</p>}
          <button type="button" onClick={begin} disabled={busy} className={waGreen}>
            <i className="fa-brands fa-whatsapp text-[18px]" />
            {busy ? 'Getting ready…' : expired ? 'Get a new code' : 'Verify on WhatsApp'}
          </button>
        </>
      ) : (
        <>
          <ol className="text-[14px] text-[#4f4633] leading-[20px] mb-4 list-decimal pl-5 space-y-1">
            <li>Open WhatsApp with the button below{qr ? ' or scan the code with your phone' : ''}.</li>
            <li>Tap <b>Send</b> on the message that is already typed.</li>
            <li>Come back here. This page updates by itself.</li>
          </ol>

          <a href={start.link} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)} className={waGreen}>
            <i className="fa-brands fa-whatsapp text-[18px]" />
            Open WhatsApp
          </a>

          {qr && (
            <div className="hidden md:flex flex-col items-center mt-5">
              <img src={qr} alt="Scan with your phone to open WhatsApp" width={220} height={220} className="rounded-[14px] border-2 border-[#1C1916]" />
              <p className="text-[12px] text-[#4f4633] mt-2">On a computer? Scan this with your phone camera.</p>
            </div>
          )}

          <div className="mt-5 flex items-center justify-center gap-2 text-[13px] font-semibold text-[#4f4633]" role="status" aria-live="polite">
            <span className="w-4 h-4 rounded-full border-[2.5px] border-[#25D366] border-t-transparent animate-spin" />
            {opened ? 'Waiting for your message…' : 'Waiting for you to send the message…'}
          </div>

          <div className="mt-4 bg-[#f6f3ee] rounded-[14px] p-3 text-[12px] text-[#4f4633] leading-[18px]">
            If the message box is empty, send this to <b>{start.businessNumber}</b> on WhatsApp:
            <span className="block mt-1 font-semibold text-[#1C1916] break-words select-all">{start.message}</span>
            The code works for 10 minutes. Send it from the number buyers should reach you on.
          </div>
        </>
      )}

      <a href="https://wa.me/918872235738" className="block text-center text-[12px] text-[#4f4633] mt-3">Need help? Chat with us</a>
      <button type="button" onClick={() => { stopPolling(); onSkip() }} className="w-full mt-1 py-3 text-[14px] text-[#4f4633]">Not now</button>
    </div>
  )
}
