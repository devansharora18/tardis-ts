import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Tardis TS — one TSX file, two hosts',
  description:
    'A TSX-native UI framework: signals and a retained scene tree, rendered by a Rust core natively and by a DOM host on the web.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
