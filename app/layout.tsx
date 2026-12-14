import { ClerkProvider } from '@clerk/nextjs'
import Script from 'next/script'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Analytics } from '@vercel/analytics/react'
import { Suspense } from 'react'
import GlassNav from '@/components/GlassNav'
import DesktopNav from '@/components/DesktopNav'

const APP_URL = 'https://wrapandread.in'

// Phone status-bar colour, and notch spacing (used by the bottom bar and headers)
export const viewport: Viewport = {
  themeColor: '#FFE08A',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: 'wrap&read (Wrap and Read) — Buy & Sell Second-Hand Books in Chandigarh',
    template: '%s | wrap&read Chandigarh',
  },
  description: 'wrap&read (Wrap and Read) is the Tricity\'s used school book exchange. Buy and sell second-hand textbooks, novels, notebooks and stationery from students near you in Chandigarh, Mohali and Panchkula. Free to list.',
  keywords: [
    'buy books Chandigarh', 'sell books Chandigarh', 'second hand books Chandigarh',
    'used textbooks Chandigarh', 'NCERT books Chandigarh', 'second hand books Mohali',
    'buy sell books Panchkula', 'student marketplace Chandigarh', 'school books Chandigarh',
    'cheap books Chandigarh', 'wrap&read', 'wrap and read', 'wrapandread', 'wrap n read', 'second hand school books Chandigarh', 'old books buy sell Chandigarh', 'used books Chandigarh', 'Pageplus', 'BuddyBooks', 'Bedi Book Store', 'Sector 40 Chandigarh books',
    'DPS books Chandigarh', 'Shivalik Public School books', 'JEE books Chandigarh',
    'NEET books Chandigarh', 'school kit Chandigarh', 'notebook stationery Chandigarh',
  ],
  authors: [{ name: 'wrap&read', url: APP_URL }],
  creator: 'Bedi Book Store',
  publisher: 'wrap&read',
  applicationName: 'wrap&read',
  appleWebApp: {
    capable: true,
    title: 'wrap&read',
    statusBarStyle: 'default',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: APP_URL,
    siteName: 'wrap&read',
    title: 'wrap&read — Buy & Sell Second-Hand Books in Chandigarh',
    description: 'Student marketplace for second-hand books, notebooks and stationery in Chandigarh Tricity. Save up to 60% on school and college books.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'wrap&read — Buy & Sell Second-Hand Books in Chandigarh',
    description: 'Student marketplace for second-hand books in Chandigarh Tricity. Free to list, no commission.',
  },
  // The manifest comes from app/manifest.ts, which Next adds by itself
  icons: {
    icon: [{ url: '/icons/icon-192.png?v=3', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/icons/icon-180.png?v=3', sizes: '180x180', type: 'image/png' }],
  },
  // './' means: each page's canonical is its own address (the home page is /, the marketplace is /marketplace ...)
  alternates: {
    canonical: './',
  },
}

// wrap&read look for the sign-in and sign-up boxes (pop-up and pages)
const clerkAppearance = {
  variables: {
    colorPrimary: '#FD6830',
    colorText: '#1C1916',
    colorTextSecondary: '#5E5650',
    colorBackground: '#FFFFFF',
    colorInputBackground: '#FFF7F2',
    colorInputText: '#1C1916',
    colorDanger: '#C94A17',
    colorSuccess: '#2E8B57',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '15px',
    borderRadius: '16px',
  },
  elements: {
    modalBackdrop: { background: 'rgba(30,27,25,0.45)' },
    card: { borderRadius: '22px', border: '2px solid #1C1916', boxShadow: '3px 4px 0 #1C1916' },
    headerTitle: { fontSize: '20px', fontWeight: 700, color: '#1C1916' },
    headerSubtitle: { fontSize: '14px', color: '#5E5650' },
    socialButtonsBlockButton: { borderRadius: '9999px', height: '46px', border: '1.5px solid #1C1916 !important', boxShadow: '1.5px 2px 0 #1C1916 !important' },
    socialButtonsBlockButtonText: { fontWeight: 600 },
    dividerLine: { background: 'rgba(28,25,22,0.18)' },
    dividerText: { color: '#9A908A', fontSize: '13px' },
    formFieldLabel: { fontSize: '13px', fontWeight: 600, color: '#1C1916' },
    formFieldInput: { borderRadius: '9999px', height: '46px', border: '1.5px solid #1C1916 !important', boxShadow: 'none !important' },
    formButtonPrimary: {
      borderRadius: '9999px',
      height: '46px',
      fontSize: '15px',
      fontWeight: 700,
      backgroundColor: '#FD6830',
      color: '#1C1916',
      border: '2px solid #1C1916',
      boxShadow: '2px 3px 0 #1C1916',
      textTransform: 'none',
    },
    buttonArrowIcon: { display: 'none' },
    footerActionLink: { color: '#C94A17', fontWeight: 600 },
    footerActionText: { color: '#5E5650' },
    identityPreviewEditButton: { color: '#C94A17' },
    formResendCodeLink: { color: '#C94A17', fontWeight: 600 },
  },
} as const

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      <html lang="en" suppressHydrationWarning>
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Newsreader:ital,opsz,wght@0,6..72,200..800;1,6..72,200..800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&family=Rubik:wght@700;900&display=swap"
          />
          <link
            rel="stylesheet"
            href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
          />
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
          />
          {/* Hide icon words (menu_book ...) until the icon font is ready; 3s fallback so icons never stay hidden */}
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){var d=document.documentElement;d.classList.add('icons-loading');var done=function(){d.classList.remove('icons-loading')};setTimeout(done,3000);try{document.fonts.load('24px "Material Symbols Outlined"','menu_book').then(done,done)}catch(e){done()}})()`,
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'LocalBusiness',
                name: 'wrap&read — Bedi Book Store',
                alternateName: ['wrap and read', 'wrapandread', 'Wrap & Read', 'Bedi Book Store'],
                description: 'Student marketplace for buying and selling second-hand books, notebooks and stationery in Chandigarh.',
                url: APP_URL,
                telephone: '+918872235738',
                address: {
                  '@type': 'PostalAddress',
                  streetAddress: 'Sector 40-C',
                  addressLocality: 'Chandigarh',
                  addressRegion: 'Punjab',
                  postalCode: '160036',
                  addressCountry: 'IN',
                },
                geo: {
                  '@type': 'GeoCoordinates',
                  latitude: 30.7046,
                  longitude: 76.7179,
                },
                openingHoursSpecification: [
                  { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], opens: '09:00', closes: '19:00' },
                  { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday'], opens: '10:00', closes: '17:00' },
                ],
                sameAs: [`https://wa.me/918872235738`, 'https://www.instagram.com/wrapandread'],
                priceRange: '₹',
                currenciesAccepted: 'INR',
                paymentAccepted: 'Cash, UPI, Credit Card',
              }),
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'WebSite',
                name: 'wrap&read',
                alternateName: ['wrap and read', 'wrapandread', 'Wrap & Read'],
                url: APP_URL,
                potentialAction: {
                  '@type': 'SearchAction',
                  target: { '@type': 'EntryPoint', urlTemplate: `${APP_URL}/marketplace?q={search_term_string}` },
                  'query-input': 'required name=search_term_string',
                },
              }),
            }}
          />
        </head>
        <body>
          {/* Desktop top bar (lg+ only, sticky in the page flow); hides itself on admin and sign-in/up */}
          <Suspense fallback={null}><DesktopNav /></Suspense>
          {children}
          <GlassNav />
          <Analytics />
          <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
        </body>
      </html>
    </ClerkProvider>
  )
}