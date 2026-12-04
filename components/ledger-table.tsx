'use client'

import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Search,
  ReceiptText,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Transaction } from '@/lib/types'
import { formatDateId, formatRupiah, INCOME_CATEGORY_LABELS } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ProofViewerButton } from './proof-viewer-modal'

export function LedgerTable({ transactions }: { transactions: Transaction[] }) {
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>(
    'all'
  )
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return transactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false
      if (!q) return true
      return (
        tx.description.toLowerCase().includes(q) ||
        (tx.category ?? '').toLowerCase().includes(q) ||
        (tx.actor_name ?? '').toLowerCase().includes(q)
      )
    })
  }, [transactions, filterType, query])

  function handleExportCsv() {
    const headers = [
      'Tanggal',
      'Tipe',
      'Kategori',
      'Deskripsi',
      'Nominal (Rp)',
      'Bukti URL',
    ]
    const rows = filtered.map((tx) => [
      formatDateId(tx.created_at, true),
      tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      tx.category ?? '-',
      `"${tx.description.replace(/"/g, '""')}"`,
      tx.type === 'income' ? String(tx.amount) : `-${tx.amount}`,
      tx.proof_url ?? '-',
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'laporan-kas-kelas.csv'
    link.click()
    URL.revokeObjectURL(url)
    toast.success('Laporan CSV mutasi kas berhasil diunduh')
  }

  return (
    <div className="space-y-4">
      {/* Toolbar (exact dashboard-01 DataTable toolbar) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filterType}
          onValueChange={(v) => setFilterType(v as 'all' | 'income' | 'expense')}
        >
          <TabsList>
            <TabsTrigger value="all">Semua Mutasi</TabsTrigger>
            <TabsTrigger value="income">Kas Masuk</TabsTrigger>
            <TabsTrigger value="expense">Kas Keluar</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari transaksi..."
              className="h-8 pl-8 text-xs md:text-xs"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
          >
            <Download className="size-3.5" />
            <span className="hidden sm:inline">Unduh CSV</span>
          </Button>
        </div>
      </div>

      {/* Bordered Rounded Table Container (exact dashboard-01 style) */}
      <div className="overflow-hidden rounded-lg border">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="bg-muted text-muted-foreground mb-3 flex size-10 items-center justify-center rounded-lg border">
              <ReceiptText className="size-5" />
            </div>
            <p className="text-sm font-medium">Belum ada catatan mutasi</p>
            <p className="text-muted-foreground mt-1 max-w-sm text-xs">
              Mutasi kas otomatis tercatat ketika Bendahara menyetujui bukti
              pembayaran atau memverifikasi nota belanja.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Deskripsi Transaksi</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Lampiran</TableHead>
                <TableHead className="pr-4 text-right">Nominal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((tx) => {
                const isIncome = tx.type === 'income'
                const catLabel =
                  (tx.category && INCOME_CATEGORY_LABELS[tx.category]) ||
                  tx.category ||
                  (isIncome ? 'Kas Masuk' : 'Pengeluaran')

                return (
                  <TableRow key={tx.id}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-2.5">
                        <div className="bg-muted text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-md border">
                          {isIncome ? (
                            <ArrowDownLeft className="size-3.5" />
                          ) : (
                            <ArrowUpRight className="size-3.5" />
                          )}
                        </div>
                        <span className="font-medium line-clamp-2">
                          {tx.description}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="text-muted-foreground px-1.5 font-normal"
                      >
                        {catLabel}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                      {formatDateId(tx.created_at, true)}
                    </TableCell>
                    <TableCell>
                      {tx.proof_url ? (
                        <ProofViewerButton
                          url={tx.proof_url}
                          label={isIncome ? 'Bukti' : 'Nota'}
                          title={tx.description}
                          compact
                        />
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell
                      className={`pr-4 text-right font-medium tabular-nums whitespace-nowrap ${
                        isIncome
                          ? 'text-foreground'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {isIncome ? '+' : '-'} {formatRupiah(tx.amount)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
