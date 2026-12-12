import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'wrap&read — School Books & Pre-Loved Books',
    short_name: 'wrap&read',
    description: 'School book sets, stationery and a pre-loved book marketplace for Chandigarh, Mohali and Panchkula.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#FFE08A',
    theme_color: '#FFE08A',
    lang: 'en-IN',
    categories: ['shopping', 'education'],
    icons: [
      { src: '/icons/icon-192.png?v=3', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png?v=3', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-192.png?v=3', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon-maskable-512.png?v=3', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'School Sets', short_name: 'Sets', url: '/school-sets', icons: [{ src: '/icons/icon-192.png?v=3', sizes: '192x192', type: 'image/png' }] },
      { name: 'Marketplace', short_name: 'Market', url: '/marketplace', icons: [{ src: '/icons/icon-192.png?v=3', sizes: '192x192', type: 'image/png' }] },
      { name: 'Sell a book', short_name: 'Sell', url: '/sell', icons: [{ src: '/icons/icon-192.png?v=3', sizes: '192x192', type: 'image/png' }] },
    ],
  }
}