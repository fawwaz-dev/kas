import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { ClassSettings, PaymentMethod, UserRole } from './types'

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
  kas_rutin: 'Kas Rutin',
  lainnya: 'Pemasukan Lainnya',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  transfer: 'Transfer Rekening / E-Wallet',
  qris: 'Scan QRIS',
  tunai: 'Tunai ke Bendahara',
}

const VALID_PAYMENT_METHODS: PaymentMethod[] = ['transfer', 'qris', 'tunai']

export function getEnabledPaymentMethods(
  settings: Pick<ClassSettings, 'enabled_payment_methods'> | null | undefined
): PaymentMethod[] {
  const raw = settings?.enabled_payment_methods
  if (!Array.isArray(raw) || raw.length === 0) {
    // Default non-tunai: hanya Transfer & QRIS
    return ['transfer', 'qris']
  }
  const filtered = VALID_PAYMENT_METHODS.filter((m) => raw.includes(m))
  return filtered.length > 0 ? filtered : ['transfer', 'qris']
}

export const PERIOD_TYPE_LABELS: Record<string, string> = {
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  event: 'Event / Agenda',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  bendahara: 'Bendahara',
  member: 'Anggota',
}

export function isStaffRole(role: UserRole | string | null | undefined): boolean {
  return role === 'admin' || role === 'bendahara'
}

/**
 * Hanya Anggota biasa dan Bendahara yang wajib membayar iuran kas kelas.
 * Role 'admin' adalah pengelola sistem sehingga bebas dari kewajiban iuran.
 */
export function isBillableRole(
  role: UserRole | string | null | undefined
): boolean {
  return role === 'member' || role === 'bendahara'
}
