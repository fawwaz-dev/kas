import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatRupiah(amount: number | string | null | undefined): string {
  const numeric = typeof amount === 'string' ? Number(amount) : (amount ?? 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(numeric) ? numeric : 0)
}

export function formatDateId(
  dateStr: string | null | undefined,
  withTime = false
): string {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)
}

export function getInitials(nameOrEmail: string | null | undefined): string {
  if (!nameOrEmail) return 'AK'
  const cleaned = nameOrEmail.split('@')[0].trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

export const INCOME_CATEGORY_LABELS: Record<string, string> = {
  kas_rutin: 'Iuran Kas Rutin',
  donasi: 'Donasi / Sumbangan',
  sisa_kegiatan: 'Sisa Dana Kegiatan',
  lainnya: 'Pemasukan Lainnya',
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  qris: 'QRIS',
  transfer: 'Transfer Bank / E-Wallet',
  tunai: 'Tunai ke Bendahara',
}

export const PERIOD_TYPE_LABELS: Record<string, string> = {
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  event: 'Event / Agenda',
}
