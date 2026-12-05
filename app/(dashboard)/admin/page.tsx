import { Suspense } from 'react'
import { requireStaff } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type {
  BillingPeriod,
  ClassSettings,
  ExpenseRequest,
  IncomeSubmission,
  Profile,
} from '@/lib/types'
import { Skeleton } from '@/components/ui/skeleton'
import { AdminPanel } from '@/components/admin-panel'

async function AdminContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const [adminProfile, resolvedParams] = await Promise.all([
    requireStaff(),
    searchParams,
  ])
  const supabase = await createClient()

  const [
    { data: submissions },
    { data: expenses },
    { data: periods },
    { data: settings },
    { data: members },
  ] = await Promise.all([
    supabase
      .from('income_submissions')
      .select(
        '*, profiles!income_submissions_user_id_fkey(id, full_name, nim, email), billing_periods(id, name, amount, period_type)'
      )
      .order('created_at', { ascending: false }),
    supabase
      .from('expense_requests')
      .select(
        '*, requester:profiles!expense_requests_requested_by_fkey(id, full_name, nim, email)'
      )
      .order('created_at', { ascending: false }),
    supabase
      .from('billing_periods')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase.from('class_settings').select('*').eq('id', 1).maybeSingle(),
    supabase
      .from('profiles')
      .select('*')
      .order('role', { ascending: true })
      .order('full_name', { ascending: true }),
  ])

  const sortedSubmissions = (
    (submissions as IncomeSubmission[] | null) ?? []
  ).sort((a, b) => {
    const order = { pending: 0, approved: 1, rejected: 2 }
    const diff = (order[a.status] ?? 3) - (order[b.status] ?? 3)
    if (diff !== 0) return diff
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })

  const sortedExpenses = ((expenses as ExpenseRequest[] | null) ?? []).sort(
    (a, b) => {
      const order = {
        receipt_uploaded: 0,
        pending: 1,
        approved: 2,
        completed: 3,
        rejected: 4,
      }
      const diff = (order[a.status] ?? 5) - (order[b.status] ?? 5)
      if (diff !== 0) return diff
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    }
  )

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-[1.4375rem] leading-[1.25] font-semibold tracking-[-0.025em]">
          {adminProfile.role === 'admin'
            ? 'Panel Pengurus & Admin'
            : 'Panel Bendahara Kelas'}
        </h2>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.618]">
          {adminProfile.role === 'admin'
            ? 'Verifikasi kas, kelola periode tagihan, pengaturan kelas, serta manajemen Master Anggota.'
            : 'Verifikasi bukti transfer masuk, setujui pengajuan & nota belanja, serta kelola periode tagihan kas.'}
        </p>
      </div>

      <AdminPanel
        adminProfile={adminProfile}
        initialTab={resolvedParams.tab}
        submissions={sortedSubmissions}
        expenses={sortedExpenses}
        periods={(periods as BillingPeriod[] | null) ?? []}
        settings={(settings as ClassSettings | null) ?? null}
        members={(members as Profile[] | null) ?? []}
      />
    </div>
  )
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-8">
          <Skeleton className="h-14 w-72" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <AdminContent searchParams={searchParams} />
    </Suspense>
  )
}
