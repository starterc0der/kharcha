import { Geist, Space_Grotesk } from 'next/font/google'
import './globals.css'

const body = Geist({ subsets: ['latin'], variable: '--font-body' })
const display = Space_Grotesk({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-display' })

export const metadata = {
  title: 'kharcha',
  description: 'Personal daily spend tracker',
  appleWebApp: { capable: true, title: 'kharcha', statusBarStyle: 'black' },
}
export const viewport = { themeColor: '#0B0E14', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  )
}
