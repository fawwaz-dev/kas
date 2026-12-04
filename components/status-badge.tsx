import {
  CheckCircle2,
  Loader,
  XCircle,
  CircleDashed,
  CircleAlert,
  FileCheck2,
} from 'lucide-react'
import type { ExpenseStatus, SubmissionStatus } from '@/lib/types'
import { Badge } from '@/components/ui/badge'

export function IncomeStatusBadge({
  status,
}: {
  status: SubmissionStatus | 'unpaid'
}) {
  if (status === 'approved') {
    return (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        <CheckCircle2 className="fill-green-500 text-white dark:fill-green-400 dark:text-zinc-950" />
        Lunas
      </Badge>
    )
  }
  if (status === 'pending') {
    return (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        <Loader className="text-amber-500" />
        Menunggu Cek
      </Badge>
    )
  }
  if (status === 'rejected') {
    return (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        <XCircle className="text-destructive" />
        Ditolak
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="text-muted-foreground px-1.5">
      <CircleDashed className="text-muted-foreground" />
      Belum Bayar
    </Badge>
  )
}

export function ExpenseStatusBadge({ status }: { status: ExpenseStatus }) {
  if (status === 'completed') {
    return (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        <CheckCircle2 className="fill-green-500 text-white dark:fill-green-400 dark:text-zinc-950" />
        Tercatat di Kas
      </Badge>
    )
  }
  if (status === 'receipt_uploaded') {
    return (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        <FileCheck2 className="text-foreground" />
        Nota Diupload
      </Badge>
    )
  }
  if (status === 'approved') {
    return (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        <CircleAlert className="text-amber-500" />
        Wajib Upload Nota
      </Badge>
    )
  }
  if (status === 'rejected') {
    return (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        <XCircle className="text-destructive" />
        Ditolak
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="text-muted-foreground px-1.5">
      <Loader className="text-muted-foreground" />
      Menunggu ACC
    </Badge>
  )
}
