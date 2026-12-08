// Lets "Add to Home Screen" install kharcha as a full-screen app with the logo.
export default function manifest() {
  return {
    name: 'kharcha', short_name: 'kharcha', description: 'Personal daily spend tracker',
    start_url: '/', display: 'standalone', orientation: 'portrait',
    background_color: '#0B0E14', theme_color: '#0B0E14',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/logo.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  }
}
