import { Suspense } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  AlertCircle,
  Database,
  KeyRound,
  ShieldCheck,
  ArrowRight,
  Wallet,
} from 'lucide-react'
import { isSupabaseConfigured } from '@/lib/supabase/env'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function SetupStatusCard() {
  const configured = isSupabaseConfigured()

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            {configured ? (
              <CheckCircle2 className="size-4 text-green-600" />
            ) : (
              <AlertCircle className="size-4 text-amber-500" />
            )}
            {configured
              ? 'Environment Variables Supabase Terdeteksi'
              : 'Menunggu Konfigurasi .env.local'}
          </CardTitle>
          <Badge variant="outline">
            {configured ? 'Siap Digunakan' : 'Belum Terhubung'}
          </Badge>
        </div>
        <CardDescription>
          {configured
            ? 'URL dan Anon Key Supabase sudah terpasang. Pastikan script SQL migrasi sudah dijalankan, lalu masuk ke aplikasi.'
            : 'Buat file .env.local di root folder project dan isi dengan URL serta Anon Key dari dashboard Supabase Anda.'}
        </CardDescription>
      </CardHeader>
      {configured && (
        <CardContent>
          <Button asChild size="sm">
            <Link href="/login">
              Buka Halaman Login
              <ArrowRight />
            </Link>
          </Button>
        </CardContent>
      )}
    </Card>
  )
}

export default function SetupPage() {
  return (
    <div className="bg-muted/40 min-h-svh px-4 py-12">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-medium text-sm mb-3">
            <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
              <Wallet className="size-4" />
            </div>
            <span>KasFlow Kelas</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Konfigurasi Database Supabase
          </h1>
          <p className="text-sm text-muted-foreground">
            Ikuti 3 langkah berikut untuk mengaktifkan autentikasi anggota,
            penyimpanan bukti pembayaran, dan buku besar kas transparan.
          </p>
        </div>

        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          <SetupStatusCard />
        </Suspense>

        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <KeyRound className="size-4 text-muted-foreground" />
                1. Buat file <code className="bg-muted rounded px-1.5 py-0.5 text-xs font-mono">.env.local</code>
              </CardTitle>
              <CardDescription>
                Salin kredensial dari Supabase Dashboard &rarr; Project Settings &rarr; API, lalu jalankan ulang <code className="bg-muted rounded px-1 py-0.5 font-mono text-xs">pnpm dev</code>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="bg-muted overflow-x-auto rounded-lg border p-3.5 text-xs font-mono leading-relaxed">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`}
              </pre>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Database className="size-4 text-muted-foreground" />
                2. Jalankan SQL Schema di Supabase SQL Editor
              </CardTitle>
              <CardDescription>
                Salin seluruh isi file{' '}
                <code className="bg-muted rounded px-1.5 py-0.5 font-mono text-xs">
                  supabase/migrations/20261204_kasflow_complete_schema.sql
                </code>{' '}
                ke SQL Editor di Supabase dan klik Run.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="size-4 text-muted-foreground" />
                3. Daftar Akun Pertama sebagai Bendahara
              </CardTitle>
              <CardDescription>
                Nonaktifkan opsi Confirm email pada menu Authentication &rarr; Providers &rarr; Email agar teman sekelas mudah mendaftar. Akun pertama otomatis ditetapkan sebagai Bendahara.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    </div>
  )
}
