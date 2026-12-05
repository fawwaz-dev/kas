import { Suspense } from 'react'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { isStaffRole } from '@/lib/utils'
import { AppShellFrame, SidebarContentList } from '@/components/sidebar-nav'
import { Skeleton } from '@/components/ui/skeleton'

async function SidebarServerSlot() {
  const profile = await requireProfile()
  const supabase = await createClient()

  const { data: settings } = await supabase
    .from('class_settings')
    .select('class_name')
    .eq('id', 1)
    .maybeSingle()

  let pendingAdminCount = 0
  if (isStaffRole(profile.role)) {
    const [{ count: pendingIncome }, { count: pendingExpense }] =
      await Promise.all([
        supabase
          .from('income_submissions')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'pending'),
        supabase
          .from('expense_requests')
          .select('*', { count: 'exact', head: true })
          .in('status', ['pending', 'receipt_uploaded']),
      ])

    pendingAdminCount = (pendingIncome ?? 0) + (pendingExpense ?? 0)
  }

  return (
    <SidebarContentList
      profile={profile}
      classNameTitle={settings?.class_name || 'KasFlow Kelas'}
      pendingAdminCount={pendingAdminCount}
    />
  )
}

function SidebarSkeleton() {
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <Skeleton className="h-7 w-36" />
      <Skeleton className="h-8 w-full" />
      <div className="pt-3 space-y-1.5">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </div>
  )
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={<div className="bg-sidebar min-h-svh" />}>
      <AppShellFrame
        sidebarSlot={
          <Suspense fallback={<SidebarSkeleton />}>
            <SidebarServerSlot />
          </Suspense>
        }
      >
        {children}
      </AppShellFrame>
    </Suspense>
  )
}
