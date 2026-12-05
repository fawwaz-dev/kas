import { Suspense } from 'react'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { isStaffRole } from '@/lib/utils'
import type { ExpenseRequest, Transaction } from '@/lib/types'
import { Skeleton } from '@/components/ui/skeleton'
import { PengajuanClient } from '@/components/pengajuan-client'

async function PengajuanContent() {
  const profile = await requireProfile()
  const supabase = await createClient()

  const [{ data: requests }, { data: transactionsData }] = await Promise.all([
    supabase
      .from('expense_requests')
      .select(
        '*, requester:profiles!expense_requests_requested_by_fkey(id, full_name, nim, email)'
      )
      .order('created_at', { ascending: false }),
    supabase.from('transactions').select('amount, type'),
  ])

  const txs = (transactionsData as Pick<Transaction, 'amount' | 'type'>[] | null) ?? []
  const currentBalance = txs.reduce(
    (acc, t) =>
      t.type === 'income' ? acc + Number(t.amount) : acc - Number(t.amount),
    0
  )

  const expenseList = (requests as ExpenseRequest[] | null) ?? []
  const reservedAmount = expenseList
    .filter((r) => r.status === 'approved' || r.status === 'receipt_uploaded')
    .reduce((sum, r) => sum + Number(r.realized_amount ?? r.amount), 0)

  return (
    <div className="space-y-8">
      <PengajuanClient
        currentUserId={profile.id}
        isAdmin={isStaffRole(profile.role)}
        requests={expenseList}
        currentBalance={currentBalance}
        reservedAmount={reservedAmount}
      />
    </div>
  )
}

export default function PengajuanPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8">
          <Skeleton className="h-14 w-72" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <PengajuanContent />
    </Suspense>
  )
}
