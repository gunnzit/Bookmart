// Email through Resend (https://resend.com). Needs in Vercel:
//   RESEND_API_KEY  — from resend.com → API Keys
//   EMAIL_FROM      — optional, default "wrap&read <hello@wrapandread.in>" (the domain must be verified in Resend)
//   EMAIL_REPLY_TO  — optional, default buddybookx@gmail.com
// Without RESEND_API_KEY nothing is sent (a line is logged), so the site keeps working.

const APP_BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://wrapandread.in'
const FROM = process.env.EMAIL_FROM || 'wrap&read <hello@wrapandread.in>'
const REPLY_TO = process.env.EMAIL_REPLY_TO || 'buddybookx@gmail.com'

export function esc(s: unknown) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export const firstNameOf = (name?: string | null) => String(name || '').trim().split(/\s+/)[0] || 'there'

// One simple, phone-friendly layout for every email.
// paragraphs: plain text (escaped here). button: main action. footer: optional extra line (HTML allowed).
export function layout(opts: { heading: string; paragraphs: string[]; button?: { label: string; href: string }; footer?: string }) {
  const p = opts.paragraphs
    .map(t => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#4f4633">${esc(t)}</p>`)
    .join('')
  const btn = opts.button
    ? `<p style="margin:22px 0 6px"><a href="${esc(opts.button.href)}" style="display:inline-block;background:#FD6830;color:#1C1916;font-weight:700;font-size:15px;text-decoration:none;padding:13px 26px;border-radius:999px;border:2px solid #1C1916">${esc(opts.button.label)}</a></p>`
    : ''
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#FFF8EE;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 18px;font-size:20px;font-weight:800;color:#1C1916">wrap<span style="color:#FD6830">&amp;</span>read</p>
<div style="background:#fff;border:2px solid #1C1916;border-radius:18px;padding:24px">
<h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;color:#1C1916">${esc(opts.heading)}</h1>
${p}${btn}
</div>
<p style="margin:18px 4px 0;font-size:12px;line-height:1.6;color:#8a7d66">Bedi Book Store · Sector 40-C, Chandigarh · <a href="${APP_BASE}" style="color:#C94A17">wrapandread.in</a><br>Questions? WhatsApp us at +91 88722 35738.${opts.footer ? '<br>' + opts.footer : ''}</p>
</div></body></html>`
  const text =
    opts.heading + '\n\n' + opts.paragraphs.join('\n\n') +
    (opts.button ? `\n\n${opts.button.label}: ${opts.button.href}` : '') +
    '\n\nBedi Book Store · Sector 40-C, Chandigarh · wrapandread.in'
  return { html, text }
}

// Sends one email. Never throws: email is a best-effort extra on top of the in-app alerts.
export async function sendEmail(to: string | null | undefined, subject: string, body: { html: string; text: string }, headers?: Record<string, string>) {
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return false
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.log('Email not sent (RESEND_API_KEY is not set):', subject)
    return false
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, subject, html: body.html, text: body.text, ...(headers ? { headers } : {}) }),
    })
    if (!res.ok) {
      console.error('Email failed', res.status, (await res.text()).slice(0, 300))
      return false
    }
    return true
  } catch (e) {
    console.error('Email failed', e)
    return false
  }
}
