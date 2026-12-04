'use client'

import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import type { BillingPeriod, IncomeSubmission } from '@/lib/types'
import {
  Card,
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

interface PeriodComparisonChartProps {
  periods: BillingPeriod[]
  totalMembers: number
  submissions: Pick<
    IncomeSubmission,
    'user_id' | 'billing_period_id' | 'status'
  >[]
}

const barChartConfig = {
  lunas: {
    label: 'Lunas',
    color: 'var(--chart-2)',
  },
  belum: {
    label: 'Belum Lunas',
    color: 'var(--muted-foreground)',
  },
} satisfies ChartConfig

export function PeriodComparisonChart({
  periods,
  totalMembers,
  submissions,
}: PeriodComparisonChartProps) {
  const data = useMemo(() => {
    const recent = [...periods].slice(0, 6).reverse()

    return recent.map((period) => {
      const approvedUsers = new Set<string>()
      for (const s of submissions) {
        if (s.billing_period_id === period.id && s.status === 'approved') {
          approvedUsers.add(s.user_id)
        }
      }
      const lunas = approvedUsers.size
      const belum = Math.max(0, totalMembers - lunas)
      const shortName =
        period.name.length > 18 ? `${period.name.slice(0, 16)}…` : period.name

      return {
        name: shortName,
        lunas,
        belum,
      }
    })
  }, [periods, submissions, totalMembers])

  if (data.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Perbandingan Pelunasan per Periode</CardTitle>
        <CardDescription>
          Jumlah anggota lunas dibanding belum lunas pada periode terbaru
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={barChartConfig}
          className="aspect-auto h-[210px] w-full"
        >
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  indicator="dot"
                  valueFormatter={(v) => `${v} anggota`}
                />
              }
            />
            <Bar
              dataKey="lunas"
              stackId="a"
              fill="var(--color-lunas)"
              radius={[0, 0, 4, 4]}
              maxBarSize={44}
            />
            <Bar
              dataKey="belum"
              stackId="a"
              fill="var(--border)"
              radius={[4, 4, 0, 0]}
              maxBarSize={44}
            />
          </BarChart>
        </ChartContainer>

        <div className="mt-3 flex items-center justify-center gap-6 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: 'var(--chart-2)' }}
            />
            Lunas
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: 'var(--border)' }}
            />
            Belum Lunas
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
