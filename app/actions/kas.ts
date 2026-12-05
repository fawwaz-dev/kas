'use server'

import { revalidatePath } from 'next/cache'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { IncomeCategory, PaymentMethod } from '@/lib/types'
import { isBillableRole, isStaffRole } from '@/lib/utils'

export async function submitIncomeAction(input: {
  billingPeriodId: string | null
  category: IncomeCategory
  paymentMethod: PaymentMethod
  amount: number
  notes: string
  proofUrl: string
}): Promise<{ error?: string; success?: string }> {
  const profile = await requireProfile()

  if (!isBillableRole(profile.role)) {
    return {
      error:
        'Akun Admin merupakan bagian dari sistem dan tidak dikenakan kewajiban membayar kas.',
    }
  }

  const supabase = await createClient()

  if (!input.proofUrl) {
    return { error: 'Bukti pembayaran wajib diunggah.' }
  }

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { error: 'Nominal pembayaran harus lebih dari Rp 0.' }
  }

  if (input.category === 'kas_rutin' && input.billingPeriodId) {
    const { data: existing } = await supabase
      .from('income_submissions')
      .select('id, status')
      .eq('user_id', profile.id)
      .eq('billing_period_id', input.billingPeriodId)
      .in('status', ['pending', 'approved'])
      .maybeSingle()

    if (existing) {
      return {
        error:
          existing.status === 'approved'
            ? 'Anda sudah tercatat LUNAS pada periode kas ini.'
            : 'Anda sudah mengirim bukti bayar untuk periode ini dan sedang menunggu verifikasi Bendahara.',
      }
    }
  }

  const { error } = await supabase.from('income_submissions').insert({
    user_id: profile.id,
    billing_period_id:
      input.category === 'kas_rutin' ? input.billingPeriodId : null,
    category: input.category,
    payment_method: input.paymentMethod,
    amount: input.amount,
    notes: input.notes.trim() || null,
    proof_url: input.proofUrl,
    status: 'pending',
  })

  if (error) {
    return { error: `Gagal menyimpan pembayaran: ${error.message}` }
  }

  revalidatePath('/', 'layout')
  return {
    success:
      'Bukti pembayaran berhasil dikirim! Menunggu verifikasi dari Bendahara.',
  }
}

export async function createExpenseRequestAction(input: {
  title: string
  category: string
  amount: number
  targetAccount: string
  description: string
}): Promise<{ error?: string; success?: string }> {
  const profile = await requireProfile()
  const supabase = await createClient()

  const title = input.title.trim()
  const description = input.description.trim()

  if (!title || !description) {
    return { error: 'Judul keperluan dan rincian pengajuan wajib diisi.' }
  }

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { error: 'Estimasi nominal harus lebih dari Rp 0.' }
  }

  const { error } = await supabase.from('expense_requests').insert({
    requested_by: profile.id,
    title,
    category: input.category.trim() || 'Operasional Kelas',
    amount: input.amount,
    target_account: input.targetAccount.trim() || null,
    description,
    status: 'pending',
  })

  if (error) {
    return { error: `Gagal membuat pengajuan: ${error.message}` }
  }

  revalidatePath('/', 'layout')
  return {
    success:
      'Pengajuan dana berhasil dikirim! Setelah disetujui Bendahara, Anda wajib mengunggah nota/struk belanja.',
  }
}

export async function uploadExpenseReceiptAction(input: {
  requestId: string
  receiptUrl: string
  realizedAmount: number
  completionNotes: string
}): Promise<{ error?: string; success?: string }> {
  const profile = await requireProfile()
  const supabase = await createClient()

  if (!input.receiptUrl) {
    return { error: 'Foto nota/struk belanja wajib diunggah.' }
  }

  if (!Number.isFinite(input.realizedAmount) || input.realizedAmount <= 0) {
    return { error: 'Nominal realisasi sesuai nota harus lebih dari Rp 0.' }
  }

  const { data: reqRow, error: fetchErr } = await supabase
    .from('expense_requests')
    .select('*')
    .eq('id', input.requestId)
    .maybeSingle()

  if (fetchErr || !reqRow) {
    return { error: 'Data pengajuan tidak ditemukan.' }
  }

  const isOwner = reqRow.requested_by === profile.id
  const isStaff = isStaffRole(profile.role)

  if (!isOwner && !isStaff) {
    return {
      error: 'Hanya pemohon pengajuan atau Bendahara yang dapat mengunggah nota.',
    }
  }

  if (!['approved', 'receipt_uploaded'].includes(reqRow.status)) {
    return {
      error: 'Pengajuan ini belum berstatus disetujui untuk unggah nota.',
    }
  }

  const nowIso = new Date().toISOString()

  // Jika Bendahara/Admin langsung yang mengunggah nota, langsung selesaikan & catat ke buku kas
  if (isStaff) {
    const { error } = await supabase
      .from('expense_requests')
      .update({
        receipt_url: input.receiptUrl,
        realized_amount: input.realizedAmount,
        completion_notes: input.completionNotes.trim() || null,
        receipt_uploaded_at: nowIso,
        status: 'completed',
        completed_at: nowIso,
        completed_by: profile.id,
      })
      .eq('id', input.requestId)

    if (error) {
      return { error: `Gagal menyimpan nota: ${error.message}` }
    }

    revalidatePath('/', 'layout')
    return {
      success:
        'Nota berhasil diunggah dan pengeluaran otomatis tercatat ke Buku Besar Kas!',
    }
  }

  // Jika anggota pemohon yang mengunggah nota -> status 'receipt_uploaded' menunggu konfirmasi akhir Bendahara
  const { error } = await supabase
    .from('expense_requests')
    .update({
      receipt_url: input.receiptUrl,
      realized_amount: input.realizedAmount,
      completion_notes: input.completionNotes.trim() || null,
      receipt_uploaded_at: nowIso,
      status: 'receipt_uploaded',
    })
    .eq('id', input.requestId)

  if (error) {
    return { error: `Gagal mengunggah nota: ${error.message}` }
  }

  revalidatePath('/', 'layout')
  return {
    success:
      'Nota/struk belanja berhasil diunggah! Menunggu konfirmasi akhir Bendahara untuk dicatat ke Buku Kas.',
  }
}
