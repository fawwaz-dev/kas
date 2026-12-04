import { Suspense } from 'react'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { BillingPeriod, IncomeSubmission, Profile } from '@/lib/types'
import { Skeleton } from '@/components/ui/skeleton'
import { PaymentMatrix } from '@/components/payment-matrix'

async function IuranContent() {
  const profile = await requireProfile()
  const supabase = await createClient()

  const [{ data: periods }, { data: members }, { data: submissions }] =
    await Promise.all([
      supabase
        .from('billing_periods')
        .select('*')
        .order('is_active', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('*')
        .order('nim', { ascending: true, nullsFirst: false })
        .order('full_name', { ascending: true }),
      supabase
        .from('income_submissions')
        .select('id, user_id, billing_period_id, status, amount, created_at')
        .not('billing_period_id', 'is', null)
        .in('status', ['approved', 'pending']),
    ])

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-[1.4375rem] leading-[1.25] font-semibold tracking-[-0.025em]">
          Ceklis Kas Rutin
        </h2>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.618]">
          Status pembayaran iuran setiap anggota per periode tagihan.
        </p>
      </div>

      <PaymentMatrix
        periods={(periods as BillingPeriod[] | null) ?? []}
        members={(members as Profile[] | null) ?? []}
        submissions={
          (submissions as Pick<
            IncomeSubmission,
            'id' | 'user_id' | 'billing_period_id' | 'status' | 'amount' | 'created_at'
          >[] | null) ?? []
        }
        currentUserId={profile.id}
        isAdmin={profile.role === 'admin'}
      />
    </div>
  )
}

export default function IuranPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8">
          <Skeleton className="h-14 w-64" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <IuranContent />
    </Suspense>
  )
}
