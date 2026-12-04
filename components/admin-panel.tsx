'use client'

import { useState } from 'react'
import {
  Check,
  X,
  Plus,
  Loader2,
  Calendar,
  Settings,
  Receipt,
  Power,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  verifyIncomeSubmissionAction,
  reviewExpenseRequestAction,
  finalizeExpenseReceiptAction,
  createDirectExpenseAction,
  createBillingPeriodAction,
  toggleBillingPeriodAction,
  updateClassSettingsAction,
  updateMemberRoleAction,
} from '@/app/actions/admin'
import { uploadProofFile } from '@/lib/storage-upload'
import type {
  BillingPeriod,
  ClassSettings,
  ExpenseRequest,
  IncomeSubmission,
  PeriodType,
  Profile,
} from '@/lib/types'
import {
  formatDateId,
  formatRupiah,
  getInitials,
  INCOME_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
  PERIOD_TYPE_LABELS,
} from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ExpenseStatusBadge, IncomeStatusBadge } from './status-badge'
import { ProofViewerButton } from './proof-viewer-modal'

interface AdminPanelProps {
  adminProfile: Profile
  initialTab?: string
  submissions: IncomeSubmission[]
  expenses: ExpenseRequest[]
  periods: BillingPeriod[]
  settings: ClassSettings | null
  members: Profile[]
}

export function AdminPanel({
  adminProfile,
  initialTab,
  submissions,
  expenses,
  periods,
  settings,
  members,
}: AdminPanelProps) {
  const validTabs = ['income', 'expenses', 'periods', 'settings'] as const
  type TabKey = (typeof validTabs)[number]

  const defaultTab: TabKey = validTabs.includes(initialTab as TabKey)
    ? (initialTab as TabKey)
    : 'income'

  const [tab, setTab] = useState<TabKey>(defaultTab)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [rejectModal, setRejectModal] = useState<{
    type: 'income' | 'expense'
    id: string
    title: string
  } | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const [directOpen, setDirectOpen] = useState(false)
  const [directTitle, setDirectTitle] = useState('')
  const [directCat, setDirectCat] = useState('Perlengkapan Kelas')
  const [directAmount, setDirectAmount] = useState('')
  const [directDesc, setDirectDesc] = useState('')
  const [directFile, setDirectFile] = useState<File | null>(null)
  const [savingDirect, setSavingDirect] = useState(false)

  const [periodName, setPeriodName] = useState('')
  const [periodType, setPeriodType] = useState<PeriodType>('weekly')
  const [periodAmount, setPeriodAmount] = useState(
    String(settings?.default_kas_amount ?? 10000)
  )
  const [periodDueDate, setPeriodDueDate] = useState('')
  const [periodDesc, setPeriodDesc] = useState('')
  const [creatingPeriod, setCreatingPeriod] = useState(false)

  const [className, setClassName] = useState(
    settings?.class_name ?? 'KasFlow Kelas'
  )
  const [classSubtitle, setClassSubtitle] = useState(
    settings?.class_subtitle ?? 'Transparansi Kas & Pencatatan Keuangan Kelas'
  )
  const [bankName, setBankName] = useState(settings?.bank_name ?? '')
  const [accountNumber, setAccountNumber] = useState(
    settings?.account_number ?? ''
  )
  const [accountHolder, setAccountHolder] = useState(
    settings?.account_holder ?? ''
  )
  const [defaultKasAmount, setDefaultKasAmount] = useState(
    String(settings?.default_kas_amount ?? 10000)
  )
  const [qrisFile, setQrisFile] = useState<File | null>(null)
  const [savingSettings, setSavingSettings] = useState(false)

  const pendingIncomeCount = submissions.filter(
    (s) => s.status === 'pending'
  ).length
  const actionableExpenseCount = expenses.filter(
    (e) => e.status === 'pending' || e.status === 'receipt_uploaded'
  ).length

  function notify(res: { error?: string; success?: string }) {
    if (res.error) toast.error(res.error)
    else if (res.success) toast.success(res.success)
  }

  async function handleApproveIncome(id: string) {
    setBusyId(id)
    try {
      const res = await verifyIncomeSubmissionAction({
        submissionId: id,
        decision: 'approved',
      })
      notify(res)
    } finally {
      setBusyId(null)
    }
  }

  async function handleApproveExpense(id: string) {
    setBusyId(id)
    try {
      const res = await reviewExpenseRequestAction({
        requestId: id,
        decision: 'approved',
      })
      notify(res)
    } finally {
      setBusyId(null)
    }
  }

  async function handleFinalizeExpense(id: string) {
    setBusyId(id)
    try {
      const res = await finalizeExpenseReceiptAction({ requestId: id })
      notify(res)
    } finally {
      setBusyId(null)
    }
  }

  async function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault()
    if (!rejectModal) return
    setBusyId(rejectModal.id)
    try {
      const res =
        rejectModal.type === 'income'
          ? await verifyIncomeSubmissionAction({
              submissionId: rejectModal.id,
              decision: 'rejected',
              rejectionReason: rejectReason,
            })
          : await reviewExpenseRequestAction({
              requestId: rejectModal.id,
              decision: 'rejected',
              rejectionReason: rejectReason,
            })
      notify(res)
      if (!res.error) {
        setRejectModal(null)
        setRejectReason('')
      }
    } finally {
      setBusyId(null)
    }
  }

  async function handleCreateDirectExpense(e: React.FormEvent) {
    e.preventDefault()
    if (!directFile) {
      toast.error('Pilih foto nota belanja terlebih dahulu.')
      return
    }
    setSavingDirect(true)
    try {
      const uploaded = await uploadProofFile(
        directFile,
        adminProfile.id,
        'receipts'
      )
      if (uploaded.error || !uploaded.publicUrl) {
        toast.error(uploaded.error || 'Gagal mengunggah nota.')
        setSavingDirect(false)
        return
      }
      const res = await createDirectExpenseAction({
        title: directTitle,
        category: directCat,
        amount: Number(directAmount),
        description: directDesc,
        receiptUrl: uploaded.publicUrl,
      })
      notify(res)
      if (res.success) {
        setDirectTitle('')
        setDirectAmount('')
        setDirectDesc('')
        setDirectFile(null)
        setDirectOpen(false)
      }
    } finally {
      setSavingDirect(false)
    }
  }

  async function handleCreatePeriod(e: React.FormEvent) {
    e.preventDefault()
    setCreatingPeriod(true)
    try {
      const res = await createBillingPeriodAction({
        name: periodName,
        periodType,
        amount: Number(periodAmount),
        dueDate: periodDueDate,
        description: periodDesc,
      })
      notify(res)
      if (res.success) {
        setPeriodName('')
        setPeriodDueDate('')
        setPeriodDesc('')
      }
    } finally {
      setCreatingPeriod(false)
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault()
    setSavingSettings(true)
    try {
      let qrisUrl = settings?.qris_url ?? null
      if (qrisFile) {
        const up = await uploadProofFile(qrisFile, adminProfile.id, 'qris')
        if (up.error || !up.publicUrl) {
          toast.error(up.error || 'Gagal mengunggah QRIS.')
          setSavingSettings(false)
          return
        }
        qrisUrl = up.publicUrl
      }

      const res = await updateClassSettingsAction({
        className,
        classSubtitle,
        bankName,
        accountNumber,
        accountHolder,
        defaultKasAmount: Number(defaultKasAmount),
        qrisUrl,
      })
      notify(res)
      if (res.success) setQrisFile(null)
    } finally {
      setSavingSettings(false)
    }
  }

  return (
    <div className="space-y-6">
      <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="income">
            Kas Masuk
            {pendingIncomeCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px]">
                {pendingIncomeCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="expenses">
            Pengajuan &amp; Nota
            {actionableExpenseCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px]">
                {actionableExpenseCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="periods">
            <Calendar className="size-3.5" />
            Periode Kas
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="size-3.5" />
            Pengaturan &amp; Anggota
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: VERIFIKASI KAS MASUK */}
        <TabsContent value="income" className="mt-4">
          <div className="overflow-hidden rounded-lg border">
            {submissions.length === 0 ? (
              <div className="text-muted-foreground px-6 py-14 text-center text-xs">
                Belum ada bukti pembayaran yang masuk dari anggota.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Anggota</TableHead>
                    <TableHead>Periode / Kategori</TableHead>
                    <TableHead>Nominal</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-4 text-right">Tindakan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {submissions.map((sub) => {
                    const isBusy = busyId === sub.id
                    return (
                      <TableRow key={sub.id}>
                        <TableCell className="pl-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="size-7 border">
                              <AvatarFallback className="text-[11px]">
                                {getInitials(
                                  sub.profiles?.full_name || sub.profiles?.email
                                )}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">
                                {sub.profiles?.full_name ||
                                  sub.profiles?.email ||
                                  'Anggota'}
                              </p>
                              <p className="text-muted-foreground text-xs">
                                {sub.profiles?.nim
                                  ? `${sub.profiles.nim} • `
                                  : ''}
                                {formatDateId(sub.created_at, true)}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <p className="font-medium text-xs sm:text-sm">
                            {sub.billing_periods?.name ||
                              INCOME_CATEGORY_LABELS[sub.category] ||
                              'Pemasukan Kas'}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {PAYMENT_METHOD_LABELS[sub.payment_method] ||
                              sub.payment_method}
                            {sub.notes ? ` • "${sub.notes}"` : ''}
                          </p>
                        </TableCell>

                        <TableCell className="font-medium tabular-nums whitespace-nowrap">
                          {formatRupiah(sub.amount)}
                        </TableCell>

                        <TableCell>
                          <IncomeStatusBadge status={sub.status} />
                        </TableCell>

                        <TableCell className="pr-4 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <ProofViewerButton
                              url={sub.proof_url}
                              label="Bukti"
                              title={`Bukti Transfer — ${sub.profiles?.full_name || ''}`}
                              compact
                            />
                            {sub.status === 'pending' && (
                              <>
                                <Button
                                  size="sm"
                                  className="h-7 text-xs"
                                  disabled={isBusy}
                                  onClick={() => handleApproveIncome(sub.id)}
                                >
                                  {isBusy ? (
                                    <Loader2 className="size-3 animate-spin" />
                                  ) : (
                                    <Check className="size-3" />
                                  )}
                                  Setujui
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setRejectReason('')
                                    setRejectModal({
                                      type: 'income',
                                      id: sub.id,
                                      title: `Tolak bukti bayar ${sub.profiles?.full_name || ''}`,
                                    })
                                  }}
                                >
                                  <X className="size-3" />
                                  Tolak
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>

        {/* TAB 2: PENGAJUAN & NOTA */}
        <TabsContent value="expenses" className="mt-4 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground text-xs">
              Pengeluaran resmi tercatat ke Buku Kas setelah foto nota
              dikonfirmasi.
            </p>
            <Button size="sm" onClick={() => setDirectOpen(true)}>
              <Plus className="size-4" />
              Catat Belanja Langsung + Nota
            </Button>
          </div>

          {expenses.length === 0 ? (
            <Card className="py-12 text-center">
              <CardContent className="text-muted-foreground text-xs">
                Belum ada pengajuan dana dari anggota kelas.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3.5">
              {expenses.map((exp) => {
                const isBusy = busyId === exp.id
                return (
                  <Card key={exp.id} className="py-5">
                    <CardContent className="space-y-3.5">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold">
                              {exp.title}
                            </h3>
                            <ExpenseStatusBadge status={exp.status} />
                          </div>
                          <p className="text-muted-foreground mt-1 text-xs">
                            Pemohon:{' '}
                            <span className="text-foreground font-medium">
                              {exp.requester?.full_name || exp.requester?.email}
                            </span>{' '}
                            &bull; {formatDateId(exp.created_at, true)}
                            {exp.target_account
                              ? ` • Pencairan: ${exp.target_account}`
                              : ''}
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="text-base font-semibold tabular-nums">
                            {formatRupiah(exp.realized_amount ?? exp.amount)}
                          </p>
                          {exp.realized_amount &&
                            Number(exp.realized_amount) !==
                              Number(exp.amount) && (
                              <p className="text-muted-foreground text-xs tabular-nums">
                                Awal: {formatRupiah(exp.amount)}
                              </p>
                            )}
                        </div>
                      </div>

                      <p className="bg-muted/40 rounded-lg border p-3 text-xs">
                        {exp.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          {exp.receipt_url && (
                            <ProofViewerButton
                              url={exp.receipt_url}
                              label="Periksa Foto Nota"
                              title={`Nota: ${exp.title}`}
                              compact
                            />
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {exp.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleApproveExpense(exp.id)}
                              >
                                {isBusy ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <Check className="size-3.5" />
                                )}
                                Setujui
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() => {
                                  setRejectReason('')
                                  setRejectModal({
                                    type: 'expense',
                                    id: exp.id,
                                    title: `Tolak pengajuan "${exp.title}"`,
                                  })
                                }}
                              >
                                <X className="size-3.5" />
                                Tolak
                              </Button>
                            </>
                          )}

                          {exp.status === 'receipt_uploaded' && (
                            <Button
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleFinalizeExpense(exp.id)}
                            >
                              {isBusy ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Receipt className="size-3.5" />
                              )}
                              Verifikasi Nota &amp; Catat ke Kas
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* TAB 3: PERIODE TAGIHAN KAS */}
        <TabsContent value="periods" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Buka Periode Baru</CardTitle>
                <CardDescription>
                  Otomatis tampil di Ceklis Kas seluruh anggota
                </CardDescription>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleCreatePeriod} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="p-name">Nama Periode Tagihan</Label>
                    <Input
                      id="p-name"
                      required
                      value={periodName}
                      onChange={(e) => setPeriodName(e.target.value)}
                      placeholder="Kas Minggu 1 - Desember"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Jenis</Label>
                      <Select
                        value={periodType}
                        onValueChange={(v) => setPeriodType(v as PeriodType)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="weekly">Mingguan</SelectItem>
                          <SelectItem value="monthly">Bulanan</SelectItem>
                          <SelectItem value="event">Event / Agenda</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="p-amount">Nominal (Rp)</Label>
                      <Input
                        id="p-amount"
                        type="number"
                        min={1000}
                        step={500}
                        required
                        value={periodAmount}
                        onChange={(e) => setPeriodAmount(e.target.value)}
                        className="tabular-nums font-medium"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="p-due">
                      Jatuh Tempo{' '}
                      <span className="text-muted-foreground font-normal">
                        (Opsional)
                      </span>
                    </Label>
                    <Input
                      id="p-due"
                      type="date"
                      value={periodDueDate}
                      onChange={(e) => setPeriodDueDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="p-desc">Keterangan</Label>
                    <Input
                      id="p-desc"
                      value={periodDesc}
                      onChange={(e) => setPeriodDesc(e.target.value)}
                      placeholder="Keterangan opsional..."
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={creatingPeriod}
                  >
                    {creatingPeriod ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Plus />
                    )}
                    Buat Periode Kas
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="lg:col-span-3 space-y-3">
              <div className="overflow-hidden rounded-lg border">
                {periods.length === 0 ? (
                  <div className="text-muted-foreground px-6 py-12 text-center text-xs">
                    Belum ada periode tagihan yang dibuat.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Periode</TableHead>
                        <TableHead>Tagihan</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="pr-4 text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {periods.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="pl-4">
                            <p className="font-medium">{p.name}</p>
                            <p className="text-muted-foreground text-xs">
                              {PERIOD_TYPE_LABELS[p.period_type]}
                              {p.due_date
                                ? ` • Tempo ${formatDateId(p.due_date)}`
                                : ''}
                            </p>
                          </TableCell>
                          <TableCell className="font-medium tabular-nums whitespace-nowrap">
                            {formatRupiah(p.amount)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {p.is_active ? 'Aktif' : 'Ditutup'}
                            </Badge>
                          </TableCell>
                          <TableCell className="pr-4 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              disabled={busyId === p.id}
                              onClick={async () => {
                                setBusyId(p.id)
                                const res = await toggleBillingPeriodAction(
                                  p.id,
                                  !p.is_active
                                )
                                notify(res)
                                setBusyId(null)
                              }}
                            >
                              <Power className="size-3" />
                              {p.is_active ? 'Tutup' : 'Aktifkan'}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* TAB 4: PENGATURAN REKENING, QRIS & ANGGOTA */}
        <TabsContent value="settings" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Identitas Kelas, Rekening &amp; QRIS</CardTitle>
                <CardDescription>
                  Ditampilkan di halaman Dashboard dan Bayar Kas anggota
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="s-name">Nama Kelas / Organisasi</Label>
                    <Input
                      id="s-name"
                      required
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="s-sub">Subjudul / Semester</Label>
                    <Input
                      id="s-sub"
                      value={classSubtitle}
                      onChange={(e) => setClassSubtitle(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="s-bank">Nama Bank / E-Wallet</Label>
                      <Input
                        id="s-bank"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="BCA / SeaBank / Dana"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="s-acc">Nomor Rekening / No. HP</Label>
                      <Input
                        id="s-acc"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="1234567890"
                        className="font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="s-holder">Atas Nama</Label>
                      <Input
                        id="s-holder"
                        value={accountHolder}
                        onChange={(e) => setAccountHolder(e.target.value)}
                        placeholder="Nama Bendahara"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="s-def">Nominal Kas Default (Rp)</Label>
                      <Input
                        id="s-def"
                        type="number"
                        min={0}
                        step={500}
                        value={defaultKasAmount}
                        onChange={(e) => setDefaultKasAmount(e.target.value)}
                        className="tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="s-qris">
                      Upload Gambar QRIS Kelas{' '}
                      <span className="text-muted-foreground font-normal">
                        (Opsional)
                      </span>
                    </Label>
                    <Input
                      id="s-qris"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setQrisFile(e.target.files?.[0] ?? null)}
                    />
                    {settings?.qris_url && (
                      <div className="pt-1">
                        <ProofViewerButton
                          url={settings.qris_url}
                          label="Lihat QRIS Saat Ini"
                          title="QRIS Kelas Saat Ini"
                          compact
                        />
                      </div>
                    )}
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={savingSettings}
                  >
                    {savingSettings && <Loader2 className="animate-spin" />}
                    Simpan Pengaturan Kelas
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="overflow-hidden rounded-lg border h-fit">
              <div className="border-b px-4 py-3.5">
                <h3 className="text-sm font-semibold">
                  Daftar Anggota Kelas ({members.length})
                </h3>
                <p className="text-muted-foreground text-xs">
                  Atur hak akses Wakil Bendahara bila diperlukan
                </p>
              </div>
              <div className="max-h-[500px] overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4">Anggota</TableHead>
                      <TableHead className="pr-4 text-right">Peran</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="pl-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="size-7 border">
                              <AvatarFallback className="text-[11px]">
                                {getInitials(m.full_name || m.email)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                {m.full_name || m.email}
                              </p>
                              <p className="text-muted-foreground truncate text-xs">
                                {m.nim ? `${m.nim} • ` : ''}
                                {m.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="pr-4 text-right">
                          {m.id === adminProfile.id ? (
                            <Badge variant="secondary">Bendahara (Anda)</Badge>
                          ) : (
                            <div className="inline-block w-32 text-left">
                              <Select
                                value={m.role}
                                onValueChange={async (val) => {
                                  const res = await updateMemberRoleAction(
                                    m.id,
                                    val as 'admin' | 'member'
                                  )
                                  notify(res)
                                }}
                              >
                                <SelectTrigger className="h-8 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="member">Anggota</SelectItem>
                                  <SelectItem value="admin">
                                    Bendahara
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog: Catat Pengeluaran Langsung */}
      <Dialog open={directOpen} onOpenChange={setDirectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Catat Belanja Langsung + Nota</DialogTitle>
            <DialogDescription>
              Gunakan fitur ini jika Bendahara berbelanja langsung kebutuhan
              kelas dan sudah memegang struk/nota asli.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateDirectExpense} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="d-title">Judul Pengeluaran</Label>
              <Input
                id="d-title"
                required
                value={directTitle}
                onChange={(e) => setDirectTitle(e.target.value)}
                placeholder="Fotokopi Modul Praktikum"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="d-cat">Kategori</Label>
                <Input
                  id="d-cat"
                  value={directCat}
                  onChange={(e) => setDirectCat(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="d-amount">Nominal Nota (Rp)</Label>
                <Input
                  id="d-amount"
                  type="number"
                  min={500}
                  required
                  value={directAmount}
                  onChange={(e) => setDirectAmount(e.target.value)}
                  className="tabular-nums font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="d-desc">Rincian Singkat</Label>
              <Textarea
                id="d-desc"
                rows={2}
                value={directDesc}
                onChange={(e) => setDirectDesc(e.target.value)}
                placeholder="Keterangan barang yang dibeli..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="d-file">Foto Nota / Struk Asli</Label>
              <Input
                id="d-file"
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setDirectFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDirectOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={savingDirect}>
                {savingDirect && <Loader2 className="animate-spin" />}
                Simpan ke Buku Kas
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Alasan Penolakan */}
      <Dialog
        open={Boolean(rejectModal)}
        onOpenChange={(open) => !open && setRejectModal(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{rejectModal?.title}</DialogTitle>
            <DialogDescription>
              Alasan ini akan ditampilkan kepada anggota yang bersangkutan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmReject} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reject-reason">Alasan Penolakan</Label>
              <Textarea
                id="reject-reason"
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Screenshot buram / nominal transfer tidak sesuai..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectModal(null)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={busyId === rejectModal?.id}
              >
                Konfirmasi Tolak
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
