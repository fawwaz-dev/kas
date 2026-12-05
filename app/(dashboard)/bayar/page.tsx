import { Suspense } from 'react'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { isBillableRole } from '@/lib/utils'
import type { BillingPeriod, ClassSettings, IncomeSubmission } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { BayarForm } from '@/components/bayar-form'

async function BayarContent({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  const [profile, resolvedParams] = await Promise.all([
    requireProfile(),
    searchParams,
  ])

  if (!isBillableRole(profile.role)) {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-[1.4375rem] leading-[1.25] font-semibold tracking-[-0.025em]">
            Bayar Kas &amp; Upload Bukti
          </h2>
          <p className="text-muted-foreground mt-1.5 text-sm leading-[1.618]">
            Kewajiban pembayaran iuran kas hanya berlaku bagi Anggota dan
            Bendahara.
          </p>
        </div>

        <Card className="py-14 text-center">
          <CardContent className="flex flex-col items-center">
            <div className="bg-muted text-muted-foreground mb-3 flex size-10 items-center justify-center rounded-lg border">
              <ShieldCheck className="size-5" />
            </div>
            <h3 className="text-base font-semibold">
              Akun Admin Sistem Tidak Perlu Membayar Kas
            </h3>
            <p className="text-muted-foreground mt-1.5 max-w-md text-sm leading-[1.6]">
              Peran Admin adalah pengelola sistem dan tidak dihitung dalam
              daftar wajib iuran kelas. Anda dapat memantau ceklis pembayaran
              anggota atau membuka Panel Admin.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Button variant="outline" asChild>
                <Link href="/iuran">Lihat Ceklis Kelas</Link>
              </Button>
              <Button asChild>
                <Link href="/admin">Buka Panel Admin</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const supabase = await createClient()

  const [{ data: settings }, { data: activePeriods }, { data: mySubmissions }] =
    await Promise.all([
      supabase.from('class_settings').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('billing_periods')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabase
        .from('income_submissions')
        .select('*, billing_periods(id, name, amount, period_type)')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false }),
    ])

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-[1.4375rem] leading-[1.25] font-semibold tracking-[-0.025em]">
          Bayar Kas &amp; Upload Bukti
        </h2>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.618]">
          Kirim bukti pembayaran kas rutin atau pemasukan lainnya tanpa perlu isi
          Google Form berulang kali.
        </p>
      </div>

      <BayarForm
        userId={profile.id}
        settings={(settings as ClassSettings | null) ?? null}
        activePeriods={(activePeriods as BillingPeriod[] | null) ?? []}
        mySubmissions={(mySubmissions as IncomeSubmission[] | null) ?? []}
        initialPeriodId={resolvedParams.period}
      />
    </div>
  )
}

export default function BayarPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-8">
          <Skeleton className="h-14 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <BayarContent searchParams={searchParams} />
    </Suspense>
  )
}
