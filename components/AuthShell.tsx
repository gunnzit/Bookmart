'use client'
import { SignIn, SignUp, useAuth } from '@clerk/nextjs'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import WhatsAppLogin from '@/components/WhatsAppLogin'
import { WHATSAPP_SIGNIN } from '@/lib/features'

// The wrap&read sign-in / sign-up page. Clerk does the real work (Google, email, codes,
// new accounts); this file only gives it the wrap&read look.

const CSS = `
@keyframes wrAuPop{0%{opacity:0;transform:translateY(20px) scale(.92)}60%{opacity:1;transform:translateY(-3px) scale(1.02)}100%{opacity:1;transform:none}}
@keyframes wrAuUp{0%{opacity:0;transform:translateY(40px)}100%{opacity:1;transform:none}}
@keyframes wrAuBob{0%,100%{translate:0 0}50%{translate:0 -5px}}
@keyframes wrAuGlow{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:.9;transform:scale(1.15)}}
@keyframes wrAuSk{0%{background-position:100% 0}100%{background-position:-100% 0}}
@keyframes wrAuReveal{0%{opacity:0;transform:translateY(14px) scale(.97)}100%{opacity:1;transform:none}}
@keyframes wrAuShine{0%{transform:translateX(-130%)}45%,100%{transform:translateX(130%)}}
.wrau-pop{animation:wrAuPop .6s cubic-bezier(.22,1,.36,1) var(--d,0ms) backwards}
.wrau-up{animation:wrAuUp .7s cubic-bezier(.22,1,.36,1) var(--d,0ms) backwards}
.wrau-bob{animation:wrAuBob 3.4s ease-in-out infinite}
.wrau-glow{animation:wrAuGlow 5s ease-in-out infinite}
.wrau-sk{background:linear-gradient(90deg,#f1ede6 25%,#fbf8f1 40%,#f1ede6 60%);background-size:300% 100%;animation:wrAuSk 1.4s ease-in-out infinite}
.wrau-reveal{animation:wrAuReveal .55s cubic-bezier(.22,1,.36,1) both}
.wrau-card [class*="astAuthentication"]{display:none!important}
.wrau-card .cl-cardBox{overflow:visible!important}
.wrau-card .cl-card{margin-top:0!important;padding:2px 4px 4px 2px!important}
.wrau-back{transition:transform .15s ease}
.wrau-back:active{transform:scale(.9)}
.wrau-tile{transition:transform .2s ease,box-shadow .2s ease}
.wrau-tile:active{transform:scale(.98)}
@media (hover:hover){.wrau-tile:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(120,70,40,.1)}}
.wrau-card .cl-formButtonPrimary{position:relative;overflow:hidden;isolation:isolate}
.wrau-card .cl-formButtonPrimary::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.45) 50%,transparent 65%);transform:translateX(-130%);animation:wrAuShine 4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){
.wrau-pop,.wrau-up,.wrau-bob,.wrau-glow,.wrau-sk,.wrau-reveal,.wrau-card .cl-formButtonPrimary::after{animation:none!important}
}
`

// Gives Clerk's own pieces the wrap&read look. These are direct styles (not Tailwind classes),
// because Clerk's own styles would otherwise win over Tailwind.
const none = { boxShadow: 'none', border: 'none', background: 'transparent', backgroundColor: 'transparent', backgroundImage: 'none' }
const appearance = {
  variables: {
    colorPrimary: '#FD6830',
    colorText: '#1C1916',
    colorTextSecondary: '#4f4633',
    colorTextOnPrimaryBackground: '#1C1916',
    colorBackground: '#ffffff',
    colorInputBackground: '#fcf9f4',
    colorInputText: '#1C1916',
    borderRadius: '1rem',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '15px',
  },
  elements: {
    rootBox: { width: '100%' },
    cardBox: { width: '100%', ...none },
    card: { width: '100%', padding: 0, gap: '16px', borderRadius: 0, overflow: 'visible', ...none },
    header: { display: 'none' },
    headerTitle: { display: 'none' },
    headerSubtitle: { display: 'none' },
    socialButtonsBlockButton: {
      height: '46px', borderRadius: '9999px', backgroundColor: '#ffffff !important', border: '1.5px solid #1C1916 !important',
      boxShadow: '1.5px 2px 0 #1C1916 !important', transition: 'transform .12s ease, box-shadow .12s ease',
      '&:active': { transform: 'translate(1.5px, 2px)', boxShadow: '0 0 0 #1C1916 !important' },
    },
    socialButtonsBlockButtonText: { fontWeight: 700, fontSize: '14px' },
    dividerLine: { backgroundColor: 'rgba(28,25,22,.18)' },
    dividerText: { textTransform: 'uppercase', letterSpacing: '.08em', fontSize: '12px', fontWeight: 600, color: '#817661' },
    formFieldLabel: { fontSize: '12px', fontWeight: 600, color: '#4f4633' },
    formFieldInput: {
      height: '46px', borderRadius: '9999px', backgroundColor: '#ffffff !important', border: '1.5px solid #1C1916 !important',
      boxShadow: 'none !important', padding: '0 20px',
      '&:focus': { backgroundColor: '#ffffff !important', boxShadow: '0 0 0 3px rgba(253,104,48,.35) !important' },
    },
    formButtonPrimary: {
      height: '46px', borderRadius: '9999px', textTransform: 'none', fontWeight: 700, fontSize: '15px',
      backgroundColor: '#FD6830 !important', backgroundImage: 'none !important', color: '#1C1916 !important',
      boxShadow: '2px 3px 0 #1C1916 !important', border: '2px solid #1C1916 !important',
      '&:hover': { backgroundColor: '#FF7A45 !important' },
      '&:active': { transform: 'translate(1.5px, 2px)', boxShadow: '0.5px 1px 0 #1C1916 !important' },
    },
    footer: { ...none },
    footerAction: { ...none },
    footerActionText: { color: '#4f4633' },
    footerActionLink: { color: '#C94A17', fontWeight: 700, '&:hover': { color: '#1C1916' } },
    formResendCodeLink: { color: '#C94A17', fontWeight: 700 },
    otpCodeFieldInput: { borderRadius: '14px', backgroundColor: '#ffffff !important', border: '1.5px solid #1C1916 !important', boxShadow: 'none !important' },
    identityPreview: { borderRadius: '9999px', backgroundColor: '#FFF4D2 !important', border: '1.5px dashed #1C1916 !important', boxShadow: 'none !important' },
    alert: { borderRadius: '16px' },
  },
}

export default function AuthShell({ mode }: { mode: 'in' | 'up' }) {
  const router = useRouter()
  const { isLoaded } = useAuth()
  const isIn = mode === 'in'
  // /sell sends signed-out visitors here with ?from=sell
  const [fromSell, setFromSell] = useState(false)
  useEffect(() => {
    try { setFromSell(new URLSearchParams(window.location.search).get('from') === 'sell') } catch {}
  }, [])

  // Back goes to the page the person came from (only our own pages), else Home
  function goBack() {
    let to = '/'
    try {
      const r = new URLSearchParams(window.location.search).get('redirect_url') || ''
      if (r.startsWith('/') && !r.startsWith('//')) to = r
    } catch {}
    router.push(to)
  }
  const delay = (ms: number) => ({ ['--d' as any]: ms + 'ms' })

  return (
    <div className="min-h-screen bg-[#ECEAE5] flex justify-center font-['Plus_Jakarta_Sans',sans-serif] text-[#1C1916] antialiased">
      <style>{CSS}</style>
      <main className="w-full max-w-[430px] bg-[#FFF8E7] min-h-screen relative shadow-2xl border-x border-stone-200 overflow-hidden" style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="wrau-pop wrau-back wr-stk-sm absolute left-4 z-20 w-9 h-9 rounded-full bg-white flex items-center justify-center text-[#1C1916]"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)', ...delay(0) }}
        >
          <i className="fa-solid fa-arrow-left text-sm" />
        </button>

        <img src="/brand/ampersand.png" alt="" aria-hidden="true" className="pointer-events-none select-none absolute -right-14 top-16 w-52 opacity-[0.1] rotate-12" />
        <div className="relative flex flex-col w-full px-5 pb-10" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0px)' }}>

          {/* Brand header */}
          <header className="flex flex-col items-center pt-5 pb-2 text-center">
            <div className="wrau-pop inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE08A] border-[1.5px] border-[#1C1916] text-[#1C1916] mb-4 -rotate-2" style={delay(0)}>
              <i className="fa-solid fa-book-open-reader text-[13px] text-[#C94A17]" />
              <span className="text-xs font-semibold tracking-wide">Students&apos; book community</span>
            </div>
            <a href="/" aria-label="wrap&read home" className="wrau-pop py-2" style={delay(80)}>
              <div className="wrau-bob">
                <Logo height={46} />
              </div>
            </a>
            <h1 className="wrau-pop wr-stk-text wr-sm text-[27px] leading-[1.1] mt-3 mb-2" style={delay(160)}>
              {fromSell ? 'Sign in to list your book' : isIn ? 'Welcome back, reader.' : 'Join the readers.'}
            </h1>
            <p className="wrau-pop text-[14px] text-[#4f4633] max-w-[310px] leading-relaxed" style={delay(240)}>
              {fromSell
                ? 'It takes a minute. Then you can sell your book to another student.'
                : <>Your neighbourhood student bookstore &amp; peer-to-peer exchange.</>}
            </p>
          </header>

          {/* Sign-in card (Clerk inside) */}
          <section className="wrau-up wrau-card wr-stk mt-4 w-full bg-white rounded-[22px] p-5 relative" style={delay(300)}>
                        <div className="relative z-10">
              {isLoaded ? (
                <div className="wrau-reveal">
                  {isIn
                    ? <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" appearance={appearance} />
                    : <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" appearance={appearance} />}
                  {WHATSAPP_SIGNIN && <WhatsAppLogin />}
                </div>
              ) : (
                /* shows the same shapes while Clerk loads, so nothing jumps in */
                <div className="flex flex-col gap-4" aria-hidden>
                  <div className="wrau-sk h-12 rounded-full" />
                  <div className="wrau-sk h-3 w-24 rounded-full self-center" />
                  <div className="wrau-sk h-12 rounded-full" />
                  <div className="wrau-sk h-12 rounded-full" />
                  <div className="wrau-sk h-4 w-40 rounded-full self-center" />
                </div>
              )}
            </div>
          </section>

          {/* Perks */}
          <section className="mt-6 w-full flex flex-col gap-2 px-1">
            <div className="wrau-pop wrau-tile flex items-center gap-3 p-3 rounded-2xl bg-white border-[1.5px] border-[#1C1916]" style={delay(560)}>
              <div className="w-9 h-9 rounded-full bg-[#FD6830] border-[1.5px] border-[#1C1916] flex items-center justify-center text-[#1C1916] shrink-0">
                <i className="fa-solid fa-arrow-right-arrow-left text-sm" />
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-semibold text-[#1C1916]">Circular Textbook Exchange</span>
                <span className="text-[13px] font-medium text-[#4f4633] truncate">Pass your books on to the next student</span>
              </div>
            </div>
            <div className="wrau-pop wrau-tile flex items-center gap-3 p-3 rounded-2xl bg-white border-[1.5px] border-[#1C1916]" style={delay(640)}>
              <div className="w-9 h-9 rounded-full bg-[#FFE08A] border-[1.5px] border-[#1C1916] flex items-center justify-center text-[#1C1916] shrink-0">
                <i className="fa-solid fa-store text-sm" />
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-semibold text-[#1C1916]">Pickup from Sector 40-C</span>
                <span className="text-[13px] font-medium text-[#4f4633] truncate">Collect free from our store, Booth 48</span>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="wrau-pop mt-6 flex flex-col items-center text-center px-2" style={delay(720)}>
            <p className="text-[13px] font-medium text-[#817661] leading-normal max-w-[320px]">
              By {isIn ? 'signing in' : 'signing up'}, you agree to wrap&amp;read&apos;s{' '}
              <a href="/terms" className="text-[#1C1916] underline hover:text-[#C94A17]">Terms of Service</a> &amp;{' '}
              <a href="/privacy" className="text-[#1C1916] underline hover:text-[#C94A17]">Privacy Policy</a>.
            </p>
            <div className="mt-3 flex items-center justify-center gap-1.5 text-[#817661]">
              <i className="fa-solid fa-store text-[12px]" />
              <span className="text-[13px] font-medium">Bedi Book Store • Sector 40-C, Chandigarh</span>
            </div>
          </footer>
        </div>
      </main>
    </div>
  )
}