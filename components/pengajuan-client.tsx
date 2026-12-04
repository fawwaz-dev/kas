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
import { Badge } from '@/components/ui/badge'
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
}

function ExpenseStepTimeline({ status }: { status: ExpenseStatus }) {
  if (status === 'rejected') {
    return null
  }

  const steps = [
    { key: 'pending', label: 'Diajukan' },
    { key: 'approved', label: 'Disetujui Bendahara' },
    { key: 'receipt_uploaded', label: 'Nota Diupload' },
    { key: 'completed', label: 'Tercatat di Kas' },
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
                ? 'bg-muted/70 text-foreground font-medium'
                : 'text-muted-foreground border-dashed'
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

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onValueChange={(v) =>
            setFilter(
              v as 'all' | 'need_receipt' | 'pending' | 'completed' | 'mine'
            )
          }
        >
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger value="need_receipt">Wajib Nota</TabsTrigger>
            <TabsTrigger value="pending">Menunggu ACC</TabsTrigger>
            <TabsTrigger value="completed">Selesai</TabsTrigger>
            <TabsTrigger value="mine">Pengajuan Saya</TabsTrigger>
          </TabsList>
        </Tabs>

        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus />
          Ajukan Dana Baru
        </Button>
      </div>

      {filteredRequests.length === 0 ? (
        <Card className="py-14 text-center">
          <CardContent className="flex flex-col items-center">
            <div className="bg-muted text-muted-foreground mb-3 flex size-10 items-center justify-center rounded-lg border">
              <FileSpreadsheet className="size-5" />
            </div>
            <p className="text-sm font-medium">
              Belum ada pengajuan pengeluaran
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Klik tombol Ajukan Dana Baru untuk mengusulkan kebutuhan kelas.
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
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold">{req.title}</h3>
                        <ExpenseStatusBadge status={req.status} />
                        {req.category && (
                          <Badge
                            variant="outline"
                            className="text-muted-foreground font-normal"
                          >
                            {req.category}
                          </Badge>
                        )}
                      </div>

                      <div className="text-muted-foreground flex items-center gap-2 text-xs">
                        <Avatar className="size-5 border">
                          <AvatarFallback className="text-[9px]">
                            {getInitials(
                              req.requester?.full_name || req.requester?.email
                            )}
                          </AvatarFallback>
                        </Avatar>
                        <span>
                          <span className="text-foreground font-medium">
                            {req.requester?.full_name ||
                              req.requester?.email ||
                              'Anggota'}
                          </span>{' '}
                          &bull; {formatDateId(req.created_at, true)}
                        </span>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-muted-foreground text-xs">
                        {req.realized_amount
                          ? 'Realisasi Nota'
                          : 'Nominal Diajukan'}
                      </p>
                      <p className="text-lg font-semibold tabular-nums">
                        {formatRupiah(req.realized_amount ?? req.amount)}
                      </p>
                      {req.realized_amount &&
                        Number(req.realized_amount) !== Number(req.amount) && (
                          <p className="text-muted-foreground text-xs tabular-nums">
                            Awal: {formatRupiah(req.amount)}
                          </p>
                        )}
                    </div>
                  </div>

                  <div className="bg-muted/40 rounded-lg border p-3.5 text-sm whitespace-pre-line">
                    {req.description}
                  </div>

                  {req.status === 'rejected' && req.rejection_reason && (
                    <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3.5 py-2 text-xs">
                      Alasan ditolak: {req.rejection_reason}
                    </div>
                  )}

                  {req.completion_notes && (
                    <p className="text-muted-foreground text-xs">
                      <span className="text-foreground font-medium">
                        Catatan Realisasi:
                      </span>{' '}
                      {req.completion_notes}
                    </p>
                  )}

                  <ExpenseStepTimeline status={req.status} />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {req.receipt_url && (
                        <ProofViewerButton
                          url={req.receipt_url}
                          label="Lihat Nota Asli"
                          title={`Nota: ${req.title}`}
                          compact
                        />
                      )}
                      {req.target_account && (
                        <span className="text-muted-foreground text-xs">
                          Pencairan: {req.target_account}
                        </span>
                      )}
                    </div>

                    {canUploadReceipt && (
                      <Button size="sm" onClick={() => openReceiptModal(req)}>
                        <Receipt className="size-3.5" />
                        {req.receipt_url
                          ? 'Perbarui Foto Nota'
                          : 'Upload Nota Belanja'}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Dialog: Create Request */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Ajukan Pengeluaran Kelas</DialogTitle>
            <DialogDescription>
              Setelah pengajuan disetujui Bendahara, pemohon wajib mengunggah
              foto nota/struk belanja asli.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateRequest} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="req-title">Judul Keperluan</Label>
              <Input
                id="req-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Pembelian Spidol & Penghapus Kelas"
              />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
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

              <div className="space-y-1.5">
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
                  className="tabular-nums font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-account">
                Rekening Pencairan{' '}
                <span className="text-muted-foreground font-normal">
                  (Opsional)
                </span>
              </Label>
              <Input
                id="req-account"
                value={targetAccount}
                onChange={(e) => setTargetAccount(e.target.value)}
                placeholder="Dana 0812xxxx a.n. Andi / Tunai"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-desc">Rincian Barang &amp; Harga Satuan</Label>
              <Textarea
                id="req-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tuliskan daftar item yang dibutuhkan..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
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

      {/* Dialog: Upload Nota */}
      <Dialog
        open={Boolean(activeReceiptReq)}
        onOpenChange={(open) => !open && setActiveReceiptReq(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Nota / Struk Belanja</DialogTitle>
            <DialogDescription>{activeReceiptReq?.title}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadReceipt} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="realized-amount">
                Total Realisasi Sesuai Nota (Rp)
              </Label>
              <Input
                id="realized-amount"
                type="number"
                min={500}
                required
                value={realizedAmount}
                onChange={(e) => setRealizedAmount(e.target.value)}
                className="tabular-nums font-medium"
              />
              {activeReceiptReq && (
                <p className="text-muted-foreground text-xs">
                  Pengajuan awal: {formatRupiah(activeReceiptReq.amount)}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="receipt-file">Foto Nota / Struk Asli</Label>
              <Input
                id="receipt-file"
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="completion-notes">
                Catatan Realisasi{' '}
                <span className="text-muted-foreground font-normal">
                  (Opsional)
                </span>
              </Label>
              <Input
                id="completion-notes"
                value={completionNotes}
                onChange={(e) => setCompletionNotes(e.target.value)}
                placeholder="Misal: Kembalian Rp 5.000 diserahkan ke Bendahara"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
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
                    Simpan Nota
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
