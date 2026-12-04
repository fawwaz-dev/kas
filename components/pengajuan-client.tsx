'use client'

import { useState } from 'react'
import {
  Plus,
  Receipt,
  Loader2,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  Circle,
  Wallet,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { uploadProofFile } from '@/lib/storage-upload'
import {
  createExpenseRequestAction,
  uploadExpenseReceiptAction,
} from '@/app/actions/kas'
import type { ExpenseRequest, ExpenseStatus } from '@/lib/types'
import { formatDateId, formatRupiah, getInitials } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ExpenseStatusBadge } from './status-badge'
import { ProofViewerButton } from './proof-viewer-modal'

interface PengajuanClientProps {
  currentUserId: string
  isAdmin: boolean
  requests: ExpenseRequest[]
  currentBalance: number
  reservedAmount: number
}

function ExpenseStepTimeline({ status }: { status: ExpenseStatus }) {
  if (status === 'rejected') {
    return null
  }

  const steps = [
    { key: 'pending', label: '1. Diajukan' },
    { key: 'approved', label: '2. Disetujui' },
    { key: 'receipt_uploaded', label: '3. Nota Diupload' },
    { key: 'completed', label: '4. Tercatat Kas' },
  ]

  const rank: Record<string, number> = {
    pending: 0,
    approved: 1,
    receipt_uploaded: 2,
    completed: 3,
  }
  const currentRank = rank[status] ?? 0

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {steps.map((step, idx) => {
        const done = idx <= currentRank
        return (
          <div
            key={step.key}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${
              done
                ? 'bg-muted/60 text-foreground font-medium'
                : 'text-muted-foreground border-dashed font-normal'
            }`}
          >
            {done ? (
              <CheckCircle2 className="fill-primary text-primary-foreground size-3.5 shrink-0" />
            ) : (
              <Circle className="size-3.5 shrink-0 opacity-40" />
            )}
            <span className="truncate">{step.label}</span>
          </div>
        )
      })}
    </div>
  )
}

export function PengajuanClient({
  currentUserId,
  isAdmin,
  requests,
  currentBalance,
  reservedAmount,
}: PengajuanClientProps) {
  const [createOpen, setCreateOpen] = useState(false)
  const [filter, setFilter] = useState<
    'all' | 'need_receipt' | 'pending' | 'completed' | 'mine'
  >('all')

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Perlengkapan Kelas')
  const [amount, setAmount] = useState('')
  const [targetAccount, setTargetAccount] = useState('')
  const [description, setDescription] = useState('')
  const [creating, setCreating] = useState(false)

  const [activeReceiptReq, setActiveReceiptReq] =
    useState<ExpenseRequest | null>(null)
  const [realizedAmount, setRealizedAmount] = useState('')
  const [completionNotes, setCompletionNotes] = useState('')
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [uploadingReceipt, setUploadingReceipt] = useState(false)

  const freeBalance = Math.max(0, currentBalance - reservedAmount)
  const myPendingReceipts = requests.filter(
    (r) => r.requested_by === currentUserId && r.status === 'approved'
  )

  async function handleCreateRequest(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await createExpenseRequestAction({
        title,
        category,
        amount: Number(amount),
        targetAccount,
        description,
      })
      if (res.error) {
        toast.error(res.error)
      } else if (res.success) {
        toast.success(res.success)
        setTitle('')
        setAmount('')
        setTargetAccount('')
        setDescription('')
        setCreateOpen(false)
      }
    } finally {
      setCreating(false)
    }
  }

  function openReceiptModal(req: ExpenseRequest) {
    setActiveReceiptReq(req)
    setRealizedAmount(String(req.realized_amount ?? req.amount))
    setCompletionNotes(req.completion_notes ?? '')
    setReceiptFile(null)
  }

  async function handleUploadReceipt(e: React.FormEvent) {
    e.preventDefault()
    if (!activeReceiptReq) return

    if (!receiptFile) {
      toast.error('Pilih foto nota atau struk belanja asli terlebih dahulu.')
      return
    }

    setUploadingReceipt(true)
    try {
      const uploaded = await uploadProofFile(
        receiptFile,
        currentUserId,
        'receipts'
      )
      if (uploaded.error || !uploaded.publicUrl) {
        toast.error(uploaded.error || 'Gagal mengunggah foto nota.')
        setUploadingReceipt(false)
        return
      }

      const res = await uploadExpenseReceiptAction({
        requestId: activeReceiptReq.id,
        receiptUrl: uploaded.publicUrl,
        realizedAmount: Number(realizedAmount),
        completionNotes,
      })

      if (res.error) {
        toast.error(res.error)
      } else if (res.success) {
        toast.success(res.success)
        setActiveReceiptReq(null)
      }
    } finally {
      setUploadingReceipt(false)
    }
  }

  const filteredRequests = requests.filter((req) => {
    if (filter === 'mine') return req.requested_by === currentUserId
    if (filter === 'need_receipt') return req.status === 'approved'
    if (filter === 'pending') return req.status === 'pending'
    if (filter === 'completed') return req.status === 'completed'
    return true
  })

  const exceedsBalance = Number(amount) > freeBalance && freeBalance > 0

  return (
    <div className="space-y-8">
      {/* 1. HEADER & SATU-SATUNYA PRIMARY CTA PEMBUATAN PENGAJUAN */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[1.4375rem] leading-[1.25] font-semibold tracking-[-0.025em]">
            Pengajuan Dana &amp; Nota Belanja
          </h2>
          <p className="text-muted-foreground mt-1.5 text-sm leading-[1.618]">
            Ajukan kebutuhan anggaran kelas dan unggah nota realisasi belanja.
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)} className="shrink-0">
          <Plus />
          Ajukan Dana Baru
        </Button>
      </div>

      {/* 2. INFORMASI PRASYARAT SEBELUM MENGAJUKAN: KETERSEDIAAN DANA KAS KELAS */}
      <div className="bg-muted/40 grid gap-4 rounded-xl border p-5 sm:grid-cols-3">
        <div className="space-y-1">
          <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
            <Wallet className="size-3.5" />
            Dana Kas Bebas Diajukan
          </span>
          <p className="text-xl font-semibold tracking-[-0.02em] tabular-nums">
            {formatRupiah(freeBalance)}
          </p>
        </div>

        <div className="space-y-1">
          <span className="text-muted-foreground text-xs">
            Saldo Buku Kas Saat Ini
          </span>
          <p className="text-base font-medium tabular-nums">
            {formatRupiah(currentBalance)}
          </p>
        </div>

        <div className="space-y-1">
          <span className="text-muted-foreground text-xs">
            Sedang Dicairkan (Menunggu Nota)
          </span>
          <p className="text-base font-medium tabular-nums">
            {formatRupiah(reservedAmount)}
          </p>
        </div>
      </div>

      {/* 3. KEWAJIBAN MENDESAK PENGGUNA: UNGGAH NOTA UNTUK DANA YANG SUDAH CAIR */}
      {myPendingReceipts.length > 0 && (
        <div className="bg-card flex flex-col gap-4 rounded-xl border p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="bg-muted mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border">
              <AlertCircle className="size-4 text-amber-500" />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">
                Wajib Unggah Nota Belanja ({myPendingReceipts.length} Pengajuan
                Anda)
              </p>
              <p className="text-muted-foreground text-xs leading-[1.5]">
                Pengajuan &ldquo;{myPendingReceipts[0].title}&rdquo; sudah
                disetujui Bendahara. Unggah struk belanja agar tercatat ke buku
                kas.
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={() => openReceiptModal(myPendingReceipts[0])}
            className="shrink-0"
          >
            <Receipt />
            Unggah Nota Sekarang
          </Button>
        </div>
      )}

      {/* 4. DAFTAR PENGAJUAN KELAS */}
      <div className="space-y-4">
        <Tabs
          value={filter}
          onValueChange={(v) =>
            setFilter(
              v as 'all' | 'need_receipt' | 'pending' | 'completed' | 'mine'
            )
          }
        >
          <TabsList className="h-auto flex-wrap sm:h-9">
            <TabsTrigger value="all">Semua ({requests.length})</TabsTrigger>
            <TabsTrigger value="pending">Menunggu ACC</TabsTrigger>
            <TabsTrigger value="need_receipt">Wajib Nota</TabsTrigger>
            <TabsTrigger value="completed">Selesai</TabsTrigger>
            <TabsTrigger value="mine">Pengajuan Saya</TabsTrigger>
          </TabsList>
        </Tabs>

        {filteredRequests.length === 0 ? (
          <Card className="py-16 text-center">
            <CardContent className="flex flex-col items-center">
              <div className="bg-muted text-muted-foreground mb-3 flex size-10 items-center justify-center rounded-lg border">
                <FileSpreadsheet className="size-5" />
              </div>
              <p className="text-base font-semibold">
                Belum ada pengajuan pada kategori ini
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                Gunakan tombol Ajukan Dana Baru di kanan atas bila membutuhkan
                anggaran kegiatan atau perlengkapan kelas.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredRequests.map((req) => {
              const canUploadReceipt =
                (req.requested_by === currentUserId || isAdmin) &&
                (req.status === 'approved' || req.status === 'receipt_uploaded')

              return (
                <Card key={req.id} className="py-5">
                  <CardContent className="space-y-4">
                    {/* Baris Utama: Judul, Status, & Nominal */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base leading-snug font-semibold tracking-[-0.015em]">
                            {req.title}
                          </h3>
                          <ExpenseStatusBadge status={req.status} />
                        </div>

                        {/* Metadata Sekunder */}
                        <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                          <Avatar className="size-5 border">
                            <AvatarFallback className="text-[10px]">
                              {getInitials(
                                req.requester?.full_name || req.requester?.email
                              )}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-foreground font-medium">
                            {req.requester?.full_name ||
                              req.requester?.email ||
                              'Anggota'}
                          </span>
                          <span>&bull;</span>
                          <span>{req.category || 'Operasional'}</span>
                          <span>&bull;</span>
                          <span>{formatDateId(req.created_at, true)}</span>
                        </div>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-xl leading-tight font-semibold tracking-[-0.02em] tabular-nums">
                          {formatRupiah(req.realized_amount ?? req.amount)}
                        </p>
                        <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">
                          {req.realized_amount &&
                          Number(req.realized_amount) !== Number(req.amount)
                            ? `Realisasi nota (awal ${formatRupiah(req.amount)})`
                            : req.realized_amount
                              ? 'Sesuai nota asli'
                              : 'Estimasi pengajuan'}
                        </p>
                      </div>
                    </div>

                    {/* Rincian Kebutuhan */}
                    <p className="text-foreground/90 text-sm leading-[1.618] whitespace-pre-line">
                      {req.description}
                    </p>

                    {req.status === 'rejected' && req.rejection_reason && (
                      <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border px-3.5 py-2.5 text-xs">
                        Alasan ditolak: {req.rejection_reason}
                      </div>
                    )}

                    {/* Tahapan Alur */}
                    <ExpenseStepTimeline status={req.status} />

                    {/* Footer Kartu: Info Tambahan di Kiri, Aksi di Kanan */}
                    {(req.receipt_url ||
                      req.target_account ||
                      req.completion_notes ||
                      canUploadReceipt) && (
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3.5">
                        <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                          {req.receipt_url && (
                            <ProofViewerButton
                              url={req.receipt_url}
                              label="Lihat Nota Asli"
                              title={`Nota: ${req.title}`}
                              compact
                            />
                          )}
                          {req.target_account && (
                            <span>Tujuan cair: {req.target_account}</span>
                          )}
                          {req.completion_notes && (
                            <span>Catatan: {req.completion_notes}</span>
                          )}
                        </div>

                        {canUploadReceipt && (
                          <Button
                            size="sm"
                            variant={
                              req.status === 'approved' ? 'default' : 'outline'
                            }
                            onClick={() => openReceiptModal(req)}
                          >
                            <Receipt className="size-3.5" />
                            {req.receipt_url
                              ? 'Ganti Foto Nota'
                              : 'Upload Nota Belanja'}
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* DIALOG AJUKAN PENGELUARAN (Menampilkan Saldo Kas Tersedia Terlebih Dahulu!) */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Ajukan Pengeluaran Kelas</DialogTitle>
            <DialogDescription>
              Pastikan estimasi nominal sesuai dengan ketersediaan saldo kas
              kelas saat ini.
            </DialogDescription>
          </DialogHeader>

          {/* Info Saldo Kas Tersedia Sebelum Input Nominal */}
          <div className="bg-muted/50 flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs">
            <span className="text-muted-foreground">
              Dana kas bebas tersedia saat ini:
            </span>
            <strong className="text-foreground font-semibold tabular-nums">
              {formatRupiah(freeBalance)}
            </strong>
          </div>

          <form onSubmit={handleCreateRequest} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="req-title">Judul Keperluan</Label>
              <Input
                id="req-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pembelian Spidol & Penghapus Kelas"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Kategori Anggaran</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Perlengkapan Kelas">
                      Perlengkapan Kelas
                    </SelectItem>
                    <SelectItem value="Fotokopi / Akademik">
                      Fotokopi / Akademik
                    </SelectItem>
                    <SelectItem value="Konsumsi / Kegiatan">
                      Konsumsi / Kegiatan
                    </SelectItem>
                    <SelectItem value="Sosial / Kas Sosial">
                      Sosial / Kas Sosial
                    </SelectItem>
                    <SelectItem value="Lainnya">Lainnya</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="req-amount">Estimasi Nominal (Rp)</Label>
                <Input
                  id="req-amount"
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="35000"
                  className="font-medium tabular-nums"
                />
              </div>
            </div>

            {exceedsBalance && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Perhatian: Nominal pengajuan melebihi dana kas bebas saat ini (
                {formatRupiah(freeBalance)}).
              </p>
            )}

            <div className="space-y-2">
              <Label htmlFor="req-desc">Rincian Barang &amp; Harga Satuan</Label>
              <Textarea
                id="req-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tuliskan daftar barang beserta perkiraan harga satuan..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-account" className="text-muted-foreground">
                Rekening Tujuan Pencairan (Opsional)
              </Label>
              <Input
                id="req-account"
                value={targetAccount}
                onChange={(e) => setTargetAccount(e.target.value)}
                placeholder="Contoh: Dana 0812xxxx a.n. Andi / Tunai"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={creating}>
                {creating && <Loader2 className="animate-spin" />}
                Kirim Pengajuan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG UPLOAD NOTA */}
      <Dialog
        open={Boolean(activeReceiptReq)}
        onOpenChange={(open) => !open && setActiveReceiptReq(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unggah Nota / Struk Belanja</DialogTitle>
            <DialogDescription>{activeReceiptReq?.title}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadReceipt} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="receipt-file">
                1. Foto Nota / Struk Asli (Wajib)
              </Label>
              <Input
                id="receipt-file"
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="realized-amount">
                2. Total Realisasi Sesuai Nota (Rp)
              </Label>
              <Input
                id="realized-amount"
                type="number"
                min={500}
                required
                value={realizedAmount}
                onChange={(e) => setRealizedAmount(e.target.value)}
                className="font-medium tabular-nums"
              />
              {activeReceiptReq && (
                <p className="text-muted-foreground text-xs">
                  Estimasi pengajuan awal:{' '}
                  {formatRupiah(activeReceiptReq.amount)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="completion-notes" className="text-muted-foreground">
                Catatan Kembalian / Selisih (Opsional)
              </Label>
              <Input
                id="completion-notes"
                value={completionNotes}
                onChange={(e) => setCompletionNotes(e.target.value)}
                placeholder="Contoh: Kembalian Rp 5.000 sudah diserahkan ke Bendahara"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setActiveReceiptReq(null)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={uploadingReceipt}>
                {uploadingReceipt ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Mengunggah...
                  </>
                ) : (
                  <>
                    <Upload />
                    Simpan Nota Belanja
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
