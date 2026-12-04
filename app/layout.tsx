import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: 'KasFlow Kelas — Transparansi Kas & Upload Bukti Pembayaran',
  description:
    'Aplikasi pencatatan kas kelas transparan, upload bukti pembayaran pengganti Google Form, ceklis tagihan rutin, dan pengajuan pengeluaran lengkap dengan nota.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="id"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        {children}
        <Toaster richColors closeButton position="top-right" />
      </body>
    </html>
  )
}
