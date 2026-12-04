import { Suspense } from 'react'
import Link from 'next/link'
import {
  TrendingUp,
  TrendingDown,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  CreditCard,
  ArrowUpRight,
} from 'lucide-react'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { formatRupiah } from '@/lib/utils'
import type { ClassSettings, Transaction } from '@/lib/types'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { LedgerTable } from '@/components/ledger-table'
import { CopyButton } from '@/components/copy-button'
import { ProofViewerButton } from '@/components/proof-viewer-modal'

async function DashboardContent() {
  const profile = await requireProfile()
  const supabase = await createClient()

  const [
    { data: settingsData },
    { data: transactionsData },
    { data: activePeriods },
    { data: mySubmissions },
    { data: activeDisbursements },
  ] = await Promise.all([
    supabase.from('class_settings').select('*').eq('id', 1).maybeSingle(),
    supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('billing_periods')
      .select('id, name, amount, due_date')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('income_submissions')
      .select('billing_period_id, status')
      .eq('user_id', profile.id)
      .in('status', ['approved', 'pending']),
    supabase
      .from('expense_requests')
      .select('id, title, amount, status')
      .in('status', ['approved', 'receipt_uploaded']),
  ])

  const settings = (settingsData as ClassSettings | null) ?? null
  const transactions = (transactionsData as Transaction[] | null) ?? []

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const currentBalance = totalIncome - totalExpense

  const pendingDisbursementTotal = (activeDisbursements ?? []).reduce(
    (sum, r) => sum + Number(r.amount),
    0
  )

  const paidOrPendingPeriodIds = new Set(
    (mySubmissions ?? [])
      .map((s) => s.billing_period_id)
      .filter((id): id is string => Boolean(id))
  )

  const unpaidActivePeriods = (activePeriods ?? []).filter(
    (p) => !paidOrPendingPeriodIds.has(p.id)
  )
  const unpaidTotal = unpaidActivePeriods.reduce(
    (sum, p) => sum + Number(p.amount),
    0
  )

  return (
    <div className="space-y-6">
      {/* Top Page Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {settings?.class_name || 'KasFlow Kelas'}
          </h2>
          <p className="text-muted-foreground text-sm">
            {settings?.class_subtitle ||
              'Transparansi kas real-time, bukti pembayaran, dan realisasi anggaran kelas.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/pengajuan">
              <FileSpreadsheet />
              Ajukan Dana
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/bayar">
              <Upload />
              Upload Bukti Kas
            </Link>
          </Button>
        </div>
      </div>

      {/* SectionCards (exact shadcn dashboard-01 anatomy) */}
      <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs sm:grid-cols-2 xl:grid-cols-4">
        <Card className="@container/card gap-3 py-5">
          <CardHeader>
            <CardDescription>Saldo Kas Tersedia</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums tracking-tight">
              {formatRupiah(currentBalance)}
            </CardTitle>
            <CardAction>
              <Badge variant="outline">
                <CheckCircle2 className="size-3" />
                Aktif
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 text-xs">
            <div className="line-clamp-1 font-medium">
              Selisih bersih mutasi masuk &amp; keluar
            </div>
            <div className="text-muted-foreground">
              {pendingDisbursementTotal > 0
                ? `${formatRupiah(pendingDisbursementTotal)} sedang cair menunggu nota`
                : 'Sesuai buku besar terverifikasi'}
            </div>
          </CardFooter>
        </Card>

        <Card className="@container/card gap-3 py-5">
          <CardHeader>
            <CardDescription>Total Kas Masuk</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums tracking-tight">
              {formatRupiah(totalIncome)}
            </CardTitle>
            <CardAction>
              <Badge variant="outline">
                <TrendingUp className="size-3" />
                Masuk
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 text-xs">
            <div className="line-clamp-1 font-medium">
              Pemasukan kas telah diverifikasi
            </div>
            <div className="text-muted-foreground">
              Iuran rutin, donasi, &amp; sisa kegiatan
            </div>
          </CardFooter>
        </Card>

        <Card className="@container/card gap-3 py-5">
          <CardHeader>
            <CardDescription>Total Kas Keluar</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums tracking-tight">
              {formatRupiah(totalExpense)}
            </CardTitle>
            <CardAction>
              <Badge variant="outline">
                <TrendingDown className="size-3" />
                Keluar
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 text-xs">
            <div className="line-clamp-1 font-medium">
              Pengeluaran resmi berlampir nota
            </div>
            <div className="text-muted-foreground">
              {(activeDisbursements ?? []).length} pengajuan aktif menunggu nota
            </div>
          </CardFooter>
        </Card>

        <Card className="@container/card gap-3 py-5">
          <CardHeader>
            <CardDescription>Status Iuran Anda</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums tracking-tight">
              {unpaidActivePeriods.length === 0
                ? 'Lunas'
                : formatRupiah(unpaidTotal)}
            </CardTitle>
            <CardAction>
              <Badge variant="outline">
                {unpaidActivePeriods.length === 0 ? (
                  <>
                    <CheckCircle2 className="fill-green-500 text-white dark:fill-green-400 dark:text-zinc-950" />
                    Aman
                  </>
                ) : (
                  <>
                    <Clock className="size-3 text-amber-500" />
                    {unpaidActivePeriods.length} Periode
                  </>
                )}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 text-xs">
            {unpaidActivePeriods.length === 0 ? (
              <>
                <div className="line-clamp-1 font-medium">
                  Seluruh periode aktif lunas
                </div>
                <div className="text-muted-foreground">
                  Terima kasih atas ketepatan pembayarannya
                </div>
              </>
            ) : (
              <>
                <Link
                  href={`/bayar?period=${unpaidActivePeriods[0].id}`}
                  className="inline-flex items-center gap-1 font-medium hover:underline"
                >
                  Bayar tagihan periode aktif
                  <ArrowUpRight className="size-3.5" />
                </Link>
                <div className="text-muted-foreground">
                  Klik untuk unggah bukti transfer
                </div>
              </>
            )}
          </CardFooter>
        </Card>
      </div>

      {/* Compact Bank / Payment Info Bar */}
      <Card className="py-4">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg border">
              <CreditCard className="text-muted-foreground size-4" />
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground text-xs block">
                Rekening Tujuan Pembayaran Kas
              </span>
              {settings?.account_number ? (
                <p className="font-medium">
                  {settings.bank_name} &bull;{' '}
                  <span className="font-mono">{settings.account_number}</span>
                  {settings.account_holder ? (
                    <span className="text-muted-foreground font-normal">
                      {' '}
                      (a.n. {settings.account_holder})
                    </span>
                  ) : null}
                </p>
              ) : (
                <p className="text-muted-foreground text-xs">
                  {profile.role === 'admin'
                    ? 'Nomor rekening atau QRIS belum diatur pada Panel Bendahara.'
                    : 'Informasi rekening kelas belum ditambahkan oleh Bendahara.'}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {settings?.account_number && (
              <CopyButton
                text={settings.account_number}
                label="Salin Rekening"
              />
            )}
            {settings?.qris_url && (
              <ProofViewerButton
                url={settings.qris_url}
                label="Lihat QRIS"
                title="QRIS Pembayaran Kas Kelas"
                compact
              />
            )}
            {profile.role === 'admin' && !settings?.account_number && (
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin?tab=settings">Atur Rekening</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Data Table Section (dashboard-01 style) */}
      <LedgerTable transactions={transactions} />
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-12 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-36 w-full" />
        ))}
      </div>
      <Skeleton className="h-80 w-full" />
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  )
}
