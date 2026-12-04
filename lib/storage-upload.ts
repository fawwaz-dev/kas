'use client'

import { createClient } from '@/lib/supabase/client'

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export async function uploadProofFile(
  file: File,
  userId: string,
  folder: 'income' | 'receipts' | 'qris'
): Promise<{ publicUrl?: string; error?: string }> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return {
      error: 'Format file harus berupa gambar (JPG, PNG, WEBP) atau PDF.',
    }
  }

  if (file.size > MAX_SIZE_BYTES) {
    return {
      error: 'Ukuran file maksimal 5 MB. Silakan kompres gambar terlebih dahulu.',
    }
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const safeName = file.name
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9-_]/g, '-')
    .slice(0, 40)

  const filePath = `${userId}/${folder}/${Date.now()}-${safeName}.${ext}`

  const supabase = createClient()
  const { error: uploadError } = await supabase.storage
    .from('kas-proofs')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) {
    return {
      error: `Gagal mengunggah file ke Storage: ${uploadError.message}. Pastikan script SQL migrasi (bucket kas-proofs) sudah dijalankan.`,
    }
  }

  const { data } = supabase.storage.from('kas-proofs').getPublicUrl(filePath)
  return { publicUrl: data.publicUrl }
}
