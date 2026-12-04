'use client'

import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts'
import type { Transaction } from '@/lib/types'
import { formatRupiah } from '@/lib/utils'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface KasDashboardChartsProps {
  transactions: Transaction[]
  currentBalance: number
  pendingDisbursementTotal: number
  referenceDateIso: string
}

const areaChartConfig = {
  income: {
    label: 'Kas Masuk',
    color: 'var(--chart-2)',
  },
  expense: {
    label: 'Kas Keluar',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig

const DONUT_COLORS = [
  'var(--chart-2)',
  'var(--chart-1)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

function formatCompactRupiah(val: number): string {
  if (val >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(val % 1_000_000 === 0 ? 0 : 1)}jt`
  }
  if (val >= 1_000) {
    return `${Math.round(val / 1_000)}rb`
  }
  return String(val)
}

export function KasDashboardCharts({
  transactions,
  currentBalance,
  pendingDisbursementTotal,
  referenceDateIso,
}: KasDashboardChartsProps) {
  const [range, setRange] = useState<'30d' | '90d' | '180d'>('30d')

  // 1. Build time-series data for Interactive Area Chart
  const areaData = useMemo(() => {
    const refDate = new Date(referenceDateIso)
    const endDay = new Date(
      refDate.getFullYear(),
      refDate.getMonth(),
      refDate.getDate()
    )

    if (range === '30d') {
      // 15 titik per 2 hari selama 30 hari terakhir agar kurva halus & label bersih
      const buckets: {
        label: string
        startMs: number
        endMs: number
        income: number
        expense: number
      }[] = []

      for (let i = 14; i >= 0; i--) {
        const bucketEnd = new Date(endDay)
        bucketEnd.setDate(endDay.getDate() - i * 2)
        bucketEnd.setHours(23, 59, 59, 999)

        const bucketStart = new Date(bucketEnd)
        bucketStart.setDate(bucketEnd.getDate() - 1)
        bucketStart.setHours(0, 0, 0, 0)

        const label = new Intl.DateTimeFormat('id-ID', {
          day: 'numeric',
          month: 'short',
        }).format(bucketEnd)

        buckets.push({
          label,
          startMs: bucketStart.getTime(),
          endMs: bucketEnd.getTime(),
          income: 0,
          expense: 0,
        })
      }

      for (const tx of transactions) {
        const ms = new Date(tx.created_at).getTime()
        const found = buckets.find((b) => ms >= b.startMs && ms <= b.endMs)
        if (found) {
          if (tx.type === 'income') found.income += Number(tx.amount)
          else found.expense += Number(tx.amount)
        }
      }

      return buckets.map(({ label, income, expense }) => ({
        label,
        income,
        expense,
      }))
    }

    // 90d (12 minggu) atau 180d (6 bulan)
    if (range === '90d') {
      const weeks: {
        label: string
        startMs: number
        endMs: number
        income: number
        expense: number
      }[] = []

      for (let i = 11; i >= 0; i--) {
        const wEnd = new Date(endDay)
        wEnd.setDate(endDay.getDate() - i * 7)
        wEnd.setHours(23, 59, 59, 999)

        const wStart = new Date(wEnd)
        wStart.setDate(wEnd.getDate() - 6)
        wStart.setHours(0, 0, 0, 0)

        const label = new Intl.DateTimeFormat('id-ID', {
          day: 'numeric',
          month: 'short',
        }).format(wEnd)

        weeks.push({
          label,
          startMs: wStart.getTime(),
          endMs: wEnd.getTime(),
          income: 0,
          expense: 0,
        })
      }

      for (const tx of transactions) {
        const ms = new Date(tx.created_at).getTime()
        const found = weeks.find((b) => ms >= b.startMs && ms <= b.endMs)
        if (found) {
          if (tx.type === 'income') found.income += Number(tx.amount)
          else found.expense += Number(tx.amount)
        }
      }

      return weeks.map(({ label, income, expense }) => ({
        label,
        income,
        expense,
      }))
    }

    // 180d -> 6 Bulan terakhir
    const months: {
      key: string
      label: string
      income: number
      expense: number
    }[] = []

    for (let i = 5; i >= 0; i--) {
      const d = new Date(endDay.getFullYear(), endDay.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${d.getMonth()}`
      const label = new Intl.DateTimeFormat('id-ID', {
        month: 'short',
        year: '2-digit',
      }).format(d)
      months.push({ key, label, income: 0, expense: 0 })
    }

    for (const tx of transactions) {
      const d = new Date(tx.created_at)
      const key = `${d.getFullYear()}-${d.getMonth()}`
      const found = months.find((m) => m.key === key)
      if (found) {
        if (tx.type === 'income') found.income += Number(tx.amount)
        else found.expense += Number(tx.amount)
      }
    }

    return months.map(({ label, income, expense }) => ({
      label,
      income,
      expense,
    }))
  }, [transactions, range, referenceDateIso])

  // 2. Build Donut Breakdown (Expense Categories if expenses exist, otherwise Cash Composition)
  const donutInfo = useMemo(() => {
    const expenseTxs = transactions.filter((t) => t.type === 'expense')

    if (expenseTxs.length > 0) {
      const byCat = new Map<string, number>()
      for (const tx of expenseTxs) {
        const cat = tx.category?.trim() || 'Operasional'
        byCat.set(cat, (byCat.get(cat) ?? 0) + Number(tx.amount))
      }

      const sorted = Array.from(byCat.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5)

      const total = sorted.reduce((s, item) => s + item.value, 0)
      return {
        mode: 'expense' as const,
        title: 'Alokasi Pengeluaran',
        subtitle: 'Distribusi kas keluar berdasarkan kategori kebutuhan',
        centerLabel: 'Total Keluar',
        centerValue: formatCompactRupiah(total),
        items: sorted.map((item, idx) => ({
          ...item,
          fill: DONUT_COLORS[idx % DONUT_COLORS.length],
          pct: total > 0 ? Math.round((item.value / total) * 100) : 0,
        })),
      }
    }

    // Jika belum ada pengeluaran, tampilkan Komposisi Dana Kas (Saldo Bebas vs Dana Sedang Cair)
    const freeCash = Math.max(0, currentBalance - pendingDisbursementTotal)
    const reserved = Math.max(0, pendingDisbursementTotal)

    if (freeCash === 0 && reserved === 0) {
      return {
        mode: 'empty' as const,
        title: 'Komposisi Dana Kas',
        subtitle: 'Proporsi kas akan tampil setelah ada mutasi masuk',
        centerLabel: 'Saldo Kas',
        centerValue: 'Rp 0',
        items: [
          {
            name: 'Belum ada mutasi',
            value: 1,
            fill: 'var(--muted)',
            pct: 0,
          },
        ],
      }
    }

    const rawItems = [
      { name: 'Saldo Bebas', value: freeCash, fill: DONUT_COLORS[0] },
      ...(reserved > 0
        ? [{ name: 'Menunggu Nota', value: reserved, fill: DONUT_COLORS[1] }]
        : []),
    ]
    const total = freeCash + reserved

    return {
      mode: 'balance' as const,
      title: 'Komposisi Dana Kas',
      subtitle: 'Proporsi saldo bebas dan dana cair menunggu nota',
      centerLabel: 'Total Kas',
      centerValue: formatCompactRupiah(total),
      items: rawItems.map((item) => ({
        ...item,
        pct: total > 0 ? Math.round((item.value / total) * 100) : 0,
      })),
    }
  }, [transactions, currentBalance, pendingDisbursementTotal])

  const donutConfig = useMemo(() => {
    const cfg: ChartConfig = {}
    for (const item of donutInfo.items) {
      cfg[item.name] = { label: item.name, color: item.fill }
    }
    return cfg
  }, [donutInfo])

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Interactive Area Chart (shadcn dashboard-01 style) */}
      <Card className="lg:col-span-8">
        <CardHeader>
          <CardTitle>Tren Arus Kas</CardTitle>
          <CardDescription>
            Perbandingan kas masuk dan kas keluar dari waktu ke waktu
          </CardDescription>
          <CardAction>
            <Tabs
              value={range}
              onValueChange={(v) => setRange(v as '30d' | '90d' | '180d')}
            >
              <TabsList className="h-8">
                <TabsTrigger value="30d" className="px-2.5 text-xs">
                  30 Hari
                </TabsTrigger>
                <TabsTrigger value="90d" className="px-2.5 text-xs">
                  3 Bulan
                </TabsTrigger>
                <TabsTrigger value="180d" className="px-2.5 text-xs">
                  6 Bulan
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </CardAction>
        </CardHeader>

        <CardContent className="px-2 pt-2 sm:px-6">
          <ChartContainer
            config={areaChartConfig}
            className="aspect-auto h-[250px] w-full"
          >
            <AreaChart
              data={areaData}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="fillIncome" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-income)"
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-income)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
                <linearGradient id="fillExpense" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-expense)"
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-expense)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={24}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                width={48}
                tickFormatter={(v) => formatCompactRupiah(Number(v))}
              />
              <ChartTooltip
                cursor={{ strokeDasharray: '4 4' }}
                content={
                  <ChartTooltipContent
                    indicator="dot"
                    valueFormatter={(v) => formatRupiah(v)}
                  />
                }
              />
              <Area
                dataKey="expense"
                name="Kas Keluar"
                type="monotone"
                fill="url(#fillExpense)"
                stroke="var(--color-expense)"
                strokeWidth={2}
              />
              <Area
                dataKey="income"
                name="Kas Masuk"
                type="monotone"
                fill="url(#fillIncome)"
                stroke="var(--color-income)"
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>

          <div className="mt-3 flex items-center justify-center gap-6 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: 'var(--chart-2)' }}
              />
              Kas Masuk
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: 'var(--chart-1)' }}
              />
              Kas Keluar
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Donut Breakdown Chart (shadcn pie-donut-text style) */}
      <Card className="flex flex-col justify-between lg:col-span-4">
        <CardHeader className="pb-0">
          <CardTitle>{donutInfo.title}</CardTitle>
          <CardDescription>{donutInfo.subtitle}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-2">
          <div className="relative mx-auto h-[185px] w-full max-w-[220px]">
            <ChartContainer
              config={donutConfig}
              className="aspect-square h-full w-full"
            >
              <PieChart>
                {donutInfo.mode !== 'empty' && (
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        hideLabel
                        valueFormatter={(v) => formatRupiah(v)}
                      />
                    }
                  />
                )}
                <Pie
                  data={donutInfo.items}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={80}
                  paddingAngle={donutInfo.items.length > 1 ? 3 : 0}
                  strokeWidth={0}
                >
                  {donutInfo.items.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>

            {/* Center Donut Metric */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-muted-foreground text-[11px]">
                {donutInfo.centerLabel}
              </span>
              <span className="text-lg font-semibold tracking-tight tabular-nums">
                {donutInfo.centerValue}
              </span>
            </div>
          </div>

          {donutInfo.mode === 'empty' ? (
            <p className="text-muted-foreground text-center text-xs">
              Belum ada transaksi tercatat
            </p>
          ) : (
            <div className="space-y-2 border-t pt-3">
              {donutInfo.items.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.fill }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="text-muted-foreground shrink-0 font-mono tabular-nums">
                    {item.pct}% &bull; {formatRupiah(item.value)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
