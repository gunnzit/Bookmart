import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'wrap&read — Buy & Sell Second-Hand Books in Chandigarh'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// wrap&read brand colours (from the brand book)
const YELLOW = '#FFE08A'
const ORANGE = '#FD6830'
const INK = '#1C1916'

export default async function Image() {
  // The stacked logo sits next to this file, so it ships with the image
  const logo = await fetch(new URL('./og-logo.png', import.meta.url)).then((r) => r.arrayBuffer())

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          alignItems: 'center',
          background: YELLOW,
          padding: '70px',
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Logo */}
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={logo as unknown as string} width={420} height={341} style={{ marginRight: '64px' }} />

        {/* Text */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{
            color: INK, fontSize: '60px', fontWeight: 800,
            lineHeight: 1.08, margin: '0 0 22px 0',
            display: 'flex', flexWrap: 'wrap',
          }}>
            Every book deserves a second chapter.
          </div>
          <div style={{
            color: INK, fontSize: '26px', lineHeight: 1.4,
            margin: '0 0 34px 0', display: 'flex',
          }}>
            School book sets &amp; pre-loved books in Chandigarh Tricity
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {['Free to list', 'No commission', 'Chandigarh Tricity'].map((tag, i) => (
              <div
                key={tag}
                style={{
                  background: i === 0 ? ORANGE : '#FFFFFF',
                  border: `4px solid ${INK}`,
                  borderRadius: '100px',
                  padding: '8px 20px',
                  color: INK, fontSize: '20px', fontWeight: 700,
                  display: 'flex',
                }}
              >
                {tag}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
