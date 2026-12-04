import { Suspense } from 'react'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { ExpenseRequest } from '@/lib/types'
import { Skeleton } from '@/components/ui/skeleton'
import { PengajuanClient } from '@/components/pengajuan-client'

async function PengajuanContent() {
  const profile = await requireProfile()
  const supabase = await createClient()

  const { data: requests } = await supabase
    .from('expense_requests')
    .select(
      '*, requester:profiles!expense_requests_requested_by_fkey(id, full_name, nim, email)'
    )
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Pengajuan Pengeluaran &amp; Nota Belanja
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Alur transparan penggunaan kas kelas: anggota mengajukan kebutuhan &rarr;
          Bendahara menyetujui &rarr; wajib unggah nota belanja sebelum tercatat final.
        </p>
      </div>

      <PengajuanClient
        currentUserId={profile.id}
        isAdmin={profile.role === 'admin'}
        requests={(requests as ExpenseRequest[] | null) ?? []}
      />
    </div>
  )
}

export default function PengajuanPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <Skeleton className="h-14 w-72" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <PengajuanContent />
    </Suspense>
  )
}
