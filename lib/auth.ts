import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/env'
import type { Profile } from '@/lib/types'

export async function requireProfile(): Promise<Profile> {
  if (!isSupabaseConfigured()) {
    redirect('/setup')
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (profile) {
    return profile as Profile
  }

  // Fallback jika akun dibuat sebelum trigger dijalankan
  return {
    id: user.id,
    email: user.email ?? '',
    full_name:
      (user.user_metadata?.full_name as string | undefined) ??
      user.email?.split('@')[0] ??
      'Anggota Kelas',
    nim: (user.user_metadata?.nim as string | undefined) ?? null,
    role: 'member',
    created_at: user.created_at,
  }
}

export async function requireAdmin(): Promise<Profile> {
  const profile = await requireProfile()
  if (profile.role !== 'admin') {
    redirect('/')
  }
  return profile
}
