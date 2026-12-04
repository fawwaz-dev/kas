'use client'

import { useState } from 'react'
import {
  Upload,
  Loader2,
  ImagePlus,
  X,
  AlertCircle,
  CheckCircle2,
  Banknote,
} from 'lucide-react'
import { toast } from 'sonner'
import { uploadProofFile } from '@/lib/storage-upload'
import { submitIncomeAction } from '@/app/actions/kas'
import type {
  BillingPeriod,
  ClassSettings,
  IncomeCategory,
  IncomeSubmission,
  PaymentMethod,
} from '@/lib/types'
import {
  formatDateId,
  formatRupiah,
  getEnabledPaymentMethods,
  INCOME_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CopyButton } from './copy-button'
import { IncomeStatusBadge } from './status-badge'
import { ProofViewerButton } from './proof-viewer-modal'

interface BayarFormProps {
  userId: string
  settings: ClassSettings | null
  activePeriods: BillingPeriod[]
  mySubmissions: IncomeSubmission[]
  initialPeriodId?: string
}

export function BayarForm({
  userId,
  settings,
  activePeriods,
  mySubmissions,
  initialPeriodId,
}: BayarFormProps) {
  const paidOrPendingMap = new Map<string, 'approved' | 'pending'>()
  for (const sub of mySubmissions) {
    if (
      sub.billing_period_id &&
      (sub.status === 'approved' || sub.status === 'pending')
    ) {
      if (paidOrPendingMap.get(sub.billing_period_id) !== 'approved') {
        paidOrPendingMap.set(sub.billing_period_id, sub.status)
      }
    }
  }

  const defaultUnpaidPeriod =
    (initialPeriodId && activePeriods.find((p) => p.id === initialPeriodId)) ||
    activePeriods.find((p) => !paidOrPendingMap.has(p.id)) ||
    activePeriods[0]

  const enabledMethods = getEnabledPaymentMethods(settings)

  const [category, setCategory] = useState<IncomeCategory>(
    activePeriods.length > 0 ? 'kas_rutin' : 'lainnya'
  )
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    defaultUnpaidPeriod?.id ?? ''
  )
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() => {
    if (settings?.qris_url && enabledMethods.includes('qris')) return 'qris'
    return enabledMethods[0] ?? 'transfer'
  })

  const activeMethod: PaymentMethod = enabledMethods.includes(paymentMethod)
    ? paymentMethod
    : (enabledMethods[0] ?? 'transfer')
  const [amount, setAmount] = useState<string>(
    defaultUnpaidPeriod
      ? String(defaultUnpaidPeriod.amount)
      : settings?.default_kas_amount
        ? String(settings.default_kas_amount)
        : ''
  )
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const selectedPeriod = activePeriods.find((p) => p.id === selectedPeriodId)

  function handlePeriodChange(periodId: string) {
    setSelectedPeriodId(periodId)
    const found = activePeriods.find((p) => p.id === periodId)
    if (found) {
      setAmount(String(found.amount))
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0] ?? null
    setFile(chosen)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    if (chosen && chosen.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(chosen))
    } else {
      setPreviewUrl(null)
    }
  }

  function clearFile() {
    setFile(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!file) {
      toast.error('Pilih foto atau file bukti pembayaran pada Langkah 3.')
      return
    }

    const numericAmount = Number(amount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Masukkan nominal pembayaran yang valid pada Langkah 1.')
      return
    }

    if (category === 'kas_rutin' && !selectedPeriodId) {
      toast.error('Pilih periode tagihan kas, atau ubah jenis ke Lainnya.')
      return
    }

    setSubmitting(true)
    try {
      const uploadRes = await uploadProofFile(file, userId, 'income')
      if (uploadRes.error || !uploadRes.publicUrl) {
        toast.error(uploadRes.error || 'Gagal mengunggah bukti.')
        setSubmitting(false)
        return
      }

      const res = await submitIncomeAction({
        billingPeriodId: category === 'kas_rutin' ? selectedPeriodId : null,
        category,
        paymentMethod: activeMethod,
        amount: numericAmount,
        notes,
        proofUrl: uploadRes.publicUrl,
      })

      if (res.error) {
        toast.error(res.error)
      } else if (res.success) {
        toast.success(res.success)
        clearFile()
        setNotes('')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const periodAlreadyPaidStatus =
    category === 'kas_rutin' && selectedPeriodId
      ? paidOrPendingMap.get(selectedPeriodId)
      : undefined

  const unpaidCount = activePeriods.filter(
    (p) => !paidOrPendingMap.has(p.id)
  ).length

  return (
    <div className="space-y-12">
      {/* RINGKASAN SINGKAT STATUS PRIBADI DI ATAS ALUR */}
      {activePeriods.length > 0 && (
        <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-sm">
            {unpaidCount === 0 ? (
              <>
                <CheckCircle2 className="fill-green-500 size-4 shrink-0 text-white dark:text-zinc-950" />
                <span>
                  Seluruh periode kas aktif Anda sudah <strong>lunas</strong>{' '}
                  atau sedang diverifikasi.
                </span>
              </>
            ) : (
              <>
                <AlertCircle className="size-4 shrink-0 text-amber-500" />
                <span>
                  Anda memiliki{' '}
                  <strong className="font-semibold">
                    {unpaidCount} periode tagihan aktif
                  </strong>{' '}
                  yang belum dibayar.
                </span>
              </>
            )}
          </div>
          {selectedPeriod?.due_date && category === 'kas_rutin' && (
            <span className="text-muted-foreground text-xs">
              Batas waktu periode terpilih:{' '}
              {formatDateId(selectedPeriod.due_date)}
            </span>
          )}
        </div>
      )}

      {/* ALUR UTAMA BERURUTAN: LANGKAH 1 -> LANGKAH 2 -> LANGKAH 3 -> 1 PRIMARY CTA */}
      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
        {/* LANGKAH 1: TENTUKAN TAGIHAN & NOMINAL */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <span className="bg-secondary text-secondary-foreground flex size-6 items-center justify-center rounded-full text-xs font-semibold">
                1
              </span>
              <CardTitle>Pilih Tagihan &amp; Pastikan Nominal</CardTitle>
            </div>
            <CardDescription className="pl-8.5">
              Tentukan periode iuran atau kategori pemasukan yang ingin Anda
              bayarkan terlebih dahulu.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 sm:pl-14">
            <div className="space-y-2">
              <Label>Jenis Pembayaran</Label>
              <Tabs
                value={category}
                onValueChange={(v) => setCategory(v as IncomeCategory)}
              >
                <TabsList className="grid h-9 w-full grid-cols-2">
                  <TabsTrigger value="kas_rutin">Kas Rutin</TabsTrigger>
                  <TabsTrigger value="lainnya">Lainnya</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="grid gap-4 sm:grid-cols-5">
              {category === 'kas_rutin' && (
                <div className="space-y-2 sm:col-span-3">
                  <Label>Periode Tagihan</Label>
                  {activePeriods.length === 0 ? (
                    <div className="bg-muted text-muted-foreground rounded-lg border p-3 text-sm">
                      Belum ada periode kas aktif. Pilih tab Lainnya.
                    </div>
                  ) : (
                    <Select
                      value={selectedPeriodId}
                      onValueChange={handlePeriodChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih periode kas" />
                      </SelectTrigger>
                      <SelectContent>
                        {activePeriods.map((p) => {
                          const st = paidOrPendingMap.get(p.id)
                          const suffix =
                            st === 'approved'
                              ? ' (Lunas)'
                              : st === 'pending'
                                ? ' (Menunggu Cek)'
                                : ' (Belum Bayar)'
                          return (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name}
                              {suffix}
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}

              <div
                className={
                  category === 'kas_rutin'
                    ? 'space-y-2 sm:col-span-2'
                    : 'space-y-2 sm:col-span-5'
                }
              >
                <Label htmlFor="pay-amount">Nominal yang Harus Dibayar (Rp)</Label>
                <Input
                  id="pay-amount"
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="10000"
                  className="font-semibold tabular-nums"
                />
              </div>
            </div>

            {periodAlreadyPaidStatus && (
              <div className="bg-muted text-muted-foreground flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm">
                <AlertCircle className="size-4 shrink-0 text-amber-500" />
                <span>
                  {periodAlreadyPaidStatus === 'approved'
                    ? 'Periode ini sudah tercatat lunas untuk akun Anda. Silakan pilih periode lain.'
                    : 'Bukti bayar Anda untuk periode ini sedang menunggu verifikasi Bendahara.'}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* LANGKAH 2: LAKUKAN PEMBAYARAN (INFORMASI REKENING / QRIS MUNCUL SEBELUM UPLOAD!) */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <span className="bg-secondary text-secondary-foreground flex size-6 items-center justify-center rounded-full text-xs font-semibold">
                2
              </span>
              <CardTitle>Lakukan Pembayaran Sesuai Metode</CardTitle>
            </div>
            <CardDescription className="pl-8.5">
              Transfer tepat sebesar{' '}
              <strong className="text-foreground font-medium tabular-nums">
                {formatRupiah(Number(amount) || 0)}
              </strong>{' '}
              menggunakan salah satu metode di bawah ini, lalu simpan bukti
              pembayarannya.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 sm:pl-14">
            {enabledMethods.length > 1 && (
              <Tabs
                value={activeMethod}
                onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
              >
                <TabsList
                  className={`grid h-auto w-full sm:h-9 ${
                    enabledMethods.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
                  }`}
                >
                  {enabledMethods.includes('transfer') && (
                    <TabsTrigger value="transfer">Transfer Rekening</TabsTrigger>
                  )}
                  {enabledMethods.includes('qris') && (
                    <TabsTrigger value="qris">Scan QRIS</TabsTrigger>
                  )}
                  {enabledMethods.includes('tunai') && (
                    <TabsTrigger value="tunai">Tunai Bendahara</TabsTrigger>
                  )}
                </TabsList>
              </Tabs>
            )}

            {activeMethod === 'transfer' && (
              <div className="bg-muted/40 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
                {settings?.account_number ? (
                  <>
                    <div className="space-y-1">
                      <p className="text-muted-foreground text-xs">
                        {settings.bank_name || 'Rekening / E-Wallet Kelas'}
                      </p>
                      <p className="font-mono text-lg font-semibold tracking-tight">
                        {settings.account_number}
                      </p>
                      {settings.account_holder && (
                        <p className="text-muted-foreground text-xs">
                          Atas nama:{' '}
                          <span className="text-foreground font-medium">
                            {settings.account_holder}
                          </span>
                        </p>
                      )}
                    </div>
                    <CopyButton
                      text={settings.account_number}
                      label="Salin Nomor"
                    />
                  </>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Nomor rekening kelas belum diatur oleh Bendahara.
                  </p>
                )}
              </div>
            )}

            {activeMethod === 'qris' && (
              <div className="bg-muted/40 rounded-xl border p-4 text-center">
                {settings?.qris_url ? (
                  <div className="space-y-3">
                    <p className="text-muted-foreground text-xs">
                      Pindai kode QRIS kelas di bawah ini menggunakan aplikasi
                      m-Banking atau E-Wallet Anda:
                    </p>
                    <div className="mx-auto w-fit overflow-hidden rounded-lg border bg-white p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={settings.qris_url}
                        alt="QRIS Kelas"
                        className="mx-auto max-h-60 w-auto object-contain"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1 py-3">
                    <p className="text-sm font-medium">
                      Gambar QRIS belum diunggah oleh Bendahara
                    </p>
                    {enabledMethods.includes('transfer') && (
                      <p className="text-muted-foreground text-xs">
                        Silakan gunakan metode Transfer Rekening.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeMethod === 'tunai' && (
              <div className="bg-muted/40 flex items-start gap-3 rounded-xl border p-4">
                <Banknote className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                <p className="text-muted-foreground text-sm leading-[1.55]">
                  Serahkan uang tunai sebesar{' '}
                  <strong className="text-foreground font-medium">
                    {formatRupiah(Number(amount) || 0)}
                  </strong>{' '}
                  kepada Bendahara kelas, lalu foto tanda terima pada Langkah 3.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* LANGKAH 3: UNGGAH BUKTI & KIRIM (SATU-SATUNYA PRIMARY CTA DI HALAMAN INI) */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <span className="bg-secondary text-secondary-foreground flex size-6 items-center justify-center rounded-full text-xs font-semibold">
                3
              </span>
              <CardTitle>Unggah Bukti &amp; Kirim Konfirmasi</CardTitle>
            </div>
            <CardDescription className="pl-8.5">
              Lampirkan screenshot bukti transfer atau foto kwitansi agar
              Bendahara dapat memverifikasi pembayaran Anda.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 sm:pl-14">
            <div className="space-y-2">
              <Label>File Bukti Pembayaran (Wajib)</Label>
              {!file ? (
                <label className="hover:bg-muted/60 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors">
                  <div className="bg-muted text-muted-foreground mb-3 flex size-10 items-center justify-center rounded-lg border">
                    <ImagePlus className="size-4" />
                  </div>
                  <span className="text-sm font-medium">
                    Klik untuk memilih foto / screenshot bukti bayar
                  </span>
                  <span className="text-muted-foreground mt-1 text-xs">
                    Format JPG, PNG, WEBP, atau PDF &bull; Maksimal 5 MB
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="bg-muted/40 rounded-xl border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">
                      {file.name}{' '}
                      <span className="text-muted-foreground font-normal">
                        ({(file.size / 1024).toFixed(0)} KB)
                      </span>
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearFile}
                    >
                      <X className="size-4" />
                      Ganti File
                    </Button>
                  </div>
                  {previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt="Pratinjau bukti bayar"
                      className="bg-background mx-auto mt-3 max-h-56 rounded-lg border object-contain"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Informasi Tambahan / Opsional diletakkan di bawah bukti dengan bobot visual ringan */}
            <div className="space-y-2">
              <Label htmlFor="pay-notes" className="text-muted-foreground">
                Catatan Tambahan (Opsional)
              </Label>
              <Input
                id="pay-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Transfer dari rekening orang tua a.n. Bapak Hendra"
              />
            </div>

            {/* SATU-SATUNYA PRIMARY CTA DI SELURUH HALAMAN BAYAR KAS */}
            <div className="pt-1">
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting || Boolean(periodAlreadyPaidStatus)}
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Mengunggah &amp; Mengirim...
                  </>
                ) : (
                  <>
                    <Upload />
                    Kirim Bukti Pembayaran ({formatRupiah(Number(amount) || 0)})
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* BAGIAN REFERENSI SEKUNDER: RIWAYAT PEMBAYARAN SAYA */}
      <div className="space-y-4">
        <Separator />
        <div className="flex items-center justify-between pt-2">
          <div>
            <h3 className="text-base leading-snug font-semibold tracking-[-0.015em]">
              Riwayat Pembayaran Saya
            </h3>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Arsip pengajuan bukti bayar Anda sebelumnya beserta status
              verifikasi Bendahara
            </p>
          </div>
          <Badge variant="outline" className="text-muted-foreground font-normal">
            {mySubmissions.length} kiriman
          </Badge>
        </div>

        <div className="overflow-hidden rounded-xl border">
          {mySubmissions.length === 0 ? (
            <div className="text-muted-foreground px-6 py-12 text-center text-sm">
              Belum ada riwayat bukti pembayaran yang pernah Anda kirim.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Tagihan</TableHead>
                  <TableHead>Tanggal Kirim</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Nominal</TableHead>
                  <TableHead className="w-24 pr-5 text-right">Bukti</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mySubmissions.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell className="pl-5">
                      <p className="font-medium">
                        {sub.billing_periods?.name ||
                          INCOME_CATEGORY_LABELS[sub.category] ||
                          'Pembayaran Kas'}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {PAYMENT_METHOD_LABELS[sub.payment_method] ||
                          sub.payment_method}
                        {sub.notes ? ` • "${sub.notes}"` : ''}
                      </p>
                      {sub.status === 'rejected' && sub.rejection_reason && (
                        <p className="text-destructive mt-1 text-xs">
                          Alasan ditolak: {sub.rejection_reason}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                      {formatDateId(sub.created_at, true)}
                    </TableCell>
                    <TableCell>
                      <IncomeStatusBadge status={sub.status} />
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                      {formatRupiah(sub.amount)}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <ProofViewerButton
                        url={sub.proof_url}
                        label="Lihat"
                        title="Bukti Pembayaran Saya"
                        compact
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  )
}
