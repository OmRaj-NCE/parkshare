import type { Metadata, Viewport } from 'next'
import './globals.css'
import Navbar from '@/components/layout/Navbar'
import ServiceWorkerRegister from '@/components/pwa/ServiceWorkerRegister'

export const metadata: Metadata = {
  title: 'ParkShare — Your Space. Someone\'s Parking.',
  description: 'Peer-to-peer and commercial parking marketplace in Patna, Bihar.',
  applicationName: 'ParkShare',
  icons: {
    icon: '/icons/icon.svg',
    apple: '/icons/icon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ParkShare',
  },
}

export const viewport: Viewport = {
  themeColor: '#2f7bf6',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main>{children}</main>
        <ServiceWorkerRegister />
      </body>
    </html>
  )
}