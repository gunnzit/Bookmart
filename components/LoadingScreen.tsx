import Logo from '@/components/Logo'

// The wrap&read loading screen. Used by the bar (on every tab change, with a "label")
// and by app/loading.tsx (when a page waits for the server, no label needed).
// Brand-book look: brand yellow, a bouncing orange "&" sticker, the logo and a sticker progress bar.
export default function LoadingScreen({ delayMs = 0, out = false, label = '' }: { delayMs?: number; out?: boolean; label?: string }) {
  const text = label || 'Loading'
  return (
    <div
      className="fixed inset-0"
      style={{ zIndex: 200, opacity: out ? 0 : 1, transition: 'opacity 250ms ease', pointerEvents: out ? 'none' : 'auto' }}
      role="status"
      aria-live="polite"
      aria-label={text}
    >
      <style>{`
        @keyframes wrLdFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes wrLdPop { 0% { opacity: 0; transform: translateY(14px) scale(.9) } 60% { opacity: 1; transform: translateY(-3px) scale(1.03) } 100% { opacity: 1; transform: none } }
        @keyframes wrLdHop { 0%, 100% { transform: translateY(0) rotate(-8deg) } 40% { transform: translateY(-16px) rotate(6deg) } 60% { transform: translateY(-16px) rotate(6deg) } }
        @keyframes wrLdShadow { 0%, 100% { transform: scaleX(1); opacity: .25 } 50% { transform: scaleX(.6); opacity: .12 } }
        @keyframes wrLdBar { 0% { transform: translateX(-110%) } 100% { transform: translateX(310%) } }
        @keyframes wrLdDot { 0%, 80%, 100% { opacity: .25 } 40% { opacity: 1 } }
        @media (prefers-reduced-motion: reduce) { .wr-ld { animation: none !important; } }
      `}</style>

      <div
        className="absolute inset-0 flex flex-col items-center justify-center px-8 overflow-hidden"
        style={{
          paddingBottom: 90,
          background: '#FFE08A',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          animation: 'wrLdFade 0.2s ease ' + delayMs + 'ms both',
        }}
      >
        {/* Big faded "&" in the background */}
        <img src="/brand/ampersand.png" alt="" aria-hidden="true" className="pointer-events-none select-none absolute -right-16 -bottom-10 w-72 opacity-[0.12] rotate-12" />

        {/* Hopping "&" sticker */}
        <div className="wr-ld relative flex flex-col items-center" style={{ animation: 'wrLdPop .6s cubic-bezier(.22,1,.36,1) both' }}>
          <img src="/brand/ampersand.png" alt="" aria-hidden="true" className="wr-ld w-16 h-auto" style={{ animation: 'wrLdHop 1.1s ease-in-out .5s infinite' }} />
          <span aria-hidden className="wr-ld block rounded-full bg-[#1C1916]" style={{ width: 44, height: 6, marginTop: 8, animation: 'wrLdShadow 1.1s ease-in-out .5s infinite' }} />
        </div>

        {/* Logo */}
        <div className="wr-ld relative" style={{ marginTop: 18, animation: 'wrLdPop .6s cubic-bezier(.22,1,.36,1) .1s both' }}>
          <Logo height={40} />
        </div>

        {/* What is happening, in words */}
        <p className="wr-ld relative flex items-center" style={{ marginTop: 18, fontSize: 15, fontWeight: 800, color: '#1C1916', animation: 'wrLdFade .4s ease .15s both' }}>
          {text}
          <span aria-hidden className="inline-flex" style={{ marginLeft: 2 }}>
            {[0, 1, 2].map(i => (
              <span key={i} className="wr-ld" style={{ animation: 'wrLdDot 1.2s ease-in-out ' + i * 0.2 + 's infinite' }}>.</span>
            ))}
          </span>
        </p>
        <p className="wr-ld relative" style={{ marginTop: 4, fontSize: 12, fontWeight: 600, color: '#1C1916', opacity: 0.75, animation: 'wrLdFade .4s ease .3s both' }}>
          Every book deserves a second chapter
        </p>

        {/* Progress bar: a small sticker */}
        <div className="relative overflow-hidden rounded-full bg-white" style={{ marginTop: 20, width: 150, height: 12, border: '2px solid #1C1916', boxShadow: '2px 3px 0 #1C1916' }}>
          <div className="wr-ld h-full rounded-full" style={{ width: '34%', background: '#FD6830', animation: 'wrLdBar 1.1s ease-in-out infinite' }} />
        </div>
      </div>
    </div>
  )
}
