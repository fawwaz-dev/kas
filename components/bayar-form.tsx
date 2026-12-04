'use client'

import { useState } from 'react'
import {
  Upload,
  CreditCard,
  Loader2,
  ImagePlus,
  X,
  AlertCircle,
  QrCode,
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
  INCOME_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from '@/lib/utils'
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

  const [category, setCategory] = useState<IncomeCategory>(
    activePeriods.length > 0 ? 'kas_rutin' : 'donasi'
  )
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    defaultUnpaidPeriod?.id ?? ''
  )
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris')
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
      toast.error('Pilih file bukti pembayaran terlebih dahulu.')
      return
    }

    const numericAmount = Number(amount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Masukkan nominal pembayaran yang valid.')
      return
    }

    if (category === 'kas_rutin' && !selectedPeriodId) {
      toast.error(
        'Pilih periode tagihan kas, atau ubah kategori ke Donasi/Lainnya.'
      )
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
        paymentMethod,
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

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Form Card */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Formulir Upload Bukti Pembayaran</CardTitle>
            <CardDescription>
              Pilih periode tagihan, unggah screenshot bukti bayar, dan status
              lunas tercatat otomatis setelah dicek Bendahara.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label>Jenis Pembayaran</Label>
                <Tabs
                  value={category}
                  onValueChange={(v) => setCategory(v as IncomeCategory)}
                >
                  <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto">
                    <TabsTrigger value="kas_rutin">Kas Rutin</TabsTrigger>
                    <TabsTrigger value="donasi">Donasi</TabsTrigger>
                    <TabsTrigger value="sisa_kegiatan">Sisa Acara</TabsTrigger>
                    <TabsTrigger value="lainnya">Lainnya</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              {category === 'kas_rutin' && (
                <div className="space-y-2">
                  <Label>Periode Tagihan Kas</Label>
                  {activePeriods.length === 0 ? (
                    <div className="bg-muted text-muted-foreground rounded-lg border p-3 text-xs">
                      Belum ada periode tagihan kas aktif dari Bendahara. Silakan
                      pilih jenis pembayaran Donasi atau Lainnya.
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
                              ? ' — Lunas'
                              : st === 'pending'
                                ? ' — Menunggu Cek'
                                : ' — Belum Dibayar'
                          return (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name} ({formatRupiah(p.amount)}){suffix}
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  )}

                  {periodAlreadyPaidStatus && (
                    <div className="bg-muted text-muted-foreground flex items-center gap-2 rounded-lg border px-3 py-2 text-xs">
                      <AlertCircle className="size-4 shrink-0 text-amber-500" />
                      <span>
                        {periodAlreadyPaidStatus === 'approved'
                          ? 'Periode ini sudah tercatat lunas untuk akun Anda.'
                          : 'Bukti bayar Anda untuk periode ini sedang menunggu verifikasi Bendahara.'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Metode Pembayaran</Label>
                  <Select
                    value={paymentMethod}
                    onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="qris">QRIS Kelas</SelectItem>
                      <SelectItem value="transfer">
                        Transfer Bank / E-Wallet
                      </SelectItem>
                      <SelectItem value="tunai">
                        Tunai ke Bendahara (Kwitansi)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pay-amount">Nominal Dibayar (Rp)</Label>
                  <Input
                    id="pay-amount"
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="10000"
                    className="tabular-nums font-medium"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pay-notes">
                  Catatan Pengirim{' '}
                  <span className="text-muted-foreground font-normal">
                    (Opsional)
                  </span>
                </Label>
                <Input
                  id="pay-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: Transfer via GoPay a.n. Rina"
                />
              </div>

              <div className="space-y-2">
                <Label>Lampiran Bukti Pembayaran</Label>
                {!file ? (
                  <label className="hover:bg-muted/60 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors">
                    <div className="bg-muted text-muted-foreground mb-2.5 flex size-9 items-center justify-center rounded-lg border">
                      <ImagePlus className="size-4" />
                    </div>
                    <span className="text-sm font-medium">
                      Pilih foto atau screenshot bukti transfer
                    </span>
                    <span className="text-muted-foreground mt-1 text-xs">
                      JPG, PNG, WEBP, atau PDF (Maks. 5 MB)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="bg-muted/40 rounded-lg border p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-medium">
                        {file.name} ({(file.size / 1024).toFixed(0)} KB)
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clearFile}
                        className="h-7 text-xs"
                      >
                        <X className="size-3.5" />
                        Ganti
                      </Button>
                    </div>
                    {previewUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewUrl}
                        alt="Pratinjau bukti bayar"
                        className="bg-background mx-auto mt-3 max-h-56 rounded-md border object-contain"
                      />
                    )}
                  </div>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={submitting || Boolean(periodAlreadyPaidStatus)}
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Mengunggah Bukti...
                  </>
                ) : (
                  <>
                    <Upload />
                    Kirim Bukti Pembayaran
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Payment Destination Info */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <CreditCard className="text-muted-foreground size-4" />
                Tujuan Pembayaran Kas
              </CardTitle>
              <CardDescription>
                Pastikan nominal sesuai sebelum mengunggah bukti
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted/40 rounded-lg border p-4">
                {settings?.account_number ? (
                  <div className="space-y-2">
                    <p className="text-muted-foreground text-xs font-medium">
                      {settings.bank_name || 'Rekening / E-Wallet'}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-base font-semibold">
                        {settings.account_number}
                      </p>
                      <CopyButton text={settings.account_number} label="Salin" />
                    </div>
                    {settings.account_holder && (
                      <p className="text-muted-foreground text-xs">
                        a.n.{' '}
                        <span className="text-foreground font-medium">
                          {settings.account_holder}
                        </span>
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-xs">
                    Nomor rekening kelas belum diatur oleh Bendahara.
                  </p>
                )}
              </div>

              {settings?.qris_url && (
                <div className="space-y-2 text-center">
                  <div className="text-muted-foreground inline-flex items-center gap-1.5 text-xs font-medium">
                    <QrCode className="size-3.5" />
                    QRIS Kelas
                  </div>
                  <div className="overflow-hidden rounded-lg border bg-white p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={settings.qris_url}
                      alt="QRIS Kelas"
                      className="mx-auto max-h-64 w-auto rounded object-contain"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* History Section */}
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-semibold">Riwayat Pembayaran Saya</h3>
          <p className="text-muted-foreground text-xs">
            Daftar bukti bayar yang pernah Anda kirim beserta status verifikasinya
          </p>
        </div>

        <div className="overflow-hidden rounded-lg border">
          {mySubmissions.length === 0 ? (
            <div className="text-muted-foreground px-6 py-12 text-center text-xs">
              Anda belum memiliki riwayat upload bukti pembayaran.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Periode / Jenis</TableHead>
                  <TableHead>Metode</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Bukti</TableHead>
                  <TableHead className="pr-4 text-right">Nominal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mySubmissions.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell className="pl-4">
                      <p className="font-medium">
                        {sub.billing_periods?.name ||
                          INCOME_CATEGORY_LABELS[sub.category] ||
                          'Pembayaran Kas'}
                      </p>
                      {sub.notes && (
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          &ldquo;{sub.notes}&rdquo;
                        </p>
                      )}
                      {sub.status === 'rejected' && sub.rejection_reason && (
                        <p className="text-destructive mt-0.5 text-xs">
                          Ditolak: {sub.rejection_reason}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {PAYMENT_METHOD_LABELS[sub.payment_method] ||
                        sub.payment_method}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                      {formatDateId(sub.created_at, true)}
                    </TableCell>
                    <TableCell>
                      <IncomeStatusBadge status={sub.status} />
                    </TableCell>
                    <TableCell>
                      <ProofViewerButton
                        url={sub.proof_url}
                        label="Bukti"
                        title="Bukti Pembayaran Saya"
                        compact
                      />
                    </TableCell>
                    <TableCell className="pr-4 text-right font-medium tabular-nums whitespace-nowrap">
                      {formatRupiah(sub.amount)}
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
