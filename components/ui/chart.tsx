'use client'

import * as React from 'react'
import * as RechartsPrimitive from 'recharts'
import { cn } from '@/lib/utils'

export type ChartConfig = {
  [k in string]: {
    label?: React.ReactNode
    color?: string
  }
}

type ChartContextProps = {
  config: ChartConfig
}

const ChartContext = React.createContext<ChartContextProps | null>(null)

function useChart() {
  const context = React.useContext(ChartContext)
  if (!context) {
    throw new Error('useChart must be used within a <ChartContainer />')
  }
  return context
}

function ChartContainer({
  id,
  className,
  children,
  config,
  ...props
}: React.ComponentProps<'div'> & {
  config: ChartConfig
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >['children']
}) {
  const uniqueId = React.useId()
  const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`

  const inlineVars = React.useMemo(() => {
    const vars: Record<string, string> = {}
    for (const [key, item] of Object.entries(config)) {
      if (item.color) {
        vars[`--color-${key}`] = item.color
      }
    }
    return vars as React.CSSProperties
  }, [config])

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        style={inlineVars}
        className={cn(
          "[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/60 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted/60 flex aspect-video justify-center text-xs [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
          className
        )}
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

const ChartTooltip = RechartsPrimitive.Tooltip

interface TooltipPayloadItem {
  name?: string | number
  dataKey?: string | number
  value?: number | string
  color?: string
  payload?: Record<string, unknown>
}

interface CustomTooltipProps {
  active?: boolean
  payload?: ReadonlyArray<TooltipPayloadItem>
  label?: string | number
  hideLabel?: boolean
  indicator?: 'dot' | 'line'
  valueFormatter?: (value: number) => string
  className?: string
}

function ChartTooltipContent({
  active,
  payload,
  label,
  hideLabel = false,
  indicator = 'dot',
  valueFormatter,
  className,
}: CustomTooltipProps) {
  const { config } = useChart()

  if (!active || !payload?.length) {
    return null
  }

  return (
    <div
      className={cn(
        'border-border/60 bg-background grid min-w-[10rem] items-start gap-1.5 rounded-lg border px-3 py-2 text-xs shadow-xl',
        className
      )}
    >
      {!hideLabel && label !== undefined && (
        <div className="font-medium text-foreground">{String(label)}</div>
      )}
      <div className="grid gap-1.5">
        {payload.map((item, idx) => {
          const key = String(item.dataKey ?? item.name ?? idx)
          const cfg = config[key]
          const indicatorColor =
            item.color ||
            (typeof item.payload?.fill === 'string'
              ? item.payload.fill
              : undefined) ||
            cfg?.color ||
            'var(--primary)'
          const rawNum = Number(item.value ?? 0)
          const formattedValue = valueFormatter
            ? valueFormatter(rawNum)
            : rawNum.toLocaleString('id-ID')

          return (
            <div
              key={key}
              className="flex w-full items-center justify-between gap-4"
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'shrink-0 rounded-[2px]',
                    indicator === 'dot' ? 'size-2.5 rounded-full' : 'h-3 w-1'
                  )}
                  style={{ backgroundColor: indicatorColor }}
                />
                <span className="text-muted-foreground">
                  {cfg?.label ?? item.name ?? key}
                </span>
              </div>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {formattedValue}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { ChartContainer, ChartTooltip, ChartTooltipContent }
