import { Suspense } from 'react'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { BillingPeriod, ClassSettings, IncomeSubmission } from '@/lib/types'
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Bayar Kas &amp; Upload Bukti
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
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
        <div className="space-y-5">
          <Skeleton className="h-14 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <BayarContent searchParams={searchParams} />
    </Suspense>
  )
}
